import { expect } from 'expect-webdriverio';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[Mocha.Context], never, Mocha.Context>;

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

// expect-webdriverio's expect takes no message, so the label is the value received.
driver.suite('Held failures', () => {
    driver.test('the test with a failed soft assertion', {}, async (...native) => {
        expect.soft('the-soft-assertion').toBe(2);
        traceHook(`straight after the assertion: ${read(driver.heldFailures(native))}`);
    });
});
