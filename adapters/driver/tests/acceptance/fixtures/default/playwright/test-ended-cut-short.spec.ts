import { test } from '@playwright/test';
import type { TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[object, TestInfo], unknown, TestInfo>;

// Playwright's test timeout also covers the hooks and fixtures around the function, so it carries headroom.
test.setTimeout(200);

driver.suite('Test-ended hook after a function the framework cuts short', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.test('the test whose function outlasts the timeout', {}, async () => {
        await new Promise(() => undefined);
    });
});
