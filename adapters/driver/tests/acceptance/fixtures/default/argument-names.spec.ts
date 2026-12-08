import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

const names = driver.argumentNames(({ caller, request, browserName: browser }) => [caller, request, browser], ['caller']);

driver.suite('Argument names', () => {
    driver.test(`argument names: ${JSON.stringify(names)}`, {}, async () => {
    });
});
