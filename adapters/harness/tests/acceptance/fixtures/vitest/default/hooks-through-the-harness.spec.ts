import { threadId } from 'node:worker_threads';
import { describe, it } from 'vitest';
import type { TestContext } from 'vitest';
import { afterAll, afterEach, beforeAll, beforeEach } from '../../../../../src/hooks.ts';
import { traceHook } from '../../../../../src/trace.ts';

const record = (tracepoint: string): void => traceHook(`[${process.pid}.${threadId}] ${tracepoint}`);
const serving = (context: unknown, tracepoint: string): void => record(`${(context as TestContext).task.name}: ${tracepoint}`);

describe('Outer suite', () => {
    beforeAll(() => record('outer before all'));
    beforeEach((context) => serving(context, 'outer before each'));
    afterEach((context) => serving(context, 'outer after each'));
    afterAll(() => record('outer after all'));

    it('the outer test', () => record('the outer test: the test'));

    describe('Inner suite', () => {
        beforeAll(() => record('inner before all'));
        beforeEach((context) => serving(context, 'inner before each'));
        afterEach((context) => serving(context, 'inner after each'));
        afterAll(() => record('inner after all'));

        it('the inner test', () => record('the inner test: the test'));
    });
});
