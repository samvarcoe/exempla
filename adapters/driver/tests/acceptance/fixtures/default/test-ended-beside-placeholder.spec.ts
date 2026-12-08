import { getDriver } from '../../../../src/process-driver.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.suite('Test-ended hook beside a placeholder test', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.placeholder('the placeholder test');

    driver.test('the running test', {}, async () => traceHook('the running test'));
});
