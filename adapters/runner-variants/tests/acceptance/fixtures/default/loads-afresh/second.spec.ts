import * as path from 'node:path';
import { traceHook } from '../../../../../../harness/src/trace.ts';

const runnerVariant = (): string => `${process.env.VARIANT_RUNNER}:${process.env.VARIANT_MODE}`;
const loadedOn = runnerVariant();
let testsRun = 0;

const recordTest = (where: string, file: string | undefined): void => {
    testsRun += 1;
    traceHook(`second: ${where}, runs on ${runnerVariant()}, filed under ${path.relative(process.cwd(), file ?? '')}, tests run in the file: ${testsRun}`);
};

before(() => traceHook(`second: before all, outside any suite, runs on ${runnerVariant()}`));

it(`second: outside any suite, loaded on ${loadedOn}`, function () {
    recordTest('outside any suite', this.test?.file);
});

describe('Second suite', () => {
    const registeredOn = runnerVariant();

    before(() => traceHook(`second: before all, in a suite, runs on ${runnerVariant()}`));

    it(`second: in a suite, registered on ${registeredOn}`, function () {
        recordTest('in a suite', this.test?.file);
    });
});
