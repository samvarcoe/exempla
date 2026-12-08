import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[Mocha.Context], never, Mocha.Context>;

type Helpers = { helper: string };

driver.suite('Called function', () => {
    it('the native test', async function () {
        traceHook(`the native test: the context of "${this.test!.title}"`);
    });

    driver.test('the driver test', {}, async (...native) => {
        await driver.callWithHelpers(function (this: Mocha.Context, first: Helpers, ...after: unknown[]) {
            traceHook(`the driver test: the helper "${first.helper}", ${1 + after.length} parameter, the context of "${this.test!.title}"`);
        }, { helper: 'from the caller' }, native);
    });
});
