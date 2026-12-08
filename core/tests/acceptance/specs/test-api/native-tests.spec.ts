import * as path from 'node:path';
import { expect } from 'chai';
import ts from 'typescript';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf } from '../../support/common.ts';

describe('Test API - Native Tests', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/native-arguments';

    // Mocha takes no native options, and hands a test its context and nothing by name. Only Playwright reads argument names, so only it refuses a form.
    const doesNotApplyTo: Record<string, string[]> = {
        'Scenario registered with a native option': ['mocha', 'wdio'],
        'Native arguments asked for in a form the framework refuses': ['mocha', 'vitest', 'wdio'],
    };

    const testFunctions: Array<{ name: string; fixture: string; verdict: string[] }> = [
        { name: 'a scenario\'s test function', fixture: 'scenario.spec.ts', verdict: ['Native Arguments In A Scenario', 'Scenario using native arguments'] },
        { name: 'an example\'s test function', fixture: 'example.spec.ts', verdict: ['Native Arguments In An Example', 'Scenario using native arguments', 'the example'] },
    ];

    const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): string => {
        const runner = `${process.env.VARIANT_RUNNER}`;

        if (doesNotApplyTo[scenario]?.includes(runner)) {
            test.skip();
        }

        return runner;
    };

    // Each fixture checks its claim natively. A test launches its own, so a mutation run credits it with the coverage it asserts on.
    const evidenceOf = async (runner: string, fixture: string): Promise<object[]> => {
        const { evidence } = await runTests({ project: defaultProject, tests: [`tests/${runner}/${fixture}`] });

        return evidence;
    };

    const passed = (coordinates: string[]): object[] => [{ path: coordinates.slice(0, -1), name: coordinates.at(-1), state: 'passed' }];

    // Checked as `tsc --project` checks them, one program per variant.
    let program: ts.Program | undefined;

    const typeErrorsIn = (runner: string, fixture: string): string[] => {
        if (program === undefined) {
            const configFile = path.resolve(defaultProject, 'tests', runner, 'tsconfig.json');
            const { config } = ts.readConfigFile(configFile, ts.sys.readFile);
            const { options, fileNames } = ts.parseJsonConfigFileContent(config, ts.sys, path.dirname(configFile));
            program = ts.createProgram(fileNames, options);
        }

        const source = program.getSourceFile(path.resolve(defaultProject, 'tests', runner, fixture));

        expect(source, `The ${runner} type check misses ${fixture}`).to.not.equal(undefined);

        return ts.getPreEmitDiagnostics(program, source).map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
    };

    describe('Test functions receive Exempla\'s helpers among their native arguments', () => {
        describe('Test function using native arguments', () => {
            testFunctions.forEach(({ name, fixture, verdict }) => {
                it(name, async function () {
                    const runner = skipWhereItDoesNotApply(this, 'Test function using native arguments');

                    expect(await evidenceOf(runner, fixture), 'The fixture checking where its helpers and native arguments arrive').to.deep.equal(passed(verdict));
                });
            });
        });
    });

    describe('Native arguments are typed as the framework types them', () => {
        describe('Test function type-checked against its runner\'s entry point', () => {
            testFunctions.forEach(({ name, fixture }) => {
                it(name, function () {
                    const runner = skipWhereItDoesNotApply(this, 'Test function type-checked against its runner\'s entry point');

                    expect(typeErrorsIn(runner, fixture), 'Type errors in the fixture asserting each native argument\'s type').to.deep.equal([]);
                });
            });
        });
    });

    describe('A scenario\'s native options reach the framework as given', () => {
        describe('Scenario registered with a native option', () => {
            const rows: Array<{ name: string; fixture: string; verdict: string[] }> = [
                { name: 'a plain scenario', fixture: 'scenario-option.spec.ts', verdict: ['Native Option On A Scenario', 'Scenario registered with a native option'] },
                { name: 'a parameterised scenario', fixture: 'example-option.spec.ts', verdict: ['Native Option On An Example', 'Scenario registered with a native option', 'the example'] },
            ];

            rows.forEach(({ name, fixture, verdict }) => {
                it(name, async function () {
                    const runner = skipWhereItDoesNotApply(this, 'Scenario registered with a native option');

                    expect(await evidenceOf(runner, fixture), 'The fixture reading the option off the framework\'s view of its running test').to.deep.equal(passed(verdict));
                });
            });
        });
    });

    describe('Native arguments are asked for by the framework\'s own rule', () => {
        it('Native arguments asked for in a form the framework refuses', async function () {
            const runner = skipWhereItDoesNotApply(this, 'Native arguments asked for in a form the framework refuses');
            // Playwright's refusal of a first parameter that is not destructured (1.63.0).
            const refusal = 'First argument must use the object destructuring pattern: first';

            const nativeTest = await rejectionOf(runTests({ project: defaultProject, tests: [`tests/${runner}/refused-native-test.test.ts`] }));
            const scenario = await rejectionOf(runTests({ project: defaultProject, tests: [`tests/${runner}/refused-scenario.spec.ts`] }));

            expect(nativeTest, 'The run of a native test whose first parameter is not destructured').to.have.property('message').that.includes(refusal);
            expect(scenario, 'The run of a scenario whose first parameter is not destructured').to.have.property('message').that.includes(refusal);
        });
    });
});
