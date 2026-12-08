import { afterAll, beforeAll } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.skippedSuite('Skipped', ({ file }) => {
    traceHook(`the skipped suite's callback: ${file}`);

    beforeAll(() => traceHook('before all'));
    afterAll(() => traceHook('after all'));
});

driver.suite('Running', () => {
    driver.test('the running test', {}, async () => traceHook('the running test'));
});
