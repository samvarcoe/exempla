import { vi } from 'vitest';
import type { TestContext } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver } from '../../../../../src/index.ts';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const driver = getDriver() as Driver<[TestContext], unknown, TestContext>;

// Vitest's test context has no timeout setter, so the file sets one for the tests it registers after this.
vi.setConfig({ testTimeout: 10 });

driver.suite('Test-ended hook after a function the framework cuts short', () => {
    driver.onTestEnded(() => traceHook('test-ended'));

    driver.test('the test whose function outlasts the timeout', {}, async () => {
        await new Promise(() => undefined);
    });
});
