import type { TestContext, TestOptions } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], TestOptions, TestContext>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

// Vitest retries a test in the worker that ran it, so the count outlives a failed attempt.
let attempts = 0;

driver.suite('Held failures', () => {
    driver.test('the test retried after a failed soft assertion', { options: { retry: 1 } }, async (...native) => {
        const [context] = native;
        attempts += 1;

        if (attempts === 1) {
            context.expect.soft(1, 'the-first-attempt-soft-assertion').toBe(2);
        }

        traceHook(`attempt ${attempts}: ${read(driver.heldFailures(native))}`);
    });
});
