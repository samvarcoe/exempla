import { it } from 'vitest';
import type { TestContext } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], unknown, TestContext>;

const traceNativeArguments = (test: string, native: [TestContext]): void => {
    const [context] = native;

    traceHook(`${test}: ${native.length} native argument, the context of "${context.task.name}"`);
};

driver.suite('Native arguments', () => {
    it('the native test', async (...native) => {
        traceNativeArguments('the native test', native);
    });

    driver.test('the driver test', {}, async (...native) => {
        traceNativeArguments('the driver test', native);
    });
});
