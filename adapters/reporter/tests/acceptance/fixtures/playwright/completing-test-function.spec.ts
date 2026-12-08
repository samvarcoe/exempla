import { test } from '@playwright/test';

test.describe('Completing test function', () => {
    test('the test that completes', { annotation: { type: 'issue', description: 'the-annotation-description' } }, () => {
    });
});
