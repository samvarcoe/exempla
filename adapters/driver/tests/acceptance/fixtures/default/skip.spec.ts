import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Skipping', () => {
    driver.test('the test that skips itself partway through its function', {}, async (...native) => {
        driver.skip(native);

        // Unreachable on purpose: a skip that let the function carry on would have the framework rule the test failed.
        throw new Error('the fixture test continued past its skip');
    });

    driver.test('the running test', {}, async () => {
    });
});
