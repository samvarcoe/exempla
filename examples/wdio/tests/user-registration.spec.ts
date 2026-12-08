import { feature } from 'exempla';
import { browser, expect } from '@wdio/globals';
import { account, alertLine, registrationForm, signInForm, statusLine } from './pages.ts';

const user = { email: 'new@example.com', password: 'correct-horse-battery-staple' };

feature('user-registration', ({ scenario, rule }) => {
    // The testrunner shares one browser session across a spec file. A new session gives each test a clean browser.
    beforeEach(() => browser.reloadSession());

    scenario('New user registers with valid details', async ({ given }) => {
        await browser.url('index.html');
        await registrationForm.open();
        given.met();

        await registrationForm.submit(user);
        await expect(statusLine()).toHaveText('Account created', { message: 'the account should be created' });

        await signInForm.submit(user);
        await expect(account()).toBeDisplayed({ message: 'the new account should sign in' });
    });

    rule('Invalid registrations create no account', ({ scenario }) => {
        scenario('Email address already registered', async ({ given }) => {
            await browser.url('index.html');
            await registrationForm.open();
            await registrationForm.submit(user);
            await expect(statusLine()).toHaveText('Account created', { message: 'the email address should be registered' });
            await registrationForm.open();
            given.met();

            await registrationForm.submit(user);
            await expect(alertLine()).toHaveText('Registration failed', { message: 'the user should be told registration failed' });
            await expect(statusLine()).toHaveText('', { message: 'no account should be created' });
        });

        scenario.each({
            name: 'Invalid email address format',
            examples: [
                { name: 'an empty string', email: '' },
                { name: 'an address missing the @ symbol', email: 'new.example.com' },
                { name: 'whitespace only', email: '   ' },
            ],
            test: async ({ given, example: { email } }) => {
                await browser.url('index.html');
                await registrationForm.open();
                given.met();

                await registrationForm.submit({ email, password: user.password });
                await expect(alertLine()).toHaveText('Enter a valid email address', { message: 'the user should be told to enter a valid email address' });
                await expect(statusLine()).toHaveText('', { message: 'no account should be created' });
            },
        });
    });
});
