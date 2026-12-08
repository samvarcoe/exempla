import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Suite reading its file', ({ file }) => {
    driver.test(`file: ${file}`, {}, async () => {
    });
});
