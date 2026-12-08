import { getDriver } from '../../../../src/process-driver.ts';
import { nativeOption } from '../../../../../harness/src/hooks.ts';

const driver = getDriver();

// Vitest retries a test in the worker that ran it, so the count outlives a failed attempt.
const failingItsFirstAttempt = (): () => Promise<void> => {
    let attempts = 0;

    return async () => {
        attempts += 1;

        if (attempts === 1) {
            throw new Error('the first attempt fails');
        }
    };
};

driver.suite('Native options', () => {
    driver.test('the test registered with the supplied option', { options: nativeOption }, failingItsFirstAttempt());
    driver.test('the test registered without it', {}, failingItsFirstAttempt());
});
