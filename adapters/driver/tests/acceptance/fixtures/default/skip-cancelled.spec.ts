import { getDriver } from '../../../../src/process-driver.ts';

const driver = getDriver();

driver.suite('Cancelling a skip', () => {
    driver.test('the test whose skip is cancelled', {}, async (...native) => {
        try {
            driver.skip(native);
        }
        catch {
            driver.cancelSkip(native);
        }

        throw new Error('the fixture test threw after cancelling its skip');
    });
});
