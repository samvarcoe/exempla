import type { PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions, TestDetails, TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

type Fixtures = PlaywrightTestArgs & PlaywrightTestOptions & PlaywrightWorkerArgs & PlaywrightWorkerOptions;

const driver = getDriver() as Driver<[Fixtures, TestInfo], TestDetails, TestInfo>;

const skippingTest = (name: string, skip: (testInfo: TestInfo) => void): void => {
    driver.test(name, {}, async (...native) => {
        try {
            skip(native[1]);
        }
        catch (signal) {
            traceHook(`${name}: ${JSON.stringify(driver.heldSkip(native, signal))}`);
            throw signal;
        }
    });
};

driver.suite('Reporting a skip', () => {
    skippingTest('the test that skips itself with a reason', (testInfo) => testInfo.skip(true, 'the-skip-reason'));
    skippingTest('the test that marks itself fixme with a reason', (testInfo) => testInfo.fixme(true, 'the-fixme-reason'));
});
