import { test } from '@playwright/test';

test.describe('Skipping', () => {
    test('the test that skips itself partway through', () => {
        test.skip();

        // Unreachable on purpose: a framework that carried on past the skip would rule the test failed.
        throw new Error('the fixture test continued past its skip');
    });
});
