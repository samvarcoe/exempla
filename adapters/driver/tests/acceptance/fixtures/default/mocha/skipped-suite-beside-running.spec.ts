import { getDriver } from '../../../../../src/process-driver.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.skippedSuite('Skipped', ({ file }) => {
    traceHook(`the skipped suite's callback: ${file}`);

    before(() => traceHook('before all'));
    after(() => traceHook('after all'));
});

driver.suite('Running', () => {
    driver.test('the running test', {}, async () => traceHook('the running test'));
});
