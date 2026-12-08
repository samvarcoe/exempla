import { test } from '@playwright/test';

test.describe('Passing suite', () => {
    test('the test outside the failing suite passes', () => {
    });
});

test.describe('Failing suite', () => {
    test.beforeAll(() => {
        throw new Error('the hook failed deliberately');
    });

    test('the first test beneath the failing hook', () => {
    });

    test('the second test beneath the failing hook', () => {
    });
});
