import { expect, test } from '@playwright/test';
import type { PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions, TestDetails, TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

type Fixtures = PlaywrightTestArgs & PlaywrightTestOptions & PlaywrightWorkerArgs & PlaywrightWorkerOptions;

const driver = getDriver() as Driver<[Fixtures, TestInfo], TestDetails, TestInfo>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

// Playwright replaces a worker after a failing test, so the attempt is read from the test's info.
driver.suite('Held failures', () => {
    test.describe.configure({ retries: 1 });

    driver.test('the test retried after a failed soft assertion', {}, async (...native) => {
        const [, testInfo] = native;

        if (testInfo.retry === 0) {
            expect.soft(1, 'the-first-attempt-soft-assertion').toBe(2);
        }

        traceHook(`attempt ${testInfo.retry + 1}: ${read(driver.heldFailures(native))}`);
    });
});
