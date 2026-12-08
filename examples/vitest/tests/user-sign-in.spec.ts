import { logger, feature } from 'exempla';
import type { SpanFunction } from 'exempla';
import { afterAll, beforeAll } from 'vitest';
import type { ExpectStatic } from 'vitest';
import { createAuthService } from '#auth-service';
import type { AuthService, AuthServiceSettings, Credentials, SignInResult } from '#auth-service';
import { startMailCatcher } from '#mail-catcher';
import type { Inbox, Mail, MailCatcher } from '#mail-catcher';

type Account = { service: AuthService; user: Credentials };

// What a helper takes from its test's context.
type Context = { span: SpanFunction; expect: ExpectStatic };

// The identity provider this test environment signs in through, if it has one.
const identityProviderUrl = process.env.IDENTITY_PROVIDER_URL;

const wrongPassword = 'wrong-horse';

// Background: Given the user has a registered account, on a service set up as the scenario needs.
const registeredAccount = ({ span, expect }: Context, settings: AuthServiceSettings = {}): Promise<Account> => span('Register an account', async () => {
    const service = createAuthService(settings);
    const user = { email: 'user@example.com', password: 'correct-horse-battery-staple' };

    const { registered } = await service.register(user);
    expect(registered, 'the account should be registered').toBe(true);

    return { service, user };
});

const failSignIn = async ({ service, user }: Account, times: number): Promise<SignInResult> => {
    let attempt: SignInResult = { signedIn: false };
    for (let count = 0; count < times; count++) {
        attempt = await service.signIn({ ...user, password: wrongPassword });
    }

    return attempt;
};

const lockedAccount = ({ span, expect }: Context, account: Account): Promise<void> => span('Lock the account', async () => {
    const { message } = await failSignIn(account, 3);
    expect(message, 'the third failed attempt should lock the account').toBe('Account locked');
});

const linkIn = (mail: Mail): string => /https:\S+/.exec(mail.body)?.[0] ?? '';
const tokenIn = (link: string): string => new URL(link).searchParams.get('token') ?? '';

const receivedResetLink = ({ span, expect }: Context, account: Account, inbox: Inbox): Promise<string> => span('Receive a reset link', async ({ span }) => {
    await lockedAccount({ span, expect }, account);
    await account.service.requestResetLink({ email: account.user.email });

    const mail = await inbox.nextMail();
    expect(mail.to, 'the reset link should be sent to the account owner').toBe(account.user.email);

    return linkIn(mail);
});

const resetPassword = ({ span, expect }: Context, account: Account, inbox: Inbox): Promise<Credentials> => span('Reset the password', async ({ span }) => {
    const link = await receivedResetLink({ span, expect }, account, inbox);
    const user = { ...account.user, password: 'new-horse-battery-staple' };

    const { reset } = await account.service.resetPassword({ token: tokenIn(link), password: user.password });
    expect(reset, 'the password should be reset').toBe(true);

    return user;
});

