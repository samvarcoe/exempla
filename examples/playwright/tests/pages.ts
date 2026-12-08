import { expect } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';

export type Credentials = { email: string; password: string };

export class RegistrationForm {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async open(): Promise<void> {
        await this.page.getByRole('link', { name: 'Register' }).click();
        await expect(this.page.getByRole('heading', { name: 'Create an account' }), 'the registration form should open').toBeVisible();
    }

    async submit({ email, password }: Credentials): Promise<void> {
        await this.page.getByLabel('Email').fill(email);
        await this.page.getByLabel('Password').fill(password);
        await this.page.getByRole('button', { name: 'Register' }).click();
    }
}

export class SignInForm {
    readonly page: Page;
    readonly error: Locator;
    // Shown only to a signed-in user.
    readonly account: Locator;
    // Shown only where the organisation has an identity provider.
    readonly organisation: Locator;

    constructor(page: Page) {
        this.page = page;
        this.error = page.getByRole('alert');
        this.account = page.getByRole('heading', { name: 'Your account' });
        this.organisation = page.getByRole('button', { name: 'Sign in with your organisation' });
    }

    async submit({ email, password }: Credentials): Promise<void> {
        await this.page.getByLabel('Email').fill(email);
        await this.page.getByLabel('Password').fill(password);
        await this.page.getByRole('button', { name: 'Sign in', exact: true }).click();
    }

    async submitThroughOrganisation(email: string): Promise<void> {
        await this.page.getByLabel('Email').fill(email);
        await this.organisation.click();
    }
}

export class PasswordReset {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    async requestLink(email: string): Promise<void> {
        await this.page.getByRole('link', { name: 'Forgot your password?' }).click();
        await expect(this.page.getByRole('heading', { name: 'Reset your password' }), 'the reset link form should open').toBeVisible();
        await this.page.getByLabel('Email').fill(email);
        await this.page.getByRole('button', { name: 'Send reset link' }).click();
    }

    async choosePassword(link: string, password: string): Promise<void> {
        await this.page.goto(link);
        await expect(this.page.getByRole('heading', { name: 'Choose a new password' }), 'the link should open the new password form').toBeVisible();
        await this.page.getByLabel('New password').fill(password);
        await this.page.getByRole('button', { name: 'Reset password' }).click();
    }
}
