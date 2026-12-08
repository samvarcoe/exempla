import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../../src/index.ts';
import { softFailure, statedReason, verdictFor } from '../../support/common.ts';
import { featureNamed, scenarioNamed, soleExecution } from '../../support/report.ts';
import { eventsAt, executionAt, ofKind, readStream } from '../../support/stream.ts';
import type { EventOfKind } from '../../support/stream.ts';
import type { PlainScenarioEntry, RecordEvent } from '../../../../src/index.ts';

describe('Test API - Every Check Counts', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/every-check-counts/default';

    const BLOCKED_MESSAGE = 'Test blocked before the test precondition was met:';

    const runner = `${process.env.VARIANT_RUNNER}`;

    // Mocha's ecosystem offers neither soft assertions nor expected failures. The WebdriverIO testrunner offers
    // soft assertions on Mocha, but no expected failures.
    const doesNotApplyTo: Record<string, string[]> = {
        'Soft assertion failing after the precondition is met': ['mocha'],
        'Several soft assertions failing': ['mocha'],
        'Soft assertion failing before a throw': ['mocha'],
        'Soft assertion failing in a test function that never resolves its precondition': ['mocha'],
        'Soft assertion failing before the framework cuts the test function short': ['mocha'],
        'Soft assertion failing in a before-each hook': ['mocha'],
        'Soft assertion failing on an execution the framework runs again': ['mocha'],
        'Expected failure whose checks all pass': ['mocha', 'wdio'],
        'Expected failure with a failing check: a check throws': ['mocha', 'wdio'],
        'Expected failure with a failing check: a soft assertion fails': ['mocha', 'wdio'],
    };

    const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): void => {
        if (doesNotApplyTo[scenario]?.includes(runner)) {
            test.skip();
        }
    };

    type Gathered = { name: string; message: string; stack: string };

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const runFixture = (fixture: string, { project = defaultProject } = {}) => runTests({
        project,
        tests: [`tests/${runner}/${fixture}.spec.ts`],
        env: { EXECUTION_RECORD_FILE: recordFile },
    });

    const scenarioEntryAt = (feature: string, scenario: string): PlainScenarioEntry => scenarioNamed(featureNamed(acceptanceReport(recordFile), feature), scenario);

    const functionEndedEventOf = (execution: RecordEvent[]): EventOfKind<'test-function-ended'> => {
        const [concluded, ...more] = ofKind(execution, 'test-function-ended');

        expect(concluded, 'A test-function-ended event in the execution').to.not.equal(undefined);
        expect(more, 'Further test-function-ended events in the execution').to.deep.equal([]);

        return concluded;
    };

    const thrownEndingOf = (execution: RecordEvent[]): EventOfKind<'test-function-ended'> & { ended: 'threw' } => {
        const concluded = functionEndedEventOf(execution);

        expect(concluded.ended, 'The test-function-ended event should record that the test function threw').to.equal('threw');

        return concluded as EventOfKind<'test-function-ended'> & { ended: 'threw' };
    };

    const blockedEventsIn = (execution: RecordEvent[]) => ofKind(execution, 'log').filter((event) => event.message.startsWith(BLOCKED_MESSAGE));

    describe('Failed soft assertions fail the test', () => {
        it('Soft assertion failing after the precondition is met', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing after the precondition is met');

            const result = await runFixture('soft-after-met');
            const failure = softFailure('soft-failure-breadcrumb', 2);

            const verdict = verdictFor(result, 'Soft failing after met scenario');
            expect(verdict?.state, 'A soft assertion failing after given.met() should fail the test on the runner').to.equal('failed');
            expect(verdict?.reason, 'The runner\'s failure should be the soft assertion\'s own').to.match(statedReason(failure.message));

            const execution = executionAt(readStream(recordFile), { feature: 'Soft After Met Status', scenario: 'Soft failing after met scenario' });
            expect(blockedEventsIn(execution).length, 'No log event should record the test as blocked').to.equal(0);

            const { phase, error } = thrownEndingOf(execution);
            expect(phase, 'The soft assertion failed after the precondition was met, so the phase should be behaviour').to.equal('behaviour');
            expect({ name: error.name, message: error.message }, 'The event should carry the failure\'s name and message').to.deep.equal(failure);
            expect(error.stack, 'The event should carry the failure\'s stack trace').to.be.a('string').and.include('soft-failure-breadcrumb');

            const entry = scenarioEntryAt('Soft After Met Status', 'Soft failing after met scenario');
            const reported = soleExecution(entry);
            expect(reported.status, 'The execution entry\'s status: a failed soft assertion after the precondition is met fails the claim').to.equal('failed');
            expect(entry.status, 'The scenario entry\'s status').to.equal('failed');
            expect({ name: reported.error?.name, message: reported.error?.message }, 'The execution entry should carry the failure\'s name and message').to.deep.equal(failure);
            expect(reported.error?.stack, 'The execution entry should carry the failure\'s stack trace').to.be.a('string').and.include('soft-failure-breadcrumb');
            expect(reported, 'A failing execution should carry no reason').to.not.have.property('reason');
        });
    });

    describe('Test errors carry every failed check', () => {
        it('Several soft assertions failing', async function () {
            skipWhereItDoesNotApply(this, 'Several soft assertions failing');

            const result = await runFixture('soft-several');

            expect(verdictFor(result, 'Soft failing several times scenario')?.state, 'Several soft assertions failing after given.met() should fail the test on the runner').to.equal('failed');

            const execution = executionAt(readStream(recordFile), { feature: 'Soft Several Status', scenario: 'Soft failing several times scenario' });
            expect(blockedEventsIn(execution).length, 'No log event should record the test as blocked').to.equal(0);

            const { error } = thrownEndingOf(execution);
            expect(error.name, 'The event\'s error should be an AggregateError').to.equal('AggregateError');
            expect(error.message, 'The event\'s error should count the failed checks').to.equal('2 failed checks');

            const gathered = error.errors as Gathered[];
            expect(gathered.map(({ name, message }) => ({ name, message })), 'The error should carry each failure\'s name and message, in the order the assertions failed').to.deep.equal([
                softFailure('first-soft-failure-breadcrumb', 2),
                softFailure('second-soft-failure-breadcrumb', 3),
            ]);
            expect(gathered[0].stack, 'The error should carry the first failure\'s stack trace').to.be.a('string').and.include('first-soft-failure-breadcrumb');
            expect(gathered[1].stack, 'The error should carry the second failure\'s stack trace').to.be.a('string').and.include('second-soft-failure-breadcrumb');

            const reported = soleExecution(scenarioEntryAt('Soft Several Status', 'Soft failing several times scenario'));
            expect(reported.status, 'The execution entry\'s status').to.equal('failed');
            expect(reported.error, 'The execution entry should carry the error the event carries').to.deep.equal(error);
        });

        it('Soft assertion failing before a throw', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing before a throw');

            await runFixture('soft-then-throw');

            const { error } = thrownEndingOf(executionAt(readStream(recordFile), { feature: 'Soft Then Throw Status', scenario: 'Soft failing then throwing scenario' }));
            expect(error.name, 'The event\'s error should be an AggregateError').to.equal('AggregateError');
            expect(error.message, 'The event\'s error should count the failed checks').to.equal('2 failed checks');

            const gathered = error.errors as Gathered[];
            expect(gathered.map(({ name, message }) => ({ name, message })), 'The error should carry the failure\'s name and message, then the thrown Error\'s').to.deep.equal([
                softFailure('soft-failure-breadcrumb', 2),
                { name: 'Error', message: 'test-failure-breadcrumb' },
            ]);
            expect(gathered[0].stack, 'The error should carry the failure\'s stack trace').to.be.a('string').and.include('soft-failure-breadcrumb');
            expect(gathered[1].stack, 'The error should carry the thrown Error\'s stack trace').to.be.a('string').and.include('test-failure-breadcrumb');

            const reported = soleExecution(scenarioEntryAt('Soft Then Throw Status', 'Soft failing then throwing scenario'));
            expect(reported.status, 'The execution entry\'s status').to.equal('failed');
            expect(reported.error, 'The execution entry should carry the error the event carries').to.deep.equal(error);
        });

        it('Soft assertion failing in a test function that never resolves its precondition', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing in a test function that never resolves its precondition');

            await runFixture('soft-never-resolved');

            const { error } = thrownEndingOf(executionAt(readStream(recordFile), { feature: 'Soft Never Resolved Status', scenario: 'Soft failing without resolving the precondition scenario' }));
            expect(error.name, 'The event\'s error should be an AggregateError').to.equal('AggregateError');
            expect(error.message, 'The event\'s error should count the failed checks').to.equal('2 failed checks');

            const gathered = error.errors as Gathered[];
            expect(gathered.map(({ name, message }) => ({ name, message })), 'The error should carry the failure\'s name and message, then the missing marker\'s Error').to.deep.equal([
                softFailure('soft-failure-breadcrumb', 2),
                { name: 'Error', message: 'given.met() was not called during test' },
            ]);
            expect(gathered[0].stack, 'The error should carry the failure\'s stack trace').to.be.a('string').and.include('soft-failure-breadcrumb');
        });
    });

    describe('Tests the framework abandons stay inconclusive', () => {
        it('Soft assertion failing before the framework cuts the test function short', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing before the framework cuts the test function short');

            await runFixture('soft-then-times-out', { project: 'core/tests/acceptance/fixtures/every-check-counts/soft-then-times-out' });

            const reported = soleExecution(scenarioEntryAt('Soft Then Timeout Status', 'Soft failing then timing out scenario'));
            expect(reported.status, 'The execution entry\'s status: the framework cut the execution short, so the claim has no answer, whatever failed in it').to.equal('inconclusive');
            expect(reported, 'The failure never reached a boundary, so the execution should carry no error').to.not.have.property('error');
            expect(reported, 'An execution cut short should carry no reason').to.not.have.property('reason');
        });
    });

    describe('Only the test function\'s soft assertions count', () => {
        it('Soft assertion failing in a before-each hook', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing in a before-each hook');

            await runFixture('soft-in-before-each');

            const concluded = functionEndedEventOf(executionAt(readStream(recordFile), { feature: 'Soft In Before Each Status', scenario: 'Passing scenario' }));
            expect(concluded.ended, 'The test-function-ended event should record that the test function returned: the hook\'s failure is not the test function\'s').to.equal('returned');
        });

        it('Soft assertion failing on an execution the framework runs again', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing on an execution the framework runs again');

            await runFixture('soft-retried', { project: 'core/tests/acceptance/fixtures/every-check-counts/soft-retried' });

            const atScenario = eventsAt(readStream(recordFile), { feature: 'Soft Retried Status', scenario: 'Soft failing on its first execution scenario' });
            const starts = ofKind(atScenario, 'test-started').sort((a, b) => a.timestamp - b.timestamp);
            expect(starts, 'Two executions at the scenario\'s coordinates').to.have.length(2);

            const [first, second] = starts.map((started) => atScenario.filter((event) => event.executionId === started.executionId));

            const { error } = thrownEndingOf(first);
            expect(error.message, 'The first execution\'s test-function-ended event should carry the failure').to.equal(softFailure('first-execution-soft-failure-breadcrumb', 2).message);
            expect(functionEndedEventOf(second).ended, 'The second execution\'s test-function-ended event should record that the test function returned').to.equal('returned');
        });
    });

    describe('Expected failures are read by their checks alone', () => {
        it('Expected failure whose checks all pass', async function () {
            skipWhereItDoesNotApply(this, 'Expected failure whose checks all pass');

            await runFixture('expected-failure-passes');

            const reported = soleExecution(scenarioEntryAt('Expected Failure Passing', 'Expected failure scenario'));
            expect(reported.status, 'The execution entry\'s status: every check passed, whatever the framework expected of the test').to.equal('passed');
            expect(reported, 'A passing execution should carry no error').to.not.have.property('error');
            expect(reported, 'A passing execution should carry no reason').to.not.have.property('reason');
        });

        describe('Expected failure with a failing check', () => {
            type Row = { name: string; fixture: string; feature: string; error: { name: string; message: string } };

            const rows: Row[] = [
                { name: 'a check throws', fixture: 'expected-failure-throws', feature: 'Expected Failure Throwing', error: { name: 'Error', message: 'expected-failure-breadcrumb' } },
                { name: 'a soft assertion fails', fixture: 'expected-failure-soft', feature: 'Expected Failure Failing Softly', error: softFailure('expected-failure-breadcrumb', 2) },
            ];

            rows.forEach(({ name, fixture, feature, error }) => {
                it(name, async function () {
                    skipWhereItDoesNotApply(this, `Expected failure with a failing check: ${name}`);

                    await runFixture(fixture);

                    const reported = soleExecution(scenarioEntryAt(feature, 'Expected failure scenario'));
                    expect(reported.status, 'The execution entry\'s status: a check failed, whatever the framework expected of the test').to.equal('failed');
                    expect({ name: reported.error?.name, message: reported.error?.message }, 'The execution entry should carry the failure\'s name and message').to.deep.equal(error);
                    expect(reported.error?.stack, 'The execution entry should carry the failure\'s stack trace').to.be.a('string').and.include('expected-failure-breadcrumb');
                });
            });
        });
    });
});
