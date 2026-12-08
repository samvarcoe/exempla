import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[Mocha.Context], never, Mocha.Context>;

const traceNativeArguments = (test: string, native: [Mocha.Context]): void => {
    const [context] = native;

    traceHook(`${test}: ${native.length} native argument, the context of "${context.test!.title}"`);
};

driver.suite('Native arguments', () => {
    it('the native test', async function () {
        traceNativeArguments('the native test', [this]);
    });

    driver.test('the driver test', {}, async (...native) => {
        traceNativeArguments('the driver test', native);
    });
});
