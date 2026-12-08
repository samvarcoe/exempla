import { feature } from 'exempla';
import { expect } from 'chai';
import { createAuthService } from '#auth-service';

const user = { email: 'new@example.com', password: 'correct-horse-battery-staple' };

feature('user-registration', ({ scenario, rule }) => {
    scenario('New user registers with valid details', async ({ given }) => {
        const service = createAuthService();
        given.met();

        const { registered } = await service.register(user);
        expect(registered, 'the account should be created').to.equal(true);

        const { signedIn } = await service.signIn(user);
        expect(signedIn, 'the new account should sign in').to.equal(true);
    });

    rule('Invalid registrations create no account', ({ scenario }) => {
        scenario('Email address already registered', async ({ given }) => {
            const service = createAuthService();
            const first = await service.register(user);
            expect(first.registered, 'the email address should be registered').to.equal(true);
            given.met();

            const { registered, message } = await service.register(user);
            expect(registered, 'no account should be created').to.equal(false);
            expect(message, 'the user should be told registration failed').to.equal('Registration failed');
        });

        scenario.each({
            name: 'Invalid email address format',
            examples: [
                { name: 'an empty string', email: '' },
                { name: 'an address missing the @ symbol', email: 'new.example.com' },
                { name: 'whitespace only', email: '   ' },
            ],
            test: async ({ given, example: { email } }) => {
                const service = createAuthService();
                given.met();

                const { registered, message } = await service.register({ email, password: user.password });
                expect(registered, 'no account should be created').to.equal(false);
                expect(message, 'the user should be told to enter a valid email address').to.equal('Enter a valid email address');
            },
        });
    });
});
