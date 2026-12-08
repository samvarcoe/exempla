import { beforeEach } from 'vitest';
import type { TestContext, TestOptions } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], TestOptions, TestContext>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

driver.suite('Held failures', () => {
    beforeEach((context) => {
        context.expect.soft(1, 'the-hook-soft-assertion').toBe(2);
    });

    driver.test('the test whose checks all pass', {}, async (...native) => {
        const [context] = native;

        context.expect(1).toBe(1);
        traceHook(`as it completes: ${read(driver.heldFailures(native))}`);
    });
});
