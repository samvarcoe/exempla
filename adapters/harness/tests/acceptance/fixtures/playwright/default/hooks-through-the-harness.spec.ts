import { threadId } from 'node:worker_threads';
import { test } from '@playwright/test';
import type { TestInfo } from '@playwright/test';
import { afterAll, afterEach, beforeAll, beforeEach } from '../../../../../src/hooks.ts';
import { traceHook } from '../../../../../src/trace.ts';

const record = (tracepoint: string): void => traceHook(`[${process.pid}.${threadId}] ${tracepoint}`);
const serving = (context: unknown, tracepoint: string): void => record(`${(context as TestInfo).title}: ${tracepoint}`);

test.describe('Outer suite', () => {
    beforeAll(() => record('outer before all'));
    beforeEach((context) => serving(context, 'outer before each'));
    afterEach((context) => serving(context, 'outer after each'));
    afterAll(() => record('outer after all'));

    test('the outer test', () => record('the outer test: the test'));

    test.describe('Inner suite', () => {
        beforeAll(() => record('inner before all'));
        beforeEach((context) => serving(context, 'inner before each'));
        afterEach((context) => serving(context, 'inner after each'));
        afterAll(() => record('inner after all'));

        test('the inner test', () => record('the inner test: the test'));
    });
});
