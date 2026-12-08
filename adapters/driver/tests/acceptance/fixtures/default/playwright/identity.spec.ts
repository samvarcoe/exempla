import { test } from '@playwright/test';
import type { TestInfo } from '@playwright/test';
import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver, TestHandle } from '../../../../../src/index.ts';

const driver = getDriver() as Driver<[object, TestInfo], unknown, TestInfo>;

// Playwright hands the hooks and the function serving one test the same test info.
const resolved = new WeakMap<TestInfo, TestHandle>();

const resolvedBy = (context: TestInfo): TestHandle | undefined => resolved.get(context);

const checkHook = (hook: string, context: TestInfo): void => {
    if (driver.testForHookContext(context) !== resolvedBy(context)) {
        throw new Error(`the ${hook} resolved to a test other than the one the before-each hook resolved`);
    }
};

// Playwright refuses a first parameter that is not a destructuring, hence the empty patterns.
/* eslint-disable no-empty-pattern */
const register = (name: string): void => {
    const handle = driver.test(name, {}, async ({}, testInfo) => {
        if (resolvedBy(testInfo) !== handle) {
            throw new Error(`the before-each hook resolved to a test other than "${name}"`);
        }
    });
};

driver.suite('Outer suite', () => {
    test.beforeEach(({}, testInfo) => {
        resolved.set(testInfo, driver.testForHookContext(testInfo));
    });

    driver.onTestEnded((context) => checkHook('test-ended hook', context));
    test.afterEach(({}, testInfo) => checkHook('after-each hook', testInfo));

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
/* eslint-enable no-empty-pattern */
