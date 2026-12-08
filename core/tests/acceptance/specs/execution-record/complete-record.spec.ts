import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { ofKind, readStream, spansOf, eventsAt, executionAt, messagesOf } from '../../support/stream.ts';
import { rejectionOf, RUN_START, softFailure } from '../../support/common.ts';
import type { Address, EventOfKind, SpanEvents } from '../../support/stream.ts';
import type { RecordEvent } from '../../../../src/index.ts';

describe('Execution Record - Complete Record', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/execution-record/default';
    const spansTimeoutProject = 'core/tests/acceptance/fixtures/spans/timeout';
    const scenarioTimeoutProject = 'core/tests/acceptance/fixtures/execution-record/scenario-timeout';
    const runnerDependentProject = 'core/tests/acceptance/fixtures/execution-record/runner-dependent';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const runner = `${process.env.VARIANT_RUNNER}`;

    // Mocha's ecosystem offers no soft assertions.
    const doesNotApplyTo: Record<string, string[]> = {
        'Soft assertion failing before the precondition is met': ['mocha'],
        'Soft assertion failing before the precondition is declared unmet': ['mocha'],
        'Framework skip with a reason before the precondition is met': ['mocha', 'wdio'],
        'Scenario however its test ends: fails softly': ['mocha'],
    };

    const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): void => {
        if (doesNotApplyTo[scenario]?.includes(runner)) {
            test.skip();
        }
    };

    const runFixture = async (fixture: string, { project = defaultProject, clock = false } = {}): Promise<RecordEvent[]> => {
        await runTests({
            project,
            tests: [`tests/${fixture}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: reportFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return readStream(reportFile);
    };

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

    const soleTestEndedEventOf = (execution: RecordEvent[]): EventOfKind<'test-ended'> => {
        const [testEnded, ...more] = ofKind(execution, 'test-ended');

        expect(testEnded, 'A test-ended event in the execution').to.not.equal(undefined);
        expect(more, 'Further test-ended events in the execution').to.deep.equal([]);

        return testEnded;
    };

    const runSpanFixture = async (fixture: string, { project = 'core/tests/acceptance/fixtures/spans/default', clock = false } = {}): Promise<RecordEvent[]> => {
        await runTests({
            project,
            tests: [`tests/${fixture}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: reportFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return readStream(reportFile);
    };

    const spanLabelled = (events: RecordEvent[], label: string): SpanEvents => {
        const matching = spansOf(events).filter((run) => run.label === label);

        expect(matching, `Spans labelled "${label}"`).to.have.length(1);

        return matching[0];
    };

    const concludedOf = (run: SpanEvents): EventOfKind<'span-ended'> => {
        expect(run.ended, `A span-ended event for the span "${run.label}"`).to.not.equal(undefined);

        return run.ended!;
    };

    const eventsOf = (run: SpanEvents): RecordEvent[] => [run.started, concludedOf(run)];

    const coordinatesOf = (event: RecordEvent) => ({ feature: event.feature, rule: event.rule, scenario: event.scenario, example: event.example });

    const expectCoordinates = (events: RecordEvent[], address: Address, which: string): void => {
        for (const event of events) {
            expect(coordinatesOf(event), `The ${event.kind} event should carry ${which}'s coordinates`).to.deep.equal({ feature: null, rule: null, scenario: null, example: null, ...address });
        }
    };

    const executionIdAt = (events: RecordEvent[], address: Address): string => ofKind(executionAt(events, address), 'test-started')[0].executionId!;

    describe('Every execution is framed by a test-started and a test-ended event', () => {
        it('Passing scenario', async () => {
            const events = await runFixture('passing', { clock: true });
            const atScenario = eventsAt(events, { feature: 'Passing Status', scenario: 'Passing scenario' });

            expect(ofKind(atScenario, 'test-started').length, 'One test-started event at the scenario\'s coordinates').to.equal(1);
            expect(ofKind(atScenario, 'given-met').length, 'One given-met event').to.equal(1);
            expect(functionEndedEventOf(atScenario).ended, 'The test-function-ended event should record that the test function returned').to.equal('returned');
            expect(soleTestEndedEventOf(atScenario).abandoned, 'The test-ended event should record that the framework did not abandon the test function').to.equal(false);

            const identities = new Set(atScenario.map((event) => event.executionId));
            expect([...identities], 'Every event of the execution should carry the same execution id').to.have.length(1);
            expect([...identities][0], 'The execution id').to.be.a('string').and.not.equal('');
        });
    });

    describe('How the test function ended is stamped on the test-function-ended event', () => {
        it('Failing scenario', async () => {
            const events = await runFixture('failing', { clock: true });
            const execution = executionAt(events, { feature: 'Failing Status', scenario: 'Failing scenario' });
            const { phase, error } = thrownEndingOf(execution);

            expect(phase, 'The throw came after the precondition was met, so the phase should be behaviour').to.equal('behaviour');
            expect(error.name, 'The event should carry the error\'s name').to.equal('Error');
            expect(error.message, 'The event should carry the error\'s message').to.include('test-failure-breadcrumb');
            expect(error.stack, 'The event should carry the error\'s stack trace').to.be.a('string').and.include('test-failure-breadcrumb');
            expect(soleTestEndedEventOf(execution).abandoned, 'The test-ended event should record that the framework did not abandon the test function').to.equal(false);
        });

        it('Test throwing an Error with a cause and own properties', async () => {
            const events = await runFixture('error-with-cause');
            const { phase, error } = thrownEndingOf(executionAt(events, { feature: 'Error With Cause Status', scenario: 'Failing with a wrapped error' }));

            expect(phase, 'The throw came after the precondition was met, so the phase should be behaviour').to.equal('behaviour');
            expect(error.name, 'The event should carry the error\'s name').to.equal('Error');
            expect(error.message, 'The event should carry the error\'s message').to.equal('test-wrapping-error-breadcrumb');
            expect(error.stack, 'The event should carry the error\'s stack trace').to.be.a('string').and.include('test-wrapping-error-breadcrumb');
            expect(error.cause, 'The event should carry the cause\'s name and message').to.deep.include({ name: 'TypeError', message: 'test-cause-breadcrumb' });
            expect(error.cause, 'The event should carry the cause\'s stack trace').to.have.property('stack').that.is.a('string').and.includes('test-cause-breadcrumb');
            expect(error, 'The event should carry the error\'s own enumerable properties').to.deep.include({ code: 'E_TEST', status: 503 });
        });

        it('Setup throwing an Error before the precondition is met', async () => {
            const events = await runFixture('blocked', { clock: true });
            const execution = executionAt(events, { feature: 'Blocked Status', scenario: 'Blocked scenario' });
            const { phase, error } = thrownEndingOf(execution);

            expect(phase, 'The throw came before the precondition was met, so the phase should be given').to.equal('given');
            expect(error.name, 'The event should carry the error\'s name').to.equal('Error');
            expect(error.message, 'The event should carry the error\'s message').to.include('precondition-failure-breadcrumb');
            expect(error.stack, 'The event should carry the error\'s stack trace').to.be.a('string').and.include('precondition-failure-breadcrumb');
            expect(ofKind(execution, 'given-met'), 'No given-met event should be written: the boundary was never reached').to.deep.equal([]);
        });

        it('Setup throwing an Error with a cause and own properties', async () => {
            const events = await runFixture('setup-error-with-cause');
            const { phase, error } = thrownEndingOf(executionAt(events, { feature: 'Setup Error With Cause Status', scenario: 'Failing setup with a wrapped error' }));

            expect(phase, 'The throw came before the precondition was met, so the phase should be given').to.equal('given');
            expect(error.name, 'The event should carry the error\'s name').to.equal('Error');
            expect(error.message, 'The event should carry the error\'s message').to.equal('setup-wrapping-error-breadcrumb');
            expect(error.stack, 'The event should carry the error\'s stack trace').to.be.a('string').and.include('setup-wrapping-error-breadcrumb');
            expect(error.cause, 'The event should carry the cause\'s name and message').to.deep.include({ name: 'TypeError', message: 'setup-cause-breadcrumb' });
            expect(error.cause, 'The event should carry the cause\'s stack trace').to.have.property('stack').that.is.a('string').and.includes('setup-cause-breadcrumb');
            expect(error, 'The event should carry the error\'s own enumerable properties').to.deep.include({ code: 'E_SETUP', status: 503 });
        });

        it('Soft assertion failing before the precondition is met', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing before the precondition is met');

            const events = await runFixture(`${runner}/soft-before-met`, { project: runnerDependentProject });
            const execution = executionAt(events, { feature: 'Soft Before Met Status', scenario: 'Soft failing before met scenario' });
            const { phase, error } = thrownEndingOf(execution);

            expect(phase, 'The soft assertion failed before the precondition was met, so the phase should be given').to.equal('given');
            expect(error.name, 'The event should carry the failure\'s name').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).name);
            expect(error.message, 'The event should carry the failure\'s message').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).message);
            expect(error.stack, 'The event should carry the failure\'s stack trace').to.be.a('string').and.include('setup-soft-failure-breadcrumb');
            expect(ofKind(execution, 'given-met'), 'No given-met event should be written: the failure was thrown at the boundary').to.deep.equal([]);
        });

        it('Soft assertion failing before the precondition is declared unmet', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing before the precondition is declared unmet');

            const events = await runFixture(`${runner}/soft-before-unmet`, { project: runnerDependentProject });
            const execution = executionAt(events, { feature: 'Soft Before Unmet Status', scenario: 'Soft failing before unmet scenario' });
            const { phase, error } = thrownEndingOf(execution);

            expect(phase, 'The soft assertion failed before the precondition was resolved, so the phase should be given').to.equal('given');
            expect(error.name, 'The event should carry the failure\'s name').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).name);
            expect(error.message, 'The event should carry the failure\'s message').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).message);
            expect(error.stack, 'The event should carry the failure\'s stack trace').to.be.a('string').and.include('setup-soft-failure-breadcrumb');
            expect(ofKind(execution, 'given-unmet'), 'No given-unmet event should be written: the failure was thrown at the declaration').to.deep.equal([]);
        });

        it('Precondition declared unmet', async () => {
            const events = await runFixture('skipped', { clock: true });
            const execution = executionAt(events, { feature: 'Skipped Status', scenario: 'Skipped scenario' });

            expect(ofKind(execution, 'given-unmet').map((event) => event.reason), 'A given-unmet event should carry the stated reason').to.deep.equal(['declared-unmet-reason-breadcrumb']);

            const concluded = functionEndedEventOf(execution);
            expect(concluded.ended, 'The test-function-ended event should record that the precondition was declared unmet: a declaration is not an error').to.equal('given-unmet');
            expect(concluded, 'A test function ended on an unmet precondition should carry no error').to.not.have.property('error');
            expect(ofKind(execution, 'given-met'), 'No given-met event should be written: the declaration ended the test function before the marker').to.deep.equal([]);
        });

        it('Framework skip with a reason before the precondition is met', async function () {
            skipWhereItDoesNotApply(this, 'Framework skip with a reason before the precondition is met');

            const events = await runFixture(`${runner}/skip-with-reason-before-met`, { project: runnerDependentProject });
            const execution = executionAt(events, { feature: 'Skip With Reason Before Met Status', scenario: 'Skipping with a reason before met scenario' });

            expect(ofKind(execution, 'given-unmet').map((event) => event.reason), 'A given-unmet event should carry the reason the skip was given').to.deep.equal(['framework-skip-reason-breadcrumb']);

            const concluded = functionEndedEventOf(execution);
            expect(concluded.ended, 'The test-function-ended event should record that the precondition was declared unmet').to.equal('given-unmet');
            expect(concluded, 'A test function ended on an unmet precondition should carry no error').to.not.have.property('error');
            expect(ofKind(execution, 'given-met'), 'No given-met event should be written: the skip ended the test function before the marker').to.deep.equal([]);
        });

        it('Framework skip without a reason before the precondition is met', async () => {
            const events = await runFixture('skip-without-reason-before-met');
            const execution = executionAt(events, { feature: 'Skip Without Reason Before Met Status', scenario: 'Skipping without a reason before met scenario' });

            expect(ofKind(execution, 'given-unmet').map((event) => event.reason), 'A given-unmet event should carry the reason for a skip given none').to.deep.equal(['native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests']);

            const concluded = functionEndedEventOf(execution);
            expect(concluded.ended, 'The test-function-ended event should record that the precondition was declared unmet: the framework\'s skip before the marker is a declaration').to.equal('given-unmet');
            expect(concluded, 'A test function ended on an unmet precondition should carry no error').to.not.have.property('error');
            expect(ofKind(execution, 'given-met'), 'No given-met event should be written: the framework\'s skip stopped the test function before the marker').to.deep.equal([]);
        });

        it('Framework skip after the precondition is met', async () => {
            const events = await runFixture('skip-after-met');
            const execution = executionAt(events, { feature: 'Skip After Met Status', scenario: 'Skipping after met scenario' });

            expect(ofKind(execution, 'given-met').length, 'A given-met event should be written: the framework\'s skip came after the marker').to.equal(1);

            const { phase, error } = thrownEndingOf(execution);
            expect(phase, 'The framework\'s skip came after the precondition was met, so the phase should be behaviour').to.equal('behaviour');
            expect(error.message, 'The test-function-ended event should carry the refusal of a skip after the marker').to.equal('A native skip may not be called after given.met()');
            expect(ofKind(execution, 'given-unmet'), 'No given-unmet event should be written: a skip after the marker declares nothing').to.deep.equal([]);
        });
    });

    describe('The test-ended event records whether the framework abandoned the test function', () => {
        it('Scenario exceeding its timeout', async () => {
            // Only the test-ended event: whether the abandoned test function ends late is not this scenario's claim.
            await runTests({
                project: scenarioTimeoutProject,
                tests: ['tests/scenario-timeout.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });
            const events = readStream(reportFile);
            const execution = executionAt(events, { feature: 'Scenario Timeout Status', scenario: 'Timing out scenario' });

            expect(soleTestEndedEventOf(execution).abandoned, 'The test-ended event should record that the framework abandoned the test function').to.equal(true);
        });

        describe('Scenario exceeding its timeout while an after hook outlasts its test function', () => {
            type Row = { name: string; fixture: string; address: Address };

            const rows: Row[] = [
                { name: 'in the feature', fixture: 'feature-scenario', address: { feature: 'Outlasting Hook In The Feature', scenario: 'Timing out scenario' } },
                { name: 'in a rule', fixture: 'rule-scenario', address: { feature: 'Outlasting Hook In A Rule', rule: 'Timing out rule', scenario: 'Timing out scenario' } },
                { name: 'as an example of a parameterised scenario', fixture: 'feature-example', address: { feature: 'Outlasting Hook As An Example', scenario: 'Timing out parameterised scenario', example: 'Timing out example' } },
                { name: 'as an example of a parameterised scenario in a rule', fixture: 'rule-example', address: { feature: 'Outlasting Hook As An Example In A Rule', rule: 'Timing out rule', scenario: 'Timing out parameterised scenario', example: 'Timing out example' } },
            ];

            rows.forEach(({ name, fixture, address }) => {
                it(name, async () => {
                    await runTests({
                        project: 'core/tests/acceptance/fixtures/execution-record/after-hook-outlasts-test-function',
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile },
                    });
                    const execution = executionAt(readStream(reportFile), address);

                    expect(ofKind(execution, 'test-function-ended'), 'A test-function-ended event: the test function ended while the after hook ran').to.have.lengthOf(1);

                    const testEnded = soleTestEndedEventOf(execution);

                    expect(testEnded.abandoned, 'The test-ended event should record that the framework abandoned the test function').to.equal(true);
                });
            });
        });
    });

    describe('A span is framed by a span-started and a span-ended event', () => {
        it('Span in a test', async () => {
            const scenario = { feature: 'Spans Test Span', scenario: 'A scenario' };
            const events = await runSpanFixture('test-span');
            const run = spanLabelled(events, 'Check out');
            const concluded = concludedOf(run);

            expect(concluded.ended, 'The span-ended event should record that the work returned').to.equal('returned');
            expect(concluded, 'The span-ended event should carry no error').to.not.have.property('error');
            expect(run.started.spanId, 'Both events should carry the same span id').to.be.a('string').and.equal(concluded.spanId);
            expectCoordinates(eventsOf(run), scenario, 'the scenario');
            expect(eventsOf(run).map((event) => event.executionId), 'Both events should carry the scenario\'s execution id').to.deep.equal([executionIdAt(events, scenario), executionIdAt(events, scenario)]);
            expect(run.started.parentId, 'The span-started event should name no parent span').to.equal(null);
        });

        it('Span in every test', async () => {
            const runs = spansOf(await runSpanFixture('hook-each-setup')).filter((run) => run.label === 'Reset the basket store');

            expect(runs, 'One span per scenario').to.have.length(2);
            expect(new Set(runs.map((run) => run.started.spanId)).size, 'Each span should carry a distinct span id').to.equal(2);
        });

        it('Spans sharing a label', async () => {
            const runs = spansOf(await runSpanFixture('shared-label')).filter((run) => run.label === 'Add an item');

            expect(runs, 'Two spans carrying the label').to.have.length(2);
            expect(new Set(runs.map((run) => run.started.spanId)).size, 'The two spans should carry distinct span ids').to.equal(2);
        });
    });

    describe('How a span\'s work ended is stamped on its span-ended event', () => {
        describe('Work throwing an Error', () => {
            type Row = { name: string; fixture: string; message: string };

            const rows: Row[] = [
                { name: 'synchronous work', fixture: 'span-throws-sync', message: 'span-throws-sync-breadcrumb' },
                { name: 'asynchronous work', fixture: 'span-throws-async', message: 'span-throws-async-breadcrumb' },
            ];

            rows.forEach(({ name, fixture, message }) => {
                it(name, async () => {
                    const concluded = concludedOf(spanLabelled(await runSpanFixture(fixture), 'Check out'));

                    expect(concluded.ended, 'The span-ended event should record that the work threw').to.equal('threw');

                    const { error } = concluded as EventOfKind<'span-ended'> & { ended: 'threw' };
                    expect(error.name, 'The event should carry the error\'s name').to.equal('Error');
                    expect(error.message, 'The event should carry the error\'s message').to.equal(message);
                    expect(error.stack, 'The event should carry the error\'s stack trace').to.be.a('string').and.include(message);
                });
            });
        });

        it('Precondition declared unmet inside a span', async () => {
            const concluded = concludedOf(spanLabelled(await runSpanFixture('unmet-in-span'), 'Check the stock'));

            expect(concluded.ended, 'The span-ended event should record that the precondition was declared unmet').to.equal('given-unmet');
            expect(concluded, 'The span-ended event should carry no error').to.not.have.property('error');
        });

        it('Framework skip inside a span before the precondition is met', async () => {
            const events = await runSpanFixture('skip-in-span-before-met');
            const concluded = concludedOf(spanLabelled(events, 'Skip'));

            expect(concluded.ended, 'The span-ended event should record that the precondition was declared unmet').to.equal('given-unmet');
            expect(concluded, 'The span-ended event should carry no error').to.not.have.property('error');

            const execution = executionAt(events, { feature: 'Spans Skip In Span Before Met', scenario: 'A scenario' });
            expect(ofKind(execution, 'given-unmet').length, 'One given-unmet event should be written: the skip is declared once, however many spans it leaves').to.equal(1);
            expect(functionEndedEventOf(execution).ended, 'The test-function-ended event should record that the precondition was declared unmet, as the span did').to.equal('given-unmet');
        });

        it('Framework skip inside a span after the precondition is met', async () => {
            const events = await runSpanFixture('skip-in-span-after-met');
            const concluded = concludedOf(spanLabelled(events, 'Skip'));

            expect(concluded.ended, 'The span-ended event should record that the work threw').to.equal('threw');

            const { error } = concluded as EventOfKind<'span-ended'> & { ended: 'threw' };
            expect(error.message, 'The span-ended event should carry the refusal of a skip after the marker').to.equal('A native skip may not be called after given.met()');

            const execution = executionAt(events, { feature: 'Spans Skip In Span After Met', scenario: 'A scenario' });
            expect(thrownEndingOf(execution).error.message, 'The test-function-ended event should carry the refusal the span carried').to.equal('A native skip may not be called after given.met()');
        });

        it('Work that concludes after its test is abandoned', async () => {
            const events = await runSpanFixture('span-concludes-after-abandon', { project: spansTimeoutProject });
            const concluded = concludedOf(spanLabelled(events, 'Wait for the payment'));
            const [testEnded] = ofKind(executionAt(events, { feature: 'Spans Concludes After Abandon', scenario: 'A scenario' }), 'test-ended');

            expect(testEnded?.abandoned, 'The test-ended event should record that the framework abandoned the test function').to.equal(true);
            expect(concluded.ended, 'The span-ended event should record that the work returned').to.equal('returned');
            expect(events.indexOf(concluded), 'The span-ended event\'s position in the record, against the test-ended event\'s').to.be.above(events.indexOf(testEnded));
        });

        it('Work that never concludes', async () => {
            const run = spanLabelled(await runSpanFixture('span-never-concludes', { project: spansTimeoutProject }), 'Wait for the payment');

            expect(run.started.kind, 'The execution record should hold the span-started event').to.equal('span-started');
            expect(run.ended, 'No span-ended event for the span').to.equal(undefined);
        });
    });

    describe('Events never state a status', () => {
        describe('Scenario however its test ends', () => {
            type Row = { name: string; project: string; fixture: string; clock: boolean };

            const rows: Row[] = [
                { name: 'passes', project: defaultProject, fixture: 'tests/passing.spec.ts', clock: true },
                { name: 'fails', project: defaultProject, fixture: 'tests/failing.spec.ts', clock: true },
                { name: 'fails softly', project: 'core/tests/acceptance/fixtures/every-check-counts/default', fixture: `tests/${runner}/soft-after-met.spec.ts`, clock: false },
                { name: 'is blocked', project: defaultProject, fixture: 'tests/blocked.spec.ts', clock: true },
                { name: 'is skipped', project: defaultProject, fixture: 'tests/skipped.spec.ts', clock: true },
                { name: 'exceeds its timeout', project: scenarioTimeoutProject, fixture: 'tests/scenario-timeout.spec.ts', clock: false },
            ];

            rows.forEach(({ name, project, fixture, clock }) => {
                it(name, async function () {
                    skipWhereItDoesNotApply(this, `Scenario however its test ends: ${name}`);

                    await runTests({
                        project,
                        tests: [fixture],
                        env: { EXECUTION_RECORD_FILE: reportFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
                    });

                    const events = readStream(reportFile);

                    expect(ofKind(events, 'test-started').length, 'The scenario should have executed, so its facts are on the record to scan').to.equal(1);
                    expect(events.filter((event) => 'status' in event), 'No event of the run should carry a status: the status is derived at read time, never stated by a writer').to.deep.equal([]);
                });
            });
        });
    });

    describe('Events written before a process dies stay on the record', () => {
        it('Process dying during a scenario', async () => {
            await rejectionOf(runTests({
                project: 'core/tests/acceptance/fixtures/acceptance-report/default',
                tests: ['tests/process-death.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            }));

            const execution = executionAt(readStream(reportFile), { feature: 'Acceptance Report Process Death', rule: 'A rule the process dies in', scenario: 'Dying scenario' });

            expect(ofKind(execution, 'test-started'), 'The execution\'s test-started event').to.have.length(1);
            expect(ofKind(execution, 'given-met'), 'The execution\'s given-met event').to.have.length(1);
            expect(messagesOf(execution), 'The execution\'s log events should hold the entry logged before the process died').to.include('process-death-breadcrumb');
            expect([...ofKind(execution, 'test-function-ended'), ...ofKind(execution, 'test-ended')], 'No test-function-ended or test-ended event: the process died first').to.deep.equal([]);
        });
    });
});
