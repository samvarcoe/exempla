import { test } from '@playwright/test';
import type { PlaywrightTestArgs, PlaywrightTestOptions, PlaywrightWorkerArgs, PlaywrightWorkerOptions, TestDetails, TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

type Fixtures = PlaywrightTestArgs & PlaywrightTestOptions & PlaywrightWorkerArgs & PlaywrightWorkerOptions;

const driver = getDriver() as Driver<[Fixtures, TestInfo], TestDetails, TestInfo>;

type Helpers = { helper: string };

driver.suite('Called function', () => {
    test('the native test', async ({ browserName }, testInfo) => {
        traceHook(`the native test: the fixture browserName "${browserName}", the info of "${testInfo.title}"`);
    });

    driver.test('the driver test', { argumentNames: ['browserName'] }, async (...native) => {
        await driver.callWithHelpers((first: Helpers & Fixtures, testInfo: TestInfo, ...after: unknown[]) => {
            traceHook(`the driver test: the helper "${first.helper}", ${2 + after.length} parameters, the fixture browserName "${first.browserName}", the info of "${testInfo.title}"`);
        }, { helper: 'from the caller' }, native);
    });
});
