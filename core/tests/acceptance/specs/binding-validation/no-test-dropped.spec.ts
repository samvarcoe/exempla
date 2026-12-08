import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf, verdictFor } from '../../support/common.ts';
import { readStream, spansOf } from '../../support/stream.ts';
import type { RunFailure } from '../../../../../adapters/harness/src/index.ts';

describe('Binding Validation - No Test Dropped', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/binding-validation';

    const testFileDir = 'tests';

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const failedTestReason = async (fixture: string): Promise<string | undefined> => {
        const result = await runTests({
            project: defaultProject,
            tests: [`tests/${fixture}.spec.ts`],
        });

        const verdict = verdictFor(result, 'Registering');
        expect(verdict?.state, 'The test making the call should fail').to.equal('failed');

        return verdict?.reason;
    };

    // A failing hook leaves no portable verdict, so the hook makes its call in a span and the record carries the failure.
    const failedHookError = async (fixture: string): Promise<string | undefined> => {
        await runTests({
            project: defaultProject,
            tests: [`tests/${fixture}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: recordFile },
        });

        const ended = spansOf(readStream(recordFile)).find(({ label }) => label === 'Register late')?.ended;
        expect(ended?.ended, 'The hook\'s span making the call should throw').to.equal('threw');

        return ended?.ended === 'threw' ? ended.error.message : undefined;
    };

    describe('Scenarios and rules are registered while their callback runs', () => {
        describe('Scenario registered after its callback returned', () => {
            it('a test', async () => {
                expect(await failedTestReason('late-scenario-from-test'), 'The test should fail on an error naming the late scenario and the test file')
                    .to.include(`Scenario "Late" is registered after its callback returned: register it while the callback runs [${testFileDir}/late-scenario-from-test.spec.ts]`);
            });

            it('a hook', async () => {
                expect(await failedHookError('late-scenario-from-hook'), 'The hook should fail on an error naming the late scenario and the test file')
                    .to.include(`Scenario "Late" is registered after its callback returned: register it while the callback runs [${testFileDir}/late-scenario-from-hook.spec.ts]`);
            });

            it("another rule's callback", async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/late-scenario-from-rule.spec.ts'],
                })) as RunFailure;

                const refusal = `Scenario "First rule's late" is registered after its callback returned: register it while the callback runs [${testFileDir}/late-scenario-from-rule.spec.ts]`;
                expect(error.message.split('\n').some((line) => line.endsWith(refusal)), `The run should stop on an error naming the late scenario and, once, the test file: ${refusal}`).to.equal(true);
            });
        });

        describe('Rule registered after the feature callback returned', () => {
            it('a test', async () => {
                expect(await failedTestReason('late-rule-from-test'), 'The test should fail on an error naming the late rule and the test file')
                    .to.include(`Rule "Late rule" is registered after the feature callback returned: register it while the callback runs [${testFileDir}/late-rule-from-test.spec.ts]`);
            });

            it('a hook', async () => {
                expect(await failedHookError('late-rule-from-hook'), 'The hook should fail on an error naming the late rule and the test file')
                    .to.include(`Rule "Late rule" is registered after the feature callback returned: register it while the callback runs [${testFileDir}/late-rule-from-hook.spec.ts]`);
            });
        });

        describe('Feature\'s scenario inside a rule', () => {
            const rows = [
                { name: 'a plain scenario', fixture: 'feature-scenario-in-rule-plain', scenario: 'Scenario in rule' },
                { name: 'a parameterised scenario', fixture: 'feature-scenario-in-rule-parameterised', scenario: 'Parameterised scenario in rule' },
            ];

            rows.forEach(({ name, fixture, scenario }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: 'core/tests/acceptance/fixtures/rules',
                        tests: [`tests/${fixture}.spec.ts`],
                    }));

                    expect(error, 'The run should stop on an error naming the scenario, the rule, and the scenario to use instead')
                        .to.have.property('message')
                        .to.include(`Scenario "${scenario}" is registered inside rule "A business rule" through the feature's scenario: use the scenario the rule callback receives [tests/${fixture}.spec.ts]`);
                });
            });
        });
    });

    describe('Feature and rule callbacks register synchronously', () => {
        const refusalOf = async (fixture: string): Promise<RunFailure> => await rejectionOf(runTests({
            project: defaultProject,
            tests: [`tests/${fixture}.spec.ts`],
        })) as RunFailure;

        describe('Callback returning a promise', () => {
            (['feature', 'rule'] as const).forEach((element) => {
                it(element, async () => {
                    const failure = await refusalOf(`async-${element}-callback`);

                    expect(failure.message, 'The run should stop on an error naming the callback and the test file')
                        .to.include(`The ${element} callback returned a promise: register its tests synchronously [${testFileDir}/async-${element}-callback.spec.ts]`);
                    expect(failure.trace, 'No test should execute').to.deep.equal([]);
                });
            });
        });

        describe('Registration after an await', () => {
            // Playwright's loader dies on the late call's unhandled rejection and reports only that, so there the message assertion catches a refused callback's promise left unsilenced (1.63.0).
            (['feature', 'rule'] as const).forEach((element) => {
                it(element, async () => {
                    const failure = await refusalOf(`await-${element}-callback`);

                    expect(failure.message, 'The refusal should be the error reported, not what the callback threw after its await')
                        .to.include(`The ${element} callback returned a promise: register its tests synchronously [${testFileDir}/await-${element}-callback.spec.ts]`);
                    expect(failure.trace, 'No test should execute').to.deep.equal([]);
                });
            });
        });
    });
});
