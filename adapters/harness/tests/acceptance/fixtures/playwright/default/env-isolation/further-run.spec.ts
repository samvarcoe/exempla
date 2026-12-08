import { test } from '@playwright/test';

test.describe('Further run', () => {
    test(`greeting: ${process.env.ADAPTERS_FIXTURE_GREETING}, further: ${process.env.ADAPTERS_FIXTURE_FURTHER ?? 'unset'}`, () => {
    });
});
