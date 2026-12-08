import { logger, feature } from 'exempla';
import type { SpanFunction } from 'exempla';
import { expect } from 'chai';
import { createAuthService } from '#auth-service';
import type { AuthService, AuthServiceSettings, Credentials, SignInResult } from '#auth-service';
import { startMailCatcher } from '#mail-catcher';
import type { Inbox, Mail, MailCatcher } from '#mail-catcher';

type Account = { service: AuthService; user: Credentials };

// The identity provider this test environment signs in through, if it has one.
const identityProviderUrl = process.env.IDENTITY_PROVIDER_URL;

const wrongPassword = 'wrong-horse';

// Background: Given the user has a registered account, on a service set up as the scenario needs.
const registeredAccount = (span: SpanFunction, settings: AuthServiceSettings = {}): Promise<Account> => span('Register an account', async () => {
    const service = createAuthService(settings);
    const user = { email: 'user@example.com', password: 'correct-horse-battery-staple' };

    const { registered } = await service.register(user);
    expect(registered, 'the account should be registered').to.equal(true);

    return { service, user };
});

const failSignIn = async ({ service, user }: Account, times: number): Promise<SignInResult> => {
    let attempt: SignInResult = { signedIn: false };
    for (let count = 0; count < times; count++) {
        attempt = await service.signIn({ ...user, password: wrongPassword });
    }

    return attempt;
};

const lockedAccount = (span: SpanFunction, account: Account): Promise<void> => span('Lock the account', async () => {
    const { message } = await failSignIn(account, 3);
    expect(message, 'the third failed attempt should lock the account').to.equal('Account locked');
});

const linkIn = (mail: Mail): string => /https:\S+/.exec(mail.body)?.[0] ?? '';
const tokenIn = (link: string): string => new URL(link).searchParams.get('token') ?? '';

const receivedResetLink = (span: SpanFunction, account: Account, inbox: Inbox): Promise<string> => span('Receive a reset link', async ({ span }) => {
    await lockedAccount(span, account);
    await account.service.requestResetLink({ email: account.user.email });

    const mail = await inbox.nextMail();
    expect(mail.to, 'the reset link should be sent to the account owner').to.equal(account.user.email);

    return linkIn(mail);
});

const resetPassword = (span: SpanFunction, account: Account, inbox: Inbox): Promise<Credentials> => span('Reset the password', async ({ span }) => {
    const link = await receivedResetLink(span, account, inbox);
    const user = { ...account.user, password: 'new-horse-battery-staple' };

    const { reset } = await account.service.resetPassword({ token: tokenIn(link), password: user.password });
    expect(reset, 'the password should be reset').to.equal(true);

    return user;
});

