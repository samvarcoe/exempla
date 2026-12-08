import { test } from '@playwright/test';
import { traceHook } from '../../../../../../src/trace.ts';

test.describe('Earlier run', () => {
    test.beforeAll(() => traceHook('earlier run: before all'));
    test.afterAll(() => traceHook('earlier run: after all'));

    test('the earlier run\'s test passes', () => traceHook('earlier run: the passing test'));

    test('the earlier run\'s test fails', () => {
        throw new Error('the earlier run\'s test failed deliberately');
    });

    test.skip('the earlier run\'s test is skipped', () => {
    });
});
