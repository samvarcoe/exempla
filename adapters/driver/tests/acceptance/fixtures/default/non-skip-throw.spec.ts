import { getDriver } from '../../../../src/process-driver.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.suite('Reporting a skip', () => {
    driver.test('the test whose function throws', {}, async (...native) => {
        try {
            throw new Error('the fixture test threw deliberately');
        }
        catch (error) {
            traceHook(`the test whose function throws: ${JSON.stringify(driver.heldSkip(native, error))}`);
            throw error;
        }
    });
});
