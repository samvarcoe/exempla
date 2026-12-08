import { expect } from '@playwright/test';
import type { PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions, TestDetails, TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

type Fixtures = PlaywrightTestArgs & PlaywrightTestOptions & PlaywrightWorkerArgs & PlaywrightWorkerOptions;

const driver = getDriver() as Driver<[Fixtures, TestInfo], TestDetails, TestInfo>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

driver.suite('Held failures', () => {
    driver.test('the test with a failed soft assertion', {}, async (...native) => {
        expect.soft(1, 'the-soft-assertion').toBe(2);
        traceHook(`straight after the assertion: ${read(driver.heldFailures(native))}`);
    });
});
