import { test } from '@playwright/test';
import type { TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[object, TestInfo], unknown, TestInfo>;

driver.suite('Outer suite', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.suite('Nested suite', () => {
        test.afterEach(() => traceHook('nested after each'));

        driver.test('the test in the nested suite', {}, async () => traceHook('the function concludes'));
    });
});