feature('user-sign-in', ({ scenario, rule }) => {
    scenario('Registered user signs in with correct credentials', async ({ given, span }) => {
        const { service, user } = await registeredAccount(span);
        given.met();

        const { signedIn } = await service.signIn(user);
        expect(signedIn, 'the user should be signed in').to.equal(true);
    });

    scenario('User signs in through their organisation\'s identity provider', async ({ given, span }) => {
        // Declares the precondition absent: the test is recorded as skipped, with the reason.
        // Returning it narrows `identityProviderUrl` to a string for the code below.
        if (identityProviderUrl === undefined) {
            return given.unmet('no identity provider is configured for this test environment');
        }
        const { service, user } = await registeredAccount(span, { identityProviderUrl });
        given.met();

        const { signedIn } = await service.signInWithIdentityProvider(user);
        expect(signedIn, 'the user should be signed in').to.equal(true);
    });

    scenario('User returns with an active session', async ({ given, span }) => {
        const { service, user } = await registeredAccount(span);
        const { signedIn, session = '' } = await service.signIn(user);
        expect(signedIn, 'the earlier visit should leave an active session').to.equal(true);
        given.met();

        const resumed = await service.resume(session);
        expect(resumed.signedIn, 'the returning user should be signed in').to.equal(true);
    });

    scenario.each({
        name: 'User signs in with invalid credentials',
        examples: [
            { name: 'an incorrect password', password: wrongPassword },
            { name: 'an unregistered email address', email: 'someone.else@example.com' },
            { name: 'an empty password', password: '' },
        ],
        test: async ({ given, span, example: { email, password } }) => {
            const { service, user } = await registeredAccount(span);
            given.met();

            const { signedIn, message } = await service.signIn({ email: email ?? user.email, password: password ?? user.password });
            expect(signedIn, 'the user should not be signed in').to.equal(false);
            expect(message, 'the user should be told sign-in failed').to.equal('Sign-in failed');
        },
    });

    rule('Three failed sign-in attempts lock the account', ({ scenario }) => {
        scenario('Failed attempts below the threshold', async ({ given, span }) => {
            const account = await registeredAccount(span);
            const { message } = await failSignIn(account, 2);
            expect(message, 'two failed attempts should leave the account unlocked').to.equal('Sign-in failed');
            given.met();

            const { signedIn } = await account.service.signIn(account.user);
            expect(signedIn, 'the user should be signed in').to.equal(true);
        });

        scenario('Failure at the lockout threshold', async ({ given, span }) => {
            const account = await registeredAccount(span);
            const before = await failSignIn(account, 2);
            expect(before.message, 'two failed attempts should leave the account unlocked').to.equal('Sign-in failed');
            given.met();

            const { signedIn, message } = await failSignIn(account, 1);
            expect(message, 'the third failed attempt should lock the account').to.equal('Account locked');
            expect(signedIn, 'the user should not be signed in').to.equal(false);
        });

        scenario('Sign-in to a locked account', async ({ given, span }) => {
            const account = await registeredAccount(span);
            await lockedAccount(span, account);
            given.met();

            const { signedIn, message } = await account.service.signIn(account.user);
            expect(signedIn, 'the locked account should refuse the correct password').to.equal(false);
            expect(message, 'the refusal should say the account is locked').to.equal('Account locked');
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

        scenario('Requesting a reset link', async function ({ given, span }) {
            // `this` is Mocha's own test context, as in a native test. Mail takes longer than a call to arrive.
            this.timeout(10_000);

            const inbox = newInbox();
            const account = await registeredAccount(span, { mailUrl: inbox.url });
            await lockedAccount(span, account);
            given.met();

            await account.service.requestResetLink({ email: account.user.email });

            const mail = await inbox.nextMail();
            logger.info('Reset email received');
            expect(mail.to, 'the email should go to the account owner').to.equal(account.user.email);
            expect(linkIn(mail), 'the email should carry a link to reset the password').to.match(/^https:\/\/auth\.example\.com\/reset\?token=/);
        });

        scenario('Resetting the password through the emailed link', async function ({ given, span }) {
            this.timeout(10_000);

            const inbox = newInbox();
            const account = await registeredAccount(span, { mailUrl: inbox.url });
            const link = await receivedResetLink(span, account, inbox);
            given.met();

            const password = 'new-horse-battery-staple';
            const { reset } = await account.service.resetPassword({ token: tokenIn(link), password });
            expect(reset, 'the password should be reset').to.equal(true);

            const { signedIn } = await account.service.signIn({ ...account.user, password });
            expect(signedIn, 'the new password should sign the user in').to.equal(true);
        });

        scenario('Signing in with a stale password', async function ({ given, span }) {
            this.timeout(10_000);

            const inbox = newInbox();
            const account = await registeredAccount(span, { mailUrl: inbox.url });
            await resetPassword(span, account, inbox);
            given.met();

            const { signedIn, message } = await account.service.signIn(account.user);
            expect(signedIn, 'the old password should not sign the user in').to.equal(false);
            expect(message, 'the user should be told sign-in failed').to.equal('Sign-in failed');
        });

        // "Reusing a reset link" has no test yet, so it reads as unimplemented.
    });
});
