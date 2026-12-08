import { INSTRUMENTER_CONSTANTS } from '@stryker-mutator/api/core';
import { describe, it } from 'vitest';
import { runTests } from '../../../../../../src/index.ts';
import { traceHook } from '../../../../../../src/trace.ts';

// Holding Stryker's namespace makes this call a mutation run's; under a real mutation run it already exists.
(globalThis as Record<string, unknown>)[INSTRUMENTER_CONSTANTS.NAMESPACE] ??= {};

describe('Caller registered for one runner variant', () => {
    it('the caller launches a run', async () => {
        try {
            await runTests({ project: '.', tests: ['writes-marker.spec.ts'] });
            traceHook('resolved');
        }
        catch (error) {
            traceHook(`rejected: ${(error as Error).message}`);
        }
    });
});
