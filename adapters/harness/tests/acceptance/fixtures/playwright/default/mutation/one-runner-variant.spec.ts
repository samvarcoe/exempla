import { INSTRUMENTER_CONSTANTS } from '@stryker-mutator/api/core';
import { test } from '@playwright/test';
import { runTests } from '../../../../../../src/index.ts';
import { traceHook } from '../../../../../../src/trace.ts';

// Holding Stryker's namespace makes this call a mutation run's; under a real mutation run it already exists.
(globalThis as Record<string, unknown>)[INSTRUMENTER_CONSTANTS.NAMESPACE] ??= {};

test.describe('Caller registered for one runner variant', () => {
    test('the caller launches a run', async () => {
        try {
            await runTests({ project: '.', tests: ['writes-marker.spec.ts'] });
            traceHook('resolved');
        }
        catch (error) {
            traceHook(`rejected: ${(error as Error).message}`);
        }
    });
});
