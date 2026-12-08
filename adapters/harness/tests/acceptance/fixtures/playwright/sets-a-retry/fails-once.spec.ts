import { test } from '@playwright/test';

// Playwright runs a retry in a fresh worker, so the attempt is read from the runner, not counted here.
test.describe('Fails once', () => {
    // eslint-disable-next-line no-empty-pattern
    test('the fixture test fails once and then passes', ({}, testInfo) => {
        if (testInfo.retry === 0) {
            throw new Error('the fixture test failed on its first attempt');
        }
    });
});
