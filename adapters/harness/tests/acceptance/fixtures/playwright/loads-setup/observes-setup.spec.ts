import { test } from '@playwright/test';

test.describe('Observes setup', () => {
    test(`setup: ${process.env.ADAPTERS_FIXTURE_SETUP}`, () => {
    });
});
