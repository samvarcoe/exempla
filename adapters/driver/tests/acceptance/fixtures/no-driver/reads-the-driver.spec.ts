import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Suite with no driver set', () => {
    driver.test('the test that never registers', {}, async () => {
    });
});
