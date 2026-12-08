import { logger, feature } from 'exempla';
import type { SpanFunction } from 'exempla';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { startMailCatcher } from '#mail-catcher';
import type { Inbox, Mail, MailCatcher } from '#mail-catcher';
import { PasswordReset, RegistrationForm, SignInForm } from './pages.ts';
import type { Credentials } from './pages.ts';

// The identity provider this test environment signs in through, if it has one.
const identityProviderUrl = process.env.IDENTITY_PROVIDER_URL;

const wrongPassword = 'wrong-horse';

// Background: Given the user has a registered account, on a page set up through its query as the scenario needs: `mail`, `identityProvider`.
const registeredAccount = (span: SpanFunction, page: Page, settings: Record<string, string> = {}): Promise<Credentials> => span('Register an account', async () => {
    const user = { email: 'user@example.com', password: 'correct-horse-battery-staple' };
    const registration = new RegistrationForm(page);

    await page.goto(`index.html?${new URLSearchParams(settings)}`);
    await registration.open();
    await registration.submit(user);
    await expect(page.getByRole('status'), 'the account should be registered').toHaveText('Account created');

    return user;
});

const failSignIn = async (signIn: SignInForm, user: Credentials, times: number): Promise<void> => {
    for (let count = 0; count < times; count++) {
        await signIn.submit({ ...user, password: wrongPassword });
    }
};

const lockedAccount = (span: SpanFunction, page: Page, user: Credentials): Promise<void> => span('Lock the account', async () => {
    const signIn = new SignInForm(page);
    await failSignIn(signIn, user, 3);
    await expect(signIn.error, 'the third failed attempt should lock the account').toHaveText('Account locked');
});

const linkIn = (mail: Mail): string => /file:\S+/.exec(mail.body)?.[0] ?? '';

const receivedResetLink = (span: SpanFunction, page: Page, user: Credentials, inbox: Inbox): Promise<string> => span('Receive a reset link', async ({ span }) => {
    await lockedAccount(span, page, user);
    await new PasswordReset(page).requestLink(user.email);

    const mail = await inbox.nextMail();
    expect(mail.to, 'the reset link should be sent to the account owner').toBe(user.email);

    return linkIn(mail);
});

const resetPassword = (span: SpanFunction, page: Page, user: Credentials, inbox: Inbox): Promise<Credentials> => span('Reset the password', async ({ span }) => {
    const link = await receivedResetLink(span, page, user, inbox);
    const reset = { ...user, password: 'new-horse-battery-staple' };

    await new PasswordReset(page).choosePassword(link, reset.password);
    await expect(page.getByRole('status'), 'the password should be reset').toHaveText('Password reset');

    return reset;
});

