import { test } from '@playwright/test';
import type { PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions, TestDetails, TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

type Fixtures = PlaywrightTestArgs & PlaywrightTestOptions & PlaywrightWorkerArgs & PlaywrightWorkerOptions;

const driver = getDriver() as Driver<[Fixtures, TestInfo], TestDetails, TestInfo>;

const traceNativeArguments = (test: string, native: [Pick<Fixtures, 'browserName'>, TestInfo]): void => {
    const [{ browserName }, testInfo] = native;

    traceHook(`${test}: ${native.length} native arguments, the fixture browserName "${browserName}", the info of "${testInfo.title}"`);
};

driver.suite('Native arguments', () => {
    test('the native test', async ({ browserName }, testInfo) => {
        traceNativeArguments('the native test', [{ browserName }, testInfo]);
    });

    driver.test('the driver test', { argumentNames: ['browserName'] }, async ({ browserName }, testInfo) => {
        traceNativeArguments('the driver test', [{ browserName }, testInfo]);
    });
});
