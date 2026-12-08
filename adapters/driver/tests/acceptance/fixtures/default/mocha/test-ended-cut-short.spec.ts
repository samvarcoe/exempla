import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[Mocha.Context], unknown, Mocha.Context>;

driver.suite('Test-ended hook after a function the framework cuts short', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.test('the test whose function outlasts the timeout', {}, async (context) => {
        context.timeout(10);
        await new Promise(() => undefined);
    });
});
