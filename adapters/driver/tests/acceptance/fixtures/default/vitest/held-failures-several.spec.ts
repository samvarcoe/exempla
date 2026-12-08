import type { TestContext, TestOptions } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], TestOptions, TestContext>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

driver.suite('Held failures', () => {
    driver.test('the test with several failed soft assertions', {}, async (...native) => {
        const [context] = native;

        context.expect.soft(1, 'the-first-soft-assertion').toBe(2);
        context.expect.soft(1, 'the-second-soft-assertion').toBe(3);
        traceHook(`as it completes: ${read(driver.heldFailures(native))}`);
    });
});
