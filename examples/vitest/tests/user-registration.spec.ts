import { feature } from 'exempla';
import { createAuthService } from '#auth-service';

const user = { email: 'new@example.com', password: 'correct-horse-battery-staple' };

feature('user-registration', ({ scenario, rule }) => {
    // `expect` is Vitest's own, from the test context, as a native test running concurrently takes it.
    scenario('New user registers with valid details', async ({ given, expect }) => {
        const service = createAuthService();
        given.met();

        const { registered } = await service.register(user);
        expect(registered, 'the account should be created').toBe(true);

        const { signedIn } = await service.signIn(user);
        expect(signedIn, 'the new account should sign in').toBe(true);
    });

    rule('Invalid registrations create no account', ({ scenario }) => {
        scenario('Email address already registered', async ({ given, expect }) => {
            const service = createAuthService();
            const first = await service.register(user);
            expect(first.registered, 'the email address should be registered').toBe(true);
            given.met();

            const { registered, message } = await service.register(user);
            expect(registered, 'no account should be created').toBe(false);
            expect(message, 'the user should be told registration failed').toBe('Registration failed');
        });

        scenario.each({
            name: 'Invalid email address format',
            examples: [
                { name: 'an empty string', email: '' },
                { name: 'an address missing the @ symbol', email: 'new.example.com' },
                { name: 'whitespace only', email: '   ' },
            ],
            test: async ({ given, expect, example: { email } }) => {
                const service = createAuthService();
                given.met();

                const { registered, message } = await service.register({ email, password: user.password });
                expect(registered, 'no account should be created').toBe(false);
                expect(message, 'the user should be told to enter a valid email address').toBe('Enter a valid email address');
            },
        });
    });
});
