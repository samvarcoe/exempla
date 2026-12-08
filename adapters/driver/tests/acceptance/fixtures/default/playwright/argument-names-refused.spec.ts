import { getDriver } from '../../../../../src/process-driver.ts';

const driver = getDriver();

const refusal = (): string => {
    try {
        // Two parameters: the transpiler drops the parentheses around a lone arrow parameter.
        driver.argumentNames(async (helpers, testInfo) => [helpers, testInfo], ['caller']);
        return 'not refused';
    }
    catch (error) {
        return (error as Error).message;
    }
};

driver.suite('Refused argument names', () => {
    driver.test(`refused: ${refusal()}`, {}, async () => {
    });
});
