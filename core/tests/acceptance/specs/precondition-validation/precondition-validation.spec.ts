import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { executionAt, ofKind, readStream } from '../../support/stream.ts';
import { softFailure, statedReason, verdictFor } from '../../support/common.ts';
import type { Address } from '../../support/stream.ts';
import type { LogLevel } from '../../../../src/index.ts';

describe('Precondition Validation', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/precondition-validation/default';

    const PRECONDITION_MET_MESSAGE = 'Scenario precondition met, continuing with test';
    const BLOCKED_MESSAGE = 'Test blocked before the test precondition was met:';

    // Mocha's ecosystem offers no soft assertions.
    const doesNotApplyTo: Record<string, string[]> = {
        'Soft assertion failing before the precondition is met': ['mocha'],
    };

    const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): string => {
        const runner = `${process.env.VARIANT_RUNNER}`;

        if (doesNotApplyTo[scenario]?.includes(runner)) {
            test.skip();
        }

        return runner;
    };

    const logEventsAt = (address: Address, level: LogLevel) =>
        ofKind(executionAt(readStream(reportFile), address), 'log').filter((event) => event.level === level);

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    describe('Every scenario resolves its precondition exactly once', () => {
        it('Missing marker call', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/missing-marker.spec.ts'],
            });

            const verdict = verdictFor(result, 'Missing marker call');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A scenario that never calls given.met() should fail').to.equal('failed');
            expect(verdict?.reason, 'The failure message should indicate the marker was not called').to.match(statedReason('given.met() was not called during test'));
        });

        it('Multiple marker calls', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/multiple-calls.spec.ts'],
            });

            const verdict = verdictFor(result, 'Multiple marker calls');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A second call to given.met() should fail the test').to.equal('failed');
            expect(verdict?.reason, 'The failure message should indicate the marker may only be called once per test').to.match(statedReason('given.met() may only be called once per test'));
        });
    });

    describe('Tests run when their preconditions are met', () => {
        it('Successful precondition', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/successful.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const verdict = verdictFor(result, 'Successful precondition');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'The test should pass, proving the test function ran on after given.met()').to.equal('passed');

            const preconditionEvents = logEventsAt({ feature: 'Precondition Validation Successful', scenario: 'Successful precondition' }, 'debug').filter((event) => event.message === PRECONDITION_MET_MESSAGE);
            expect(preconditionEvents.length, 'A debug log event should record that the precondition was met').to.equal(1);
        });

        it('No preconditions', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/no-preconditions.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const verdict = verdictFor(result, 'No preconditions');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A scenario with no setup code still calls given.met() and should pass').to.equal('passed');

            const preconditionEvents = logEventsAt({ feature: 'Precondition Validation No Preconditions', scenario: 'No preconditions' }, 'debug').filter((event) => event.message === PRECONDITION_MET_MESSAGE);
            expect(preconditionEvents.length, 'A debug log event should record that the precondition was met').to.equal(1);
        });

        it('Error after the precondition is met', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/error-after-met.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const verdict = verdictFor(result, 'Error after the precondition is met');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A throw after given.met() should fail the test').to.equal('failed');
            expect(verdict?.reason, 'The failure message should be the thrown Error\'s own').to.match(statedReason('post-marker-failure-breadcrumb'));

            const blockedEvents = ofKind(executionAt(readStream(reportFile), { feature: 'Precondition Validation Error After Met', scenario: 'Error after the precondition is met' }), 'log').filter((event) => event.message.startsWith(BLOCKED_MESSAGE));
            expect(blockedEvents.length, 'No log event should record the test as blocked').to.equal(0);
        });
    });

    describe('Setup errors block the test', () => {
        it('Precondition throws an Error', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/failure.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const verdict = verdictFor(result, 'Precondition throws an Error');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A test blocked by an errored precondition should fail on the runner').to.equal('failed');
            expect(verdict?.reason, 'The failure message should be the thrown Error\'s own').to.match(statedReason('precondition-error-breadcrumb'));
            expect(result.exitCode, 'A blocked test should fail the run').to.not.equal(0);

            const errorEvents = logEventsAt({ feature: 'Precondition Validation Failure', scenario: 'Precondition throws an Error' }, 'error');
            expect(errorEvents.length, 'An error log event should record why the test is blocked').to.equal(1);
            expect(errorEvents[0].message, 'The error log event should open with the reason the test was blocked').to.match(new RegExp(`^${BLOCKED_MESSAGE}`));
            expect(errorEvents[0].message, 'The error log event should include the thrown error').to.include('precondition-error-breadcrumb');
        });

        it('Precondition throws a non-Error value', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/failure-non-error.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const verdict = verdictFor(result, 'Precondition throws a non-Error value');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A test blocked by a non-Error value thrown in its precondition should fail on the runner').to.equal('failed');
            expect(verdict?.reason, 'The runner states the thrown value in its own words, so the failure message should carry it').to.include('precondition-non-error-breadcrumb');
            expect(result.exitCode, 'A blocked test should fail the run').to.not.equal(0);

            const errorEvents = logEventsAt({ feature: 'Precondition Validation Failure Non Error', scenario: 'Precondition throws a non-Error value' }, 'error');
            expect(errorEvents.length, 'An error log event should record why the test is blocked').to.equal(1);
            expect(errorEvents[0].message, 'The error log event should open with the reason the test was blocked').to.match(new RegExp(`^${BLOCKED_MESSAGE}`));
            expect(errorEvents[0].message, 'The error log event should include the thrown non-Error value').to.include('precondition-non-error-breadcrumb');
        });

        it('Soft assertion failing before the precondition is met', async function () {
            const runner = skipWhereItDoesNotApply(this, 'Soft assertion failing before the precondition is met');

            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/precondition-validation/runner-dependent',
                tests: [`tests/${runner}/soft-before-met.spec.ts`],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const scenario = 'Soft assertion failing before the precondition is met';
            const verdict = verdictFor(result, scenario);
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A test blocked by a soft assertion failing in its setup should fail on the runner').to.equal('failed');
            expect(verdict?.reason, 'The failure message should be the soft assertion\'s own').to.match(statedReason(softFailure('precondition-soft-failure-breadcrumb', 2).message));
            expect(result.exitCode, 'A blocked test should fail the run').to.not.equal(0);

            const infoMessages = logEventsAt({ feature: 'Precondition Validation Soft Before Met', scenario }, 'info').map((event) => event.message);
            expect(infoMessages, 'Code after the marker should not run').to.not.include('post-marker-breadcrumb');

            const errorEvents = logEventsAt({ feature: 'Precondition Validation Soft Before Met', scenario }, 'error');
            expect(errorEvents.length, 'An error log event should record why the test is blocked').to.equal(1);
            expect(errorEvents[0].message, 'The error log event should open with the reason the test was blocked').to.match(new RegExp(`^${BLOCKED_MESSAGE}`));
            expect(errorEvents[0].message, 'The error log event should include the failure').to.include('precondition-soft-failure-breadcrumb');
        });
    });

    describe('Examples resolve their preconditions independently', () => {
        it('Precondition met in every example', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/examples-all-pass.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const exampleNames = ['first example', 'second example', 'third example'];

            for (const name of exampleNames) {
                const verdict = verdictFor(result, name);
                expect(verdict, `Example "${name}" should have run`).to.not.equal(undefined);
                expect(verdict?.path.at(-1), `Parent suite of the "${name}" test`).to.equal('Precondition met in every example');
                expect(verdict?.state, `Example "${name}" should pass — proving its own Given phase completed independently`).to.equal('passed');
            }

            for (const example of exampleNames) {
                const preconditionEvents = logEventsAt({ feature: 'Precondition Validation Examples All Pass', scenario: 'Precondition met in every example', example }, 'debug').filter((event) => event.message === PRECONDITION_MET_MESSAGE);
                expect(preconditionEvents.length, `A debug log event should record that the precondition was met in "${example}"`).to.equal(1);
            }
        });

        it('Precondition only met in some examples', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/examples-mixed.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const failingResult = verdictFor(result, 'failing example');
            expect(failingResult?.state, 'The example with the errored precondition should fail on the runner').to.equal('failed');
            expect(failingResult?.reason, 'The failure should be the example\'s own thrown Error').to.match(statedReason('templated-precondition-failure'));

            const passingA = verdictFor(result, 'passing example a');
            expect(passingA?.state, 'An example whose precondition is met should run its test function to the end and pass').to.equal('passed');

            const passingB = verdictFor(result, 'passing example b');
            expect(passingB?.state, 'An example whose precondition is met should run its test function to the end and pass').to.equal('passed');

            const examples = ['failing example', 'passing example a', 'passing example b'];
            const errorEvents = examples.flatMap((example) => logEventsAt({ feature: 'Precondition Validation Examples Mixed', scenario: 'Precondition only met in some examples', example }, 'error').map((event) => ({ example, message: event.message })));
            expect(errorEvents.map((event) => event.example), 'Only the failing example should produce an error log event').to.deep.equal(['failing example']);
            expect(errorEvents[0].message, 'The error log event should include the thrown error').to.include('templated-precondition-failure');
        });
    });
});
