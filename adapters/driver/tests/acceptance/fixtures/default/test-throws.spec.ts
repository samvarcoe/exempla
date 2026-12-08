import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Throwing', () => {
    driver.test('the test whose function throws', {}, async () => {
        throw new Error('the fixture test threw deliberately');
    });
});
