import { feature } from 'exempla';
import { expect } from '@playwright/test';
import { RegistrationForm, SignInForm } from './pages.ts';

const user = { email: 'new@example.com', password: 'correct-horse-battery-staple' };

feature('user-registration', ({ scenario, rule }) => {
    // `page` is Playwright's own fixture, a fresh page for each test, as a native test takes it.
    scenario('New user registers with valid details', async ({ given, page }) => {
        const registration = new RegistrationForm(page);
        await page.goto('index.html');
        await registration.open();
        given.met();

        await registration.submit(user);
        await expect(page.getByRole('status'), 'the account should be created').toHaveText('Account created');

        const signIn = new SignInForm(page);
        await signIn.submit(user);
        await expect(signIn.account, 'the new account should sign in').toBeVisible();
    });

    rule('Invalid registrations create no account', ({ scenario }) => {
        scenario('Email address already registered', async ({ given, page }) => {
            const registration = new RegistrationForm(page);
            await page.goto('index.html');
            await registration.open();
            await registration.submit(user);
            await expect(page.getByRole('status'), 'the email address should be registered').toHaveText('Account created');
            await registration.open();
            given.met();

            await registration.submit(user);
            await expect(page.getByRole('alert'), 'the user should be told registration failed').toHaveText('Registration failed');
            await expect(page.getByRole('status'), 'no account should be created').toBeEmpty();
        });

        scenario.each({
            name: 'Invalid email address format',
            examples: [
                { name: 'an empty string', email: '' },
                { name: 'an address missing the @ symbol', email: 'new.example.com' },
                { name: 'whitespace only', email: '   ' },
            ],
            test: async ({ given, page, example: { email } }) => {
                const registration = new RegistrationForm(page);
                await page.goto('index.html');
                await registration.open();
                given.met();

                await registration.submit({ email, password: user.password });
                await expect(page.getByRole('alert'), 'the user should be told to enter a valid email address').toHaveText('Enter a valid email address');
                await expect(page.getByRole('status'), 'no account should be created').toBeEmpty();
            },
        });
    });
});
