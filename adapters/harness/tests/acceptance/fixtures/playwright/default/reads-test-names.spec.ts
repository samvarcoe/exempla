import { test } from '@playwright/test';
import { testName } from '../../../../../src/hooks.ts';

/* eslint-disable no-empty-pattern */
const register = (name: string): void => {
    test(name, ({}, testInfo) => {
        if (testName(testInfo) !== name) {
            throw new Error(`the harness named "${testName(testInfo)}" for the test "${name}"`);
        }
    });
};
/* eslint-enable no-empty-pattern */

test.describe('Outer suite', () => {
    register('the outer test');

    test.describe('Inner suite', () => {
        register('the inner test');

        test.describe('Doubly nested suite', () => {
            register('the doubly nested test');
        });
    });
});