feature('user-sign-in', ({ scenario, rule }) => {
    // `expect` is Vitest's own, from the test context, as a native test running concurrently takes it.
    scenario('Registered user signs in with correct credentials', async ({ given, span, expect }) => {
        const { service, user } = await registeredAccount({ span, expect });
        given.met();

        const { signedIn } = await service.signIn(user);
        expect(signedIn, 'the user should be signed in').toBe(true);
    });

    scenario('User signs in through their organisation\'s identity provider', async ({ given, span, expect }) => {
        // Declares the precondition absent: the test is recorded as skipped, with the reason.
        // Returning it narrows `identityProviderUrl` to a string for the code below.
        if (identityProviderUrl === undefined) {
            return given.unmet('no identity provider is configured for this test environment');
        }
        const { service, user } = await registeredAccount({ span, expect }, { identityProviderUrl });
        given.met();

        const { signedIn } = await service.signInWithIdentityProvider(user);
        expect(signedIn, 'the user should be signed in').toBe(true);
    });

    scenario('User returns with an active session', async ({ given, span, expect }) => {
        const { service, user } = await registeredAccount({ span, expect });
        const { signedIn, session = '' } = await service.signIn(user);
        expect(signedIn, 'the earlier visit should leave an active session').toBe(true);
        given.met();

        const resumed = await service.resume(session);
        expect(resumed.signedIn, 'the returning user should be signed in').toBe(true);
    });

    scenario.each({
        name: 'User signs in with invalid credentials',
        examples: [
            { name: 'an incorrect password', password: wrongPassword },
            { name: 'an unregistered email address', email: 'someone.else@example.com' },
            { name: 'an empty password', password: '' },
        ],
        test: async ({ given, span, expect, example: { email, password } }) => {
            const { service, user } = await registeredAccount({ span, expect });
            given.met();

            const { signedIn, message } = await service.signIn({ email: email ?? user.email, password: password ?? user.password });
            expect(signedIn, 'the user should not be signed in').toBe(false);
            expect(message, 'the user should be told sign-in failed').toBe('Sign-in failed');
        },
    });

    rule('Three failed sign-in attempts lock the account', ({ scenario }) => {
        scenario('Failed attempts below the threshold', async ({ given, span, expect }) => {
            const account = await registeredAccount({ span, expect });
            const { message } = await failSignIn(account, 2);
            expect(message, 'two failed attempts should leave the account unlocked').toBe('Sign-in failed');
            given.met();

            const { signedIn } = await account.service.signIn(account.user);
            expect(signedIn, 'the user should be signed in').toBe(true);
        });

        scenario('Failure at the lockout threshold', async ({ given, span, expect }) => {
            const account = await registeredAccount({ span, expect });
            const before = await failSignIn(account, 2);
            expect(before.message, 'two failed attempts should leave the account unlocked').toBe('Sign-in failed');
            given.met();

            const { signedIn, message } = await failSignIn(account, 1);
            expect(message, 'the third failed attempt should lock the account').toBe('Account locked');
            expect(signedIn, 'the user should not be signed in').toBe(false);
        });

        scenario('Sign-in to a locked account', async ({ given, span, expect }) => {
            const account = await registeredAccount({ span, expect });
            await lockedAccount({ span, expect }, account);
            given.met();

            const { signedIn, message } = await account.service.signIn(account.user);
            expect(signedIn, 'the locked account should refuse the correct password').toBe(false);
            expect(message, 'the refusal should say the account is locked').toBe('Account locked');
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
        beforeAll(() => span('Start the mail catcher', async () => {
            logger.info('Starting the mail catcher');
            mailCatcher = await startMailCatcher();
        }));

        // Some runners run an after-all hook even when its before-all failed.
        afterAll(() => span('Stop the mail catcher', async () => {
            await mailCatcher?.stop();
        }));

        scenario('Requesting a reset link', async ({ given, span, expect }) => {
            const inbox = newInbox();
            const account = await registeredAccount({ span, expect }, { mailUrl: inbox.url });
            await lockedAccount({ span, expect }, account);
            given.met();

            await account.service.requestResetLink({ email: account.user.email });

            const mail = await inbox.nextMail();
            logger.info('Reset email received');
            expect(mail.to, 'the email should go to the account owner').toBe(account.user.email);
            expect(linkIn(mail), 'the email should carry a link to reset the password').toMatch(/^https:\/\/auth\.example\.com\/reset\?token=/);
        });

        scenario('Resetting the password through the emailed link', async ({ given, span, expect }) => {
            const inbox = newInbox();
            const account = await registeredAccount({ span, expect }, { mailUrl: inbox.url });
            const link = await receivedResetLink({ span, expect }, account, inbox);
            given.met();

            const password = 'new-horse-battery-staple';
            const { reset } = await account.service.resetPassword({ token: tokenIn(link), password });
            expect(reset, 'the password should be reset').toBe(true);

            const { signedIn } = await account.service.signIn({ ...account.user, password });
            expect(signedIn, 'the new password should sign the user in').toBe(true);
        });

        scenario('Signing in with a stale password', async ({ given, span, expect }) => {
            const inbox = newInbox();
            const account = await registeredAccount({ span, expect }, { mailUrl: inbox.url });
            await resetPassword({ span, expect }, account, inbox);
            given.met();

            const { signedIn, message } = await account.service.signIn(account.user);
            expect(signedIn, 'the old password should not sign the user in').toBe(false);
            expect(message, 'the user should be told sign-in failed').toBe('Sign-in failed');
        });

        // "Reusing a reset link" has no test yet, so it reads as unimplemented.
    });
});
