import { $, browser, expect } from '@wdio/globals';

export type Credentials = { email: string; password: string };

export const statusLine = () => $('[role="status"]');
export const alertLine = () => $('[role="alert"]');
// Shown only to a signed-in user.
export const account = () => $('h1=Your account');

export const registrationForm = {
    open: async (): Promise<void> => {
        await $('a=Register').click();
        await expect($('h1=Create an account')).toBeDisplayed({ message: 'the registration form should open' });
    },

    submit: async ({ email, password }: Credentials): Promise<void> => {
        await $('aria/Email').setValue(email);
        await $('aria/Password').setValue(password);
        await $('button=Register').click();
    },
};

export const signInForm = {
    // Shown only where the organisation has an identity provider.
    organisation: () => $('button=Sign in with your organisation'),

    submit: async ({ email, password }: Credentials): Promise<void> => {
        await $('aria/Email').setValue(email);
        await $('aria/Password').setValue(password);
        await $('button=Sign in').click();
    },

    submitThroughOrganisation: async (email: string): Promise<void> => {
        await $('aria/Email').setValue(email);
        await signInForm.organisation().click();
    },
};

export const passwordReset = {
    requestLink: async (email: string): Promise<void> => {
        await $('a=Forgot your password?').click();
        await expect($('h1=Reset your password')).toBeDisplayed({ message: 'the reset link form should open' });
        await $('aria/Email').setValue(email);
        await $('button=Send reset link').click();
    },

    choosePassword: async (link: string, password: string): Promise<void> => {
        await browser.url(link);
        await expect($('h1=Choose a new password')).toBeDisplayed({ message: 'the link should open the new password form' });
        await $('aria/New password').setValue(password);
        await $('button=Reset password').click();
    },
};
