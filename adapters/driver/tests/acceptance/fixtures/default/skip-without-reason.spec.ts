import { getDriver } from '../../../../src/process-driver.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.suite('Reporting a skip', () => {
    driver.test('the test that skips itself without a reason', {}, async (...native) => {
        try {
            driver.skip(native);
        }
        catch (signal) {
            traceHook(`the test that skips itself without a reason: ${JSON.stringify(driver.heldSkip(native, signal))}`);
            throw signal;
        }
    });
});