feature('user-sign-in', ({ scenario, rule }) => {
    // `page` is Playwright's own fixture, a fresh page for each test, as a native test takes it.
    scenario('Registered user signs in with correct credentials', async ({ given, span, page }) => {
        const user = await registeredAccount(span, page);
        const signIn = new SignInForm(page);
        given.met();

        await signIn.submit(user);
        await expect(signIn.account, 'the user should be signed in').toBeVisible();
    });

    scenario('User signs in through their organisation\'s identity provider', async ({ given, span, page }) => {
        // Declares the precondition absent: the test is recorded as skipped, with the reason.
        // Returning it narrows `identityProviderUrl` to a string for the code below.
        if (identityProviderUrl === undefined) {
            return given.unmet('no identity provider is configured for this test environment');
        }
        const user = await registeredAccount(span, page, { identityProvider: identityProviderUrl });
        const signIn = new SignInForm(page);
        await expect(signIn.organisation, 'the page should offer sign-in through the organisation').toBeVisible();
        given.met();

        await signIn.submitThroughOrganisation(user.email);
        await expect(signIn.account, 'the user should be signed in').toBeVisible();
    });

    scenario('User returns with an active session', async ({ given, span, page }) => {
        const user = await registeredAccount(span, page);
        const signIn = new SignInForm(page);
        await signIn.submit(user);
        await expect(signIn.account, 'the earlier visit should leave an active session').toBeVisible();
        given.met();

        await page.reload();
        await expect(signIn.account, 'the returning user should be signed in').toBeVisible();
    });

    scenario.each({
        name: 'User signs in with invalid credentials',
        examples: [
            { name: 'an incorrect password', password: wrongPassword },
            { name: 'an unregistered email address', email: 'someone.else@example.com' },
            { name: 'an empty password', password: '' },
        ],
        test: async ({ given, span, page, example: { email, password } }) => {
            const user = await registeredAccount(span, page);
            const signIn = new SignInForm(page);
            given.met();

            await signIn.submit({ email: email ?? user.email, password: password ?? user.password });
            await expect(signIn.error, 'the user should be told sign-in failed').toHaveText('Sign-in failed');
            await expect(signIn.account, 'the user should not be signed in').toBeHidden();
        },
    });

    rule('Three failed sign-in attempts lock the account', ({ scenario }) => {
        scenario('Failed attempts below the threshold', async ({ given, span, page }) => {
            const user = await registeredAccount(span, page);
            const signIn = new SignInForm(page);
            await failSignIn(signIn, user, 2);
            await expect(signIn.error, 'two failed attempts should leave the account unlocked').toHaveText('Sign-in failed');
            given.met();

            await signIn.submit(user);
            await expect(signIn.account, 'the user should be signed in').toBeVisible();
        });

        scenario('Failure at the lockout threshold', async ({ given, span, page }) => {
            const user = await registeredAccount(span, page);
            const signIn = new SignInForm(page);
            await failSignIn(signIn, user, 2);
            await expect(signIn.error, 'two failed attempts should leave the account unlocked').toHaveText('Sign-in failed');
            given.met();

            await failSignIn(signIn, user, 1);
            await expect(signIn.error, 'the third failed attempt should lock the account').toHaveText('Account locked');
            await expect(signIn.account, 'the user should not be signed in').toBeHidden();
        });

        scenario('Sign-in to a locked account', async ({ given, span, page }) => {
            const user = await registeredAccount(span, page);
            await lockedAccount(span, page, user);
            const signIn = new SignInForm(page);
            given.met();

            await signIn.submit(user);
            await expect(signIn.error, 'the locked account should refuse the correct password').toHaveText('Account locked');
            await expect(signIn.account, 'the user should not be signed in').toBeHidden();
        });
    });

    rule('Account owners recover locked accounts by email', ({ scenario, span }) => {
        let mailCatcher: MailCatcher | undefined;

        // Each test reads an inbox of its own, so no test reads another's mail.
        const newInbox = (): Inbox => {
            if (mailCatcher === undefined) {
                throw new Error('The mail catcher is not running');
            }

            return mailCatcher.inbox();
        };

        // When this hook fails, the framework never runs the rule's scenarios. Its span carries the cause onto the rule's entry.
        test.beforeAll(() => span('Start the mail catcher', async () => {
            logger.info('Starting the mail catcher');
            mailCatcher = await startMailCatcher();
        }));

        // Some runners run an after-all hook even when its before-all failed.
        test.afterAll(() => span('Stop the mail catcher', async () => {
            await mailCatcher?.stop();
        }));

        scenario('Requesting a reset link', async ({ given, span, page }) => {
            const inbox = newInbox();
            const user = await registeredAccount(span, page, { mail: inbox.url });
            await lockedAccount(span, page, user);
            given.met();

            await new PasswordReset(page).requestLink(user.email);

            const mail = await inbox.nextMail();
            logger.info('Reset email received');
            expect(mail.to, 'the email should go to the account owner').toBe(user.email);
            expect(linkIn(mail), 'the email should carry a link to reset the password').toMatch(/index\.html.*#reset\//);
        });

        scenario('Resetting the password through the emailed link', async ({ given, span, page }) => {
            const inbox = newInbox();
            const user = await registeredAccount(span, page, { mail: inbox.url });
            const link = await receivedResetLink(span, page, user, inbox);
            given.met();

            const password = 'new-horse-battery-staple';
            await new PasswordReset(page).choosePassword(link, password);
            await expect(page.getByRole('status'), 'the password should be reset').toHaveText('Password reset');

            const signIn = new SignInForm(page);
            await signIn.submit({ ...user, password });
            await expect(signIn.account, 'the new password should sign the user in').toBeVisible();
        });

        scenario('Signing in with a stale password', async ({ given, span, page }) => {
            const inbox = newInbox();
            const user = await registeredAccount(span, page, { mail: inbox.url });
            await resetPassword(span, page, user, inbox);
            const signIn = new SignInForm(page);
            given.met();

            await signIn.submit(user);
            await expect(signIn.error, 'the old password should not sign the user in').toHaveText('Sign-in failed');
            await expect(signIn.account, 'the user should not be signed in').toBeHidden();
        });

        // "Reusing a reset link" has no test yet, so it reads as unimplemented.
    });
});
