import { getDriver } from '../../../../src/process-driver.ts';
import type { ArgumentReader } from '../../../../src/index.ts';

const driver = getDriver();

/* eslint-disable no-empty-pattern -- each function's parameter list is the form its row names */
const functions: Record<string, ArgumentReader> = {
    'a function destructuring only the caller\'s names': async ({ caller }) => caller,
    // A call with arguments in the body, where a reader looking for the first parenthesis after the parameters would find them.
    'a function taking no parameter': async () => Math.max(1, 2),
    'a function with an empty destructuring before the per-test context': async ({}, info) => info,
};
/* eslint-enable no-empty-pattern */

driver.suite('No argument names', () => {
    Object.entries(functions).forEach(([form, fn]) => {
        driver.test(`${form}: ${JSON.stringify(driver.argumentNames(fn, ['caller']))}`, { argumentNames: [] }, async () => {
        });
    });
});
