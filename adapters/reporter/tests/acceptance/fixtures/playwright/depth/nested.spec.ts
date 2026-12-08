import { test } from '@playwright/test';

test.describe('Top level suite', () => {
    test.describe('Nested suite', () => {
        test('the test in the nested suite', () => {
        });
    });
});
