import { test } from '@playwright/test';

test.describe('Skipping', () => {
    test('the test that skips itself with a reason', () => {
        test.skip(true, 'the-skip-reason');
    });

    test('the test that marks itself fixme with a reason', () => {
        test.fixme(true, 'the-fixme-reason');
    });
});
