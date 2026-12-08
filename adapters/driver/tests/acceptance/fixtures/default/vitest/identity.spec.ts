import { afterEach, beforeEach } from 'vitest';
import type { TestContext } from 'vitest';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver, TestHandle } from '../../../../../src/index.ts';

const driver = getDriver() as Driver<[TestContext], unknown, TestContext>;

// Vitest hands the hooks and the function serving one test the same context.
const resolved = new WeakMap<TestContext, TestHandle>();

const resolvedBy = (context: TestContext): TestHandle | undefined => resolved.get(context);

const checkHook = (hook: string, context: TestContext): void => {
    if (driver.testForHookContext(context) !== resolvedBy(context)) {
        throw new Error(`the ${hook} resolved to a test other than the one the before-each hook resolved`);
    }
};

const register = (name: string): void => {
    const handle = driver.test(name, {}, async (context) => {
        if (resolvedBy(context) !== handle) {
            throw new Error(`the before-each hook resolved to a test other than "${name}"`);
        }
    });
};

driver.suite('Outer suite', () => {
    beforeEach((context) => {
        resolved.set(context, driver.testForHookContext(context));
    });

    driver.onTestEnded((context) => checkHook('test-ended hook', context));
    afterEach((context) => checkHook('after-each hook', context));

    register('the outer test');
    register('the test with a shared name');

    driver.suite('Inner suite', () => {
        register('the inner test');
        register('the test with a shared name');

        driver.suite('Doubly nested suite', () => {
            register('the test with a shared name');
        });
    });
});
