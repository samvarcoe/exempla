import { getDriver } from '../../../../src/process-driver.ts';
import { traceHook } from '../../../../../harness/src/trace.ts';

const driver = getDriver();

driver.suite('Outer suite', () => {
    driver.onTestEnded((context) => traceHook(`${driver.testForHookContext(context).name}: test-ended`));

    driver.test('the outer test', {}, async () => traceHook('the outer test: the test'));

    driver.suite('Inner suite', () => {
        driver.test('the inner test', {}, async () => traceHook('the inner test: the test'));

        driver.suite('Doubly nested suite', () => {
            driver.test('the doubly nested test', {}, async () => traceHook('the doubly nested test: the test'));
        });
    });
});
