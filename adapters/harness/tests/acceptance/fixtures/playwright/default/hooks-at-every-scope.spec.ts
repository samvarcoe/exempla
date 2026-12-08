import { threadId } from 'node:worker_threads';
import { test } from '@playwright/test';
import type { TestInfo } from '@playwright/test';
import { traceHook } from '../../../../../src/trace.ts';

const record = (tracepoint: string): void => traceHook(`[${process.pid}.${threadId}] ${tracepoint}`);
const serving = (testInfo: TestInfo, tracepoint: string): void => record(`${testInfo.title}: ${tracepoint}`);

/* eslint-disable no-empty-pattern */
test.describe('Outer suite', () => {
    test.beforeAll(() => record('outer before all'));
    test.beforeEach(({}, testInfo) => serving(testInfo, 'outer before each'));
    test.afterEach(({}, testInfo) => serving(testInfo, 'outer after each'));
    test.afterAll(() => record('outer after all'));

    test('the outer test', () => record('the outer test: the test'));

    test.describe('Inner suite', () => {
        test.beforeAll(() => record('inner before all'));
        test.beforeEach(({}, testInfo) => serving(testInfo, 'inner before each'));
        test.afterEach(({}, testInfo) => serving(testInfo, 'inner after each'));
        test.afterAll(() => record('inner after all'));

        test('the inner test', () => record('the inner test: the test'));
    });
});
/* eslint-enable no-empty-pattern */
