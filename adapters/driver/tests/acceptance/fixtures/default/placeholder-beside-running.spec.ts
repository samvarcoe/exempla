import { getDriver } from '../../../../src/process-driver.ts';
import { beforeEach } from '../../../../../harness/src/hooks.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.suite('Placeholder', () => {
    beforeEach(() => traceHook('before each'));

    driver.placeholder('the placeholder test');

    driver.test('the running test', {}, async () => {
    });
});
