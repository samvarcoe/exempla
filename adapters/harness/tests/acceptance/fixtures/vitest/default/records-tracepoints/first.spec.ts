import { afterEach, beforeEach, describe, it } from 'vitest';
import type { TestContext } from 'vitest';
import { traceHook } from '../../../../../../src/trace.ts';

const serving = (context: TestContext, tracepoint: string): void => traceHook(`first file, ${context.task.name}: ${tracepoint}`);

describe('First file', () => {
    beforeEach((context) => serving(context, 'before each'));
    afterEach((context) => serving(context, 'after each'));

    it('opening test', () => traceHook('first file, opening test: the test'));
    it('closing test', () => traceHook('first file, closing test: the test'));
});
