import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Top level suite', () => {
    driver.test('the test at the top level', {}, async () => {
    });
});
