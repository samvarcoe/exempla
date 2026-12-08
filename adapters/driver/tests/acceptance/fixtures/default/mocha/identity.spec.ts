import { getDriver } from '../../../../../src/process-driver.ts';
import type { Driver, TestHandle } from '../../../../../src/index.ts';

const driver = getDriver() as Driver<[Mocha.Context], unknown, Mocha.Context>;

// Mocha's contexts are suite-scoped and prototype-chained, so a value a test wrote would not reach
// an outer suite's hook. Only the before-each hook writes one.
const RESOLVED = 'resolvedByBeforeEach';

const resolvedBy = (context: Mocha.Context): TestHandle | undefined => context[RESOLVED] as TestHandle | undefined;

const checkHook = (hook: string, context: Mocha.Context): void => {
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
    beforeEach(function () {
        this[RESOLVED] = driver.testForHookContext(this);
    });

    driver.onTestEnded((context) => checkHook('test-ended hook', context));
    afterEach(function () {
        checkHook('after-each hook', this);
    });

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
