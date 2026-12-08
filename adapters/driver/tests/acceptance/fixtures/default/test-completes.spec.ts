import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Completing', () => {
    driver.test('the test whose function completes', {}, async () => {
    });
});
