import { test } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.skippedSuite('Skipped', ({ file }) => {
    traceHook(`the skipped suite's callback: ${file}`);

    test.beforeAll(() => traceHook('before all'));
    test.afterAll(() => traceHook('after all'));
});

driver.suite('Running', () => {
    driver.test('the running test', {}, async () => traceHook('the running test'));
});
