import { logger, feature } from 'exempla';
import type { SpanFunction } from 'exempla';
import { browser, expect } from '@wdio/globals';
import { startMailCatcher } from '#mail-catcher';
import type { Inbox, Mail, MailCatcher } from '#mail-catcher';
import { account, alertLine, passwordReset, registrationForm, signInForm, statusLine } from './pages.ts';
import type { Credentials } from './pages.ts';

// The identity provider this test environment signs in through, if it has one.
const identityProviderUrl = process.env.IDENTITY_PROVIDER_URL;

const wrongPassword = 'wrong-horse';

// Background: Given the user has a registered account, on a page set up through its query as the scenario needs: `mail`, `identityProvider`.
const registeredAccount = (span: SpanFunction, settings: Record<string, string> = {}): Promise<Credentials> => span('Register an account', async () => {
    const user = { email: 'user@example.com', password: 'correct-horse-battery-staple' };

    await browser.url(`index.html?${new URLSearchParams(settings)}`);
    await registrationForm.open();
    await registrationForm.submit(user);
    await expect(statusLine()).toHaveText('Account created', { message: 'the account should be registered' });

    return user;
});

const failSignIn = async (user: Credentials, times: number): Promise<void> => {
    for (let count = 0; count < times; count++) {
        await signInForm.submit({ ...user, password: wrongPassword });
    }
};

const lockedAccount = (span: SpanFunction, user: Credentials): Promise<void> => span('Lock the account', async () => {
    await failSignIn(user, 3);
    await expect(alertLine()).toHaveText('Account locked', { message: 'the third failed attempt should lock the account' });
});

const linkIn = (mail: Mail): string => /file:\S+/.exec(mail.body)?.[0] ?? '';

// WebdriverIO's `expect` takes a message only on its browser matchers, so a check on a plain value carries none.
const receivedResetLink = (span: SpanFunction, user: Credentials, inbox: Inbox): Promise<string> => span('Receive a reset link', async ({ span }) => {
    await lockedAccount(span, user);
    await passwordReset.requestLink(user.email);

    const mail = await inbox.nextMail();
    expect(mail.to).toBe(user.email);

    return linkIn(mail);
});

const resetPassword = (span: SpanFunction, user: Credentials, inbox: Inbox): Promise<Credentials> => span('Reset the password', async ({ span }) => {
    const link = await receivedResetLink(span, user, inbox);
    const reset = { ...user, password: 'new-horse-battery-staple' };

    await passwordReset.choosePassword(link, reset.password);
    await expect(statusLine()).toHaveText('Password reset', { message: 'the password should be reset' });

    return reset;
});

