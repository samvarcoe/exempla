import { afterEach, beforeEach, describe, it } from 'vitest';
import type { TestContext } from 'vitest';
import { traceHook } from '../../../../../../src/trace.ts';

const serving = (context: TestContext, tracepoint: string): void => traceHook(`second file, ${context.task.name}: ${tracepoint}`);

describe('Second file', () => {
    beforeEach((context) => serving(context, 'before each'));
    afterEach((context) => serving(context, 'after each'));

    it('opening test', () => traceHook('second file, opening test: the test'));
    it('closing test', () => traceHook('second file, closing test: the test'));
});
