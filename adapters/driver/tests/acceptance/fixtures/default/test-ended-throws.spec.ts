import { getDriver } from '../../../../src/process-driver.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.suite('Test-ended hook after a throwing function', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.test('the test whose function throws', {}, async () => {
        traceHook('the function concludes');
        throw new Error('the fixture test threw deliberately');
    });
});
