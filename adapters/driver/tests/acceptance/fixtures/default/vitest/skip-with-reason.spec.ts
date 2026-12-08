import type { TestContext, TestOptions } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], TestOptions, TestContext>;

driver.suite('Reporting a skip', () => {
    driver.test('the test that skips itself with a reason', {}, async (...native) => {
        const [context] = native;

        try {
            context.skip('the-skip-reason');
        }
        catch (signal) {
            traceHook(`the test that skips itself with a reason: ${JSON.stringify(driver.heldSkip(native, signal))}`);
            throw signal;
        }
    });
});
