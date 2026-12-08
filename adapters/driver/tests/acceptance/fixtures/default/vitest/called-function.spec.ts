import { it } from 'vitest';
import type { TestContext } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], unknown, TestContext>;

type Helpers = { helper: string };

const nativeArguments = ({ task, expect }: TestContext): string => `the context of "${task.name}", expect naming "${expect.getState().currentTestName}"`;

driver.suite('Called function', () => {
    it('the native test', async (context) => {
        traceHook(`the native test: ${nativeArguments(context)}`);
    });

    driver.test('the driver test', {}, async (...native) => {
        await driver.callWithHelpers((first: Helpers & TestContext, ...after: unknown[]) => {
            traceHook(`the driver test: the helper "${first.helper}", ${1 + after.length} parameter, ${nativeArguments(first)}`);
        }, { helper: 'from the caller' }, native);
    });
});
