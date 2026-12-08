import { test } from '@playwright/test';

test.describe('Top level suite', () => {
    test.describe('Nested suite', () => {
        test.describe('Doubly nested suite', () => {
            test('the test in the doubly nested suite', () => {
            });
        });
    });
});
