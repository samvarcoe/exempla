import { test } from '@playwright/test';

test.describe('Refusing suite', () => {
    throw new Error('the suite refuses to register');
});
