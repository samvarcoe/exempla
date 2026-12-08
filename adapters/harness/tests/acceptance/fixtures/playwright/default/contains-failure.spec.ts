import { test } from '@playwright/test';

test.describe('Contains failure', () => {
    test('the fixture test passes', () => {
    });

    test('the fixture test fails', () => {
        throw new Error('the fixture test failed deliberately');
    });
});
