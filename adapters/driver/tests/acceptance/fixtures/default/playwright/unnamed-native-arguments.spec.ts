import { test } from '@playwright/test';
import type { APIRequestContext, PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions, TestDetails, TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

type Fixtures = PlaywrightTestArgs & PlaywrightTestOptions & PlaywrightWorkerArgs & PlaywrightWorkerOptions;

const driver = getDriver() as Driver<[Fixtures, TestInfo], TestDetails, TestInfo>;

const traceNativeArguments = async (test: string, fixtures: { browserName: string; request: APIRequestContext }, testInfo: TestInfo): Promise<void> => {
    const storageState = await fixtures.request.storageState();

    traceHook(`${test}: the fixture browserName "${fixtures.browserName}", the fixture request holding ${JSON.stringify(storageState)}, the info of "${testInfo.title}"`);
};

driver.suite('Native arguments the function does not name', () => {
    test('the native test', async ({ browserName, request }, testInfo) => {
        await traceNativeArguments('the native test', { browserName, request }, testInfo);
    });

    driver.test('the driver test', { argumentNames: ['browserName', 'request'] }, async (fixtures, testInfo) => {
        await traceNativeArguments('the driver test', fixtures, testInfo);
    });
});
