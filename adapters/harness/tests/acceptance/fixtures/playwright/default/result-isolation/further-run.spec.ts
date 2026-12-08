import { test } from '@playwright/test';
import { traceHook } from '../../../../../../src/trace.ts';

test.describe('Further run', () => {
    test.beforeAll(() => traceHook('further run: before all'));

    test('the further run\'s first test', () => traceHook('further run: the first test'));

    test('the further run\'s second test', () => traceHook('further run: the second test'));
});
