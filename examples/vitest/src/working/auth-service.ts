import { randomUUID } from 'node:crypto';

export type Credentials = { email: string; password: string };

export type AuthServiceSettings = {
    // Where the service sends its mail.
    mailUrl?: string;
    // The organisation's identity provider, which vouches for its members.
    identityProviderUrl?: string;
};

export type RegistrationResult = { registered: boolean; message: string };
export type SignInResult = { signedIn: boolean; session?: string; message?: string };
export type ResetResult = { reset: boolean; message: string };

const LOCKOUT_THRESHOLD = 3;
const RESET_PAGE = 'https://auth.example.com/reset';

type Account = { password: string; failedAttempts: number };

const isEmailAddress = (email: string): boolean => /^[^\s@]+@[^\s@]+$/.test(email);

export const createAuthService = ({ mailUrl, identityProviderUrl }: AuthServiceSettings = {}) => {
    const accounts = new Map<string, Account>();
    const sessions = new Map<string, string>();
    const resetTokens = new Map<string, string>();

    const isLocked = (account: Account): boolean => account.failedAttempts >= LOCKOUT_THRESHOLD;

    const sendMail = async (mail: { to: string; subject: string; body: string }): Promise<void> => {
        if (mailUrl === undefined) {
            throw new Error('The auth service has no mail server to send to');
        }

        const response = await fetch(mailUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(mail) });

        if (!response.ok) {
            throw new Error(`The mail server refused the mail: ${response.status}`);
        }
    };

    const vouchedFor = async (email: string): Promise<boolean> => {
        if (identityProviderUrl === undefined) {
            return false;
        }

        const response = await fetch(identityProviderUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });

        return response.ok;
    };

    return {
        register: async ({ email, password }: Credentials): Promise<RegistrationResult> => {
            if (!isEmailAddress(email)) {
                return { registered: false, message: 'Enter a valid email address' };
            }

            // The same message whatever the reason, so a caller cannot probe which addresses hold accounts.
            if (accounts.has(email)) {
                return { registered: false, message: 'Registration failed' };
            }

            accounts.set(email, { password, failedAttempts: 0 });

            return { registered: true, message: 'Account created' };
        },

        signIn: async ({ email, password }: Credentials): Promise<SignInResult> => {
            const account = accounts.get(email);

            if (account === undefined) {
                return { signedIn: false, message: 'Sign-in failed' };
            }

            if (isLocked(account)) {
                return { signedIn: false, message: 'Account locked' };
            }

            if (password !== account.password) {
                account.failedAttempts += 1;

                return { signedIn: false, message: isLocked(account) ? 'Account locked' : 'Sign-in failed' };
            }

            account.failedAttempts = 0;
            const session = randomUUID();
            sessions.set(session, email);

            return { signedIn: true, session };
        },

        signInWithIdentityProvider: async ({ email }: { email: string }): Promise<SignInResult> => {
            const account = accounts.get(email);

            if (account === undefined) {
                return { signedIn: false, message: 'Sign-in failed' };
            }

            if (isLocked(account)) {
                return { signedIn: false, message: 'Account locked' };
            }

            if (!await vouchedFor(email)) {
                return { signedIn: false, message: 'Sign-in failed' };
            }

            const session = randomUUID();
            sessions.set(session, email);

            return { signedIn: true, session };
        },

        resume: async (session: string): Promise<SignInResult> => (sessions.has(session) ? { signedIn: true, session } : { signedIn: false }),

        // The same reply whether or not the address holds an account.
        requestResetLink: async ({ email }: { email: string }): Promise<{ message: string }> => {
            if (accounts.has(email)) {
                const token = randomUUID();
                resetTokens.set(token, email);
                await sendMail({ to: email, subject: 'Reset your password', body: `Reset your password: ${RESET_PAGE}?token=${token}` });
            }

            return { message: 'Check your email for a reset link' };
        },

        resetPassword: async ({ token, password }: { token: string; password: string }): Promise<ResetResult> => {
            const account = accounts.get(resetTokens.get(token) ?? '');

            if (account === undefined) {
                return { reset: false, message: 'This link has already been used' };
            }

            resetTokens.delete(token);
            account.password = password;
            account.failedAttempts = 0;

            return { reset: true, message: 'Password reset' };
        },
    };
};

export type AuthService = ReturnType<typeof createAuthService>;
