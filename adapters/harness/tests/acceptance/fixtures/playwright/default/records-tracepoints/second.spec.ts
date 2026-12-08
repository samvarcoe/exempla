import { test } from '@playwright/test';
import type { TestInfo } from '@playwright/test';
import { traceHook } from '../../../../../../src/trace.ts';

const serving = (testInfo: TestInfo, tracepoint: string): void => traceHook(`second file, ${testInfo.title}: ${tracepoint}`);

/* eslint-disable no-empty-pattern */
test.describe('Second file', () => {
    test.beforeEach(({}, testInfo) => serving(testInfo, 'before each'));
    test.afterEach(({}, testInfo) => serving(testInfo, 'after each'));

    test('opening test', () => traceHook('second file, opening test: the test'));
    test('closing test', () => traceHook('second file, closing test: the test'));
});
/* eslint-enable no-empty-pattern */
