import { afterEach } from 'vitest';
import type { TestContext } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], unknown, TestContext>;

driver.suite('Outer suite', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.suite('Nested suite', () => {
        afterEach(() => traceHook('nested after each'));

        driver.test('the test in the nested suite', {}, async () => traceHook('the function concludes'));
    });
});
