import { expect } from 'expect-webdriverio';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[Mocha.Context], never, Mocha.Context>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

// Mocha retries a test in the worker that ran it, so the count outlives a failed attempt.
let attempts = 0;

driver.suite('Held failures', () => {
    driver.test('the test retried after a failed soft assertion', {}, async (...native) => {
        const [context] = native;
        context.retries(1);
        attempts += 1;

        if (attempts === 1) {
            expect.soft('the-first-attempt-soft-assertion').toBe(2);
        }

        traceHook(`attempt ${attempts}: ${read(driver.heldFailures(native))}`);

        // The testrunner passes a test whose soft assertion failed (9.33.1), so the first attempt throws to be retried.
        if (attempts === 1) {
            throw new Error('the first attempt failed');
        }
    });
});
