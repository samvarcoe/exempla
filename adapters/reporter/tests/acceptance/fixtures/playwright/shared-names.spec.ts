import { test } from '@playwright/test';

const hooksRun: string[] = [];

test.describe('First suite', () => {
    test.beforeAll(() => {
        hooksRun.push('before all');
    });

    test.beforeEach(() => {
        hooksRun.push('before each');
    });

    test.afterEach(() => {
        hooksRun.push('after each');
    });

    test.afterAll(() => {
        hooksRun.push('after all');
    });

    test('the test with a shared name', () => {
        if (hooksRun.join(', ') !== 'before all, before each') {
            throw new Error(`Hooks that ran before the test: ${hooksRun.join(', ')}`);
        }
    });
});

test.describe('Second suite', () => {
    test('the test with a shared name', () => {
    });
});
