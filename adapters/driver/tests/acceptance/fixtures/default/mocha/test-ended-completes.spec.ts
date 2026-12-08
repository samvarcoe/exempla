import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[Mocha.Context], unknown, Mocha.Context>;

driver.suite('Test-ended hook after a completing function', () => {
    driver.onTestEnded(() => traceHook('test-ended'));
    afterEach(() => traceHook('after each'));

    driver.test('the test whose function completes', {}, async () => traceHook('the function concludes'));
});
