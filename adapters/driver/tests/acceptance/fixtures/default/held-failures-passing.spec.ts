import * as assert from 'node:assert/strict';
import { getDriver } from '../../../../src/process-driver.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

const read = (failures: Error[]): string => JSON.stringify(failures.map(({ name, message, stack }) => ({ name, message, stack })));

driver.suite('Held failures', () => {
    driver.test('the test whose checks all pass', {}, async (...native) => {
        assert.equal(1, 1);
        traceHook(`as it completes: ${read(driver.heldFailures(native))}`);
    });
});
