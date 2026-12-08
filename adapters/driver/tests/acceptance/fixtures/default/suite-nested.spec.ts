import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Outer suite', () => {
    driver.suite('Inner suite', () => {
        driver.test('the test in the nested suite', {}, async () => {
        });
    });
});
