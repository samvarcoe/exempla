import { test } from '@playwright/test';

test.describe('Environment', () => {
    test(`greeting: ${process.env.ADAPTERS_FIXTURE_GREETING}`, () => {
    });
});