feature('user-sign-in', ({ scenario, rule }) => {
    // The testrunner shares one browser session across a spec file. A new session gives each test a clean browser.
    beforeEach(() => browser.reloadSession());

    scenario('Registered user signs in with correct credentials', async ({ given, span }) => {
        const user = await registeredAccount(span);
        given.met();

        await signInForm.submit(user);
        await expect(account()).toBeDisplayed({ message: 'the user should be signed in' });
    });

    scenario('User signs in through their organisation\'s identity provider', async ({ given, span }) => {
        // Declares the precondition absent: the test is recorded as skipped, with the reason.
        // Returning it narrows `identityProviderUrl` to a string for the code below.
        if (identityProviderUrl === undefined) {
            return given.unmet('no identity provider is configured for this test environment');
        }
        const user = await registeredAccount(span, { identityProvider: identityProviderUrl });
        await expect(signInForm.organisation()).toBeDisplayed({ message: 'the page should offer sign-in through the organisation' });
        given.met();

        await signInForm.submitThroughOrganisation(user.email);
        await expect(account()).toBeDisplayed({ message: 'the user should be signed in' });
    });

    scenario('User returns with an active session', async ({ given, span }) => {
        const user = await registeredAccount(span);
        await signInForm.submit(user);
        await expect(account()).toBeDisplayed({ message: 'the earlier visit should leave an active session' });
        given.met();

        await browser.refresh();
        await expect(account()).toBeDisplayed({ message: 'the returning user should be signed in' });
    });

    scenario.each({
        name: 'User signs in with invalid credentials',
        examples: [
            { name: 'an incorrect password', password: wrongPassword },
            { name: 'an unregistered email address', email: 'someone.else@example.com' },
            { name: 'an empty password', password: '' },
        ],
        test: async ({ given, span, example: { email, password } }) => {
            const user = await registeredAccount(span);
            given.met();

            await signInForm.submit({ email: email ?? user.email, password: password ?? user.password });
            await expect(alertLine()).toHaveText('Sign-in failed', { message: 'the user should be told sign-in failed' });
            await expect(account()).not.toBeDisplayed({ message: 'the user should not be signed in' });
        },
    });

    rule('Three failed sign-in attempts lock the account', ({ scenario }) => {
        scenario('Failed attempts below the threshold', async ({ given, span }) => {
            const user = await registeredAccount(span);
            await failSignIn(user, 2);
            await expect(alertLine()).toHaveText('Sign-in failed', { message: 'two failed attempts should leave the account unlocked' });
            given.met();

            await signInForm.submit(user);
            await expect(account()).toBeDisplayed({ message: 'the user should be signed in' });
        });

        scenario('Failure at the lockout threshold', async ({ given, span }) => {
            const user = await registeredAccount(span);
            await failSignIn(user, 2);
            await expect(alertLine()).toHaveText('Sign-in failed', { message: 'two failed attempts should leave the account unlocked' });
            given.met();

            await failSignIn(user, 1);
            await expect(alertLine()).toHaveText('Account locked', { message: 'the third failed attempt should lock the account' });
            await expect(account()).not.toBeDisplayed({ message: 'the user should not be signed in' });
        });

        scenario('Sign-in to a locked account', async ({ given, span }) => {
            const user = await registeredAccount(span);
            await lockedAccount(span, user);
            given.met();

            await signInForm.submit(user);
            await expect(alertLine()).toHaveText('Account locked', { message: 'the locked account should refuse the correct password' });
            await expect(account()).not.toBeDisplayed({ message: 'the user should not be signed in' });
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
        before(() => span('Start the mail catcher', async () => {
            logger.info('Starting the mail catcher');
            mailCatcher = await startMailCatcher();
        }));

        // Some runners run an after-all hook even when its before-all failed.
        after(() => span('Stop the mail catcher', async () => {
            await mailCatcher?.stop();
        }));

        scenario('Requesting a reset link', async ({ given, span }) => {
            const inbox = newInbox();
            const user = await registeredAccount(span, { mail: inbox.url });
            await lockedAccount(span, user);
            given.met();

            await passwordReset.requestLink(user.email);

            const mail = await inbox.nextMail();
            logger.info('Reset email received');
            expect(mail.to).toBe(user.email);
            expect(linkIn(mail)).toMatch(/index\.html.*#reset\//);
        });

        scenario('Resetting the password through the emailed link', async ({ given, span }) => {
            const inbox = newInbox();
            const user = await registeredAccount(span, { mail: inbox.url });
            const link = await receivedResetLink(span, user, inbox);
            given.met();

            const password = 'new-horse-battery-staple';
            await passwordReset.choosePassword(link, password);
            await expect(statusLine()).toHaveText('Password reset', { message: 'the password should be reset' });

            await signInForm.submit({ ...user, password });
            await expect(account()).toBeDisplayed({ message: 'the new password should sign the user in' });
        });

        scenario('Signing in with a stale password', async ({ given, span }) => {
            const inbox = newInbox();
            const user = await registeredAccount(span, { mail: inbox.url });
            await resetPassword(span, user, inbox);
            given.met();

            await signInForm.submit(user);
            await expect(alertLine()).toHaveText('Sign-in failed', { message: 'the old password should not sign the user in' });
            await expect(account()).not.toBeDisplayed({ message: 'the user should not be signed in' });
        });

        // "Reusing a reset link" has no test yet, so it reads as unimplemented.
    });
});
