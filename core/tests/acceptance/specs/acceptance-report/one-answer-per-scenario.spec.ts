import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../../src/index.ts';
import { rejectionOf, RUN_START, softFailure } from '../../support/common.ts';
import { examplesOf, featureNamed, parameterisedNamed, ruleNamed, scenarioNamed, soleExecution } from '../../support/report.ts';
import type { PlainScenarioEntry } from '../../../../src/index.ts';

describe('Acceptance Report - One Answer per Scenario', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/acceptance-report/default';

    const recordProject = 'core/tests/acceptance/fixtures/execution-record/default';
    const recordRunnerDependentProject = 'core/tests/acceptance/fixtures/execution-record/runner-dependent';

    const runner = `${process.env.VARIANT_RUNNER}`;

    // Mocha's ecosystem offers no soft assertions.
    const doesNotApplyTo: Record<string, string[]> = {
        'Soft assertion failing before the precondition is met': ['mocha'],
        'Soft assertion failing before the precondition is declared unmet': ['mocha'],
        'Framework skip with a reason before the precondition is met': ['mocha', 'wdio'],
    };

    const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): void => {
        if (doesNotApplyTo[scenario]?.includes(runner)) {
            test.skip();
        }
    };

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const scenarioEntryOf = async (fixture: string, feature: string, scenario: string, { project = defaultProject, clock = false } = {}): Promise<PlainScenarioEntry> => {
        await runTests({
            project,
            tests: [fixture],
            env: { EXECUTION_RECORD_FILE: recordFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return scenarioNamed(featureNamed(acceptanceReport(recordFile), feature), scenario);
    };

    const retriedEntryOf = async (project: string, feature: string, scenario: string): Promise<PlainScenarioEntry> => {
        await runTests({
            project,
            tests: [`tests/${path.basename(project)}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: recordFile },
        });

        return scenarioNamed(featureNamed(acceptanceReport(recordFile), feature), scenario);
    };

    describe('Each execution\'s status comes from its own events', () => {
        it('Passing scenario', async () => {
            const entry = await scenarioEntryOf('tests/passing.spec.ts', 'Passing Status', 'Passing scenario', { project: recordProject, clock: true });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status').to.equal('passed');
            expect(entry.status, 'The scenario entry\'s status').to.equal('passed');
            expect(execution, 'A passing execution should carry no error').to.not.have.property('error');
            expect(execution, 'A passing execution should carry no reason').to.not.have.property('reason');
        });

        it('Failing scenario', async () => {
            const entry = await scenarioEntryOf('tests/failing.spec.ts', 'Failing Status', 'Failing scenario', { project: recordProject, clock: true });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status').to.equal('failed');
            expect(entry.status, 'The scenario entry\'s status').to.equal('failed');
            expect(execution.error?.name, 'The execution entry should carry the error\'s name').to.equal('Error');
            expect(execution.error?.message, 'The execution entry should carry the error\'s message').to.include('test-failure-breadcrumb');
            expect(execution.error?.stack, 'The execution entry should carry the error\'s stack trace').to.be.a('string').and.include('test-failure-breadcrumb');
            expect(execution, 'A failing execution should carry no reason').to.not.have.property('reason');
        });

        it('Setup throwing before the precondition is met', async () => {
            const entry = await scenarioEntryOf('tests/blocked.spec.ts', 'Blocked Status', 'Blocked scenario', { project: recordProject, clock: true });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status').to.equal('blocked');
            expect(entry.status, 'The scenario entry\'s status').to.equal('blocked');
            expect(execution.error?.name, 'The execution entry should carry the error\'s name').to.equal('Error');
            expect(execution.error?.message, 'The execution entry should carry the error\'s message').to.include('precondition-failure-breadcrumb');
            expect(execution.error?.stack, 'The execution entry should carry the error\'s stack trace').to.be.a('string').and.include('precondition-failure-breadcrumb');
            expect(execution, 'A blocked execution should carry no reason').to.not.have.property('reason');
        });

        it('Soft assertion failing before the precondition is met', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing before the precondition is met');

            const entry = await scenarioEntryOf(`tests/${runner}/soft-before-met.spec.ts`, 'Soft Before Met Status', 'Soft failing before met scenario', { project: recordRunnerDependentProject });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: a failed soft assertion in setup blocks the claim').to.equal('blocked');
            expect(entry.status, 'The scenario entry\'s status').to.equal('blocked');
            expect(execution.error?.name, 'The execution entry should carry the failure\'s name').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).name);
            expect(execution.error?.message, 'The execution entry should carry the failure\'s message').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).message);
            expect(execution.error?.stack, 'The execution entry should carry the failure\'s stack trace').to.be.a('string').and.include('setup-soft-failure-breadcrumb');
            expect(execution, 'A blocked execution should carry no reason').to.not.have.property('reason');
        });

        it('Soft assertion failing before the precondition is declared unmet', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing before the precondition is declared unmet');

            const entry = await scenarioEntryOf(`tests/${runner}/soft-before-unmet.spec.ts`, 'Soft Before Unmet Status', 'Soft failing before unmet scenario', { project: recordRunnerDependentProject });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: a declaration cannot undo a check that already failed in setup').to.equal('blocked');
            expect(entry.status, 'The scenario entry\'s status').to.equal('blocked');
            expect(execution.error?.name, 'The execution entry should carry the failure\'s name').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).name);
            expect(execution.error?.message, 'The execution entry should carry the failure\'s message').to.equal(softFailure('setup-soft-failure-breadcrumb', 2).message);
            expect(execution.error?.stack, 'The execution entry should carry the failure\'s stack trace').to.be.a('string').and.include('setup-soft-failure-breadcrumb');
            expect(execution, 'A blocked execution should carry no reason, the declared one included').to.not.have.property('reason');
        });

        it('Precondition declared unmet', async () => {
            const entry = await scenarioEntryOf('tests/skipped.spec.ts', 'Skipped Status', 'Skipped scenario', { project: recordProject, clock: true });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status').to.equal('skipped');
            expect(entry.status, 'The scenario entry\'s status').to.equal('skipped');
            expect(execution.reason, 'The execution entry should carry the stated reason').to.equal('declared-unmet-reason-breadcrumb');
            expect(execution, 'A declared skip should carry no error').to.not.have.property('error');
        });

        it('Framework skip with a reason before the precondition is met', async function () {
            skipWhereItDoesNotApply(this, 'Framework skip with a reason before the precondition is met');

            const entry = await scenarioEntryOf(`tests/${runner}/skip-with-reason-before-met.spec.ts`, 'Skip With Reason Before Met Status', 'Skipping with a reason before met scenario', { project: recordRunnerDependentProject });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: the framework\'s skip before the marker is a declaration').to.equal('skipped');
            expect(entry.status, 'The scenario entry\'s status').to.equal('skipped');
            expect(execution.reason, 'The execution entry should carry the reason the skip was given').to.equal('framework-skip-reason-breadcrumb');
            expect(execution, 'A declared skip should carry no error').to.not.have.property('error');
        });

        it('Framework skip without a reason before the precondition is met', async () => {
            const entry = await scenarioEntryOf('tests/skip-without-reason-before-met.spec.ts', 'Skip Without Reason Before Met Status', 'Skipping without a reason before met scenario', { project: recordProject });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: the framework\'s skip before the marker is a declaration').to.equal('skipped');
            expect(entry.status, 'The scenario entry\'s status').to.equal('skipped');
            expect(execution.reason, 'The execution entry should carry the reason for a skip given none').to.equal('native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests');
            expect(execution, 'A declared skip should carry no error').to.not.have.property('error');
        });

        it('Framework skip after the precondition is met', async () => {
            const entry = await scenarioEntryOf('tests/skip-after-met.spec.ts', 'Skip After Met Status', 'Skipping after met scenario', { project: recordProject });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status').to.equal('failed');
            expect(entry.status, 'The scenario entry\'s status').to.equal('failed');
            expect(execution.error?.message, 'The execution entry should carry the refusal of a skip after the marker').to.equal('A native skip may not be called after given.met()');
            expect(execution, 'A skip after the marker declares nothing, so it should carry no reason').to.not.have.property('reason');
        });

        it('Scenario exceeding its timeout', async () => {
            const entry = await scenarioEntryOf('tests/scenario-timeout.spec.ts', 'Scenario Timeout Status', 'Timing out scenario', { project: 'core/tests/acceptance/fixtures/execution-record/scenario-timeout' });
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: the framework cut the execution short, so the claim has no answer, whatever the runner called it').to.equal('inconclusive');
            expect(entry.status, 'The scenario entry\'s status').to.equal('inconclusive');
            expect(execution, 'No thrown value passes through Exempla on a timeout, so the execution should carry no error').to.not.have.property('error');
            expect(execution, 'An execution cut short should carry no reason').to.not.have.property('reason');
        });

        it('Process dying during the scenario', async () => {
            await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/process-death.spec.ts'],
                env: { EXECUTION_RECORD_FILE: recordFile },
            }));

            const entry = scenarioNamed(ruleNamed(featureNamed(acceptanceReport(recordFile), 'Acceptance Report Process Death'), 'A rule the process dies in'), 'Dying scenario');
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: the record stops, so the claim has no answer').to.equal('inconclusive');
            expect(entry.status, 'The scenario entry\'s status').to.equal('inconclusive');
            expect(execution.logs.map((log) => log.message), 'The execution entry\'s logs should hold every entry emitted up to the moment of death').to.include('process-death-breadcrumb');
        });

        it('After-each hook that throws', async () => {
            const entry = await scenarioEntryOf('tests/after-each-throws.spec.ts', 'Acceptance Report After Each Throws', 'Passing scenario');
            const execution = soleExecution(entry);

            expect(execution.status, 'The execution entry\'s status: the test function passed, whatever the hook after it did').to.equal('passed');
            expect(entry.status, 'The scenario entry\'s status').to.equal('passed');
            expect(execution, 'The hook\'s failure is the runner\'s to diagnose, so the execution should carry no error').to.not.have.property('error');
        });
    });

    describe('A scenario\'s or example\'s status is the agreement of its executions', () => {
        describe('Every execution ending the same way', () => {
            type Row = { name: string; project: string; feature: string; scenario: string; status: string };

            const rows: Row[] = [
                { name: 'fails', project: 'core/tests/acceptance/fixtures/acceptance-report/fails-twice', feature: 'Fails Twice Status', scenario: 'Failing twice scenario', status: 'failed' },
                { name: 'exceeds its timeout', project: 'core/tests/acceptance/fixtures/acceptance-report/times-out-twice', feature: 'Times Out Twice Status', scenario: 'Timing out twice scenario', status: 'inconclusive' },
            ];

            rows.forEach(({ name, project, feature, scenario, status }) => {
                it(name, async () => {
                    const entry = await retriedEntryOf(project, feature, scenario);

                    expect(entry.executions.map((execution) => execution.status), 'The scenario entry should hold one execution entry per execution, each with the status its own facts derive').to.deep.equal([status, status]);
                    expect(entry.status, 'The scenario entry\'s status should be the status its executions share').to.equal(status);
                });
            });
        });

        describe('Executions disagreeing', () => {
            type Row = { name: string; project: string; feature: string; scenario: string; statuses: string[] };

            const rows: Row[] = [
                { name: 'one execution fails and another passes', project: 'core/tests/acceptance/fixtures/execution-record/retried', feature: 'Retried Status', scenario: 'Retried scenario', statuses: ['failed', 'passed'] },
                { name: 'one execution exceeds its timeout and another passes', project: 'core/tests/acceptance/fixtures/acceptance-report/times-out-then-passes', feature: 'Times Out Then Passes Status', scenario: 'Timing out then passing scenario', statuses: ['inconclusive', 'passed'] },
                { name: 'one execution is blocked and another passes', project: 'core/tests/acceptance/fixtures/acceptance-report/blocked-then-passes', feature: 'Blocked Then Passes Status', scenario: 'Blocked then passing scenario', statuses: ['blocked', 'passed'] },
                { name: 'one execution exceeds its timeout and another fails', project: 'core/tests/acceptance/fixtures/acceptance-report/times-out-then-fails', feature: 'Times Out Then Fails Status', scenario: 'Timing out then failing scenario', statuses: ['inconclusive', 'failed'] },
                { name: 'one execution fails and another is blocked', project: 'core/tests/acceptance/fixtures/acceptance-report/fails-then-blocked', feature: 'Fails Then Blocked Status', scenario: 'Failing then blocked scenario', statuses: ['failed', 'blocked'] },
            ];

            rows.forEach(({ name, project, feature, scenario, statuses }) => {
                it(name, async () => {
                    const entry = await retriedEntryOf(project, feature, scenario);

                    expect(entry.executions.map((execution) => execution.status).sort(), 'The scenario entry should hold one execution entry per execution').to.deep.equal([...statuses].sort());
                    expect(entry.status, 'The scenario entry\'s status: a claim answered differently across executions was not demonstrated').to.equal('unstable');
                });
            });
        });

        describe('Skipped execution beside another', () => {
            type Row = { name: string; project: string; feature: string; scenario: string; other: string };

            const rows: Row[] = [
                { name: 'fails', project: 'core/tests/acceptance/fixtures/acceptance-report/fails-then-skipped', feature: 'Fails Then Skipped Status', scenario: 'Failing then skipped scenario', other: 'failed' },
                { name: 'exceeds its timeout', project: 'core/tests/acceptance/fixtures/acceptance-report/times-out-then-skipped', feature: 'Times Out Then Skipped Status', scenario: 'Timing out then skipped scenario', other: 'inconclusive' },
            ];

            rows.forEach(({ name, project, feature, scenario, other }) => {
                it(name, async () => {
                    const entry = await retriedEntryOf(project, feature, scenario);

                    expect(entry.executions.map((execution) => execution.status).sort(), 'The scenario entry should hold one execution entry per execution').to.deep.equal(['skipped', other].sort());
                    expect(entry.status, 'The scenario entry\'s status should be the other execution\'s: a declared skip demonstrates nothing and contradicts nothing').to.equal(other);
                });
            });
        });

        it('Example executed more than once', async () => {
            const project = 'core/tests/acceptance/fixtures/acceptance-report/example-fails-then-passes';
            await runTests({
                project,
                tests: [`tests/${path.basename(project)}.spec.ts`],
                env: { EXECUTION_RECORD_FILE: recordFile },
            });
            const group = parameterisedNamed(featureNamed(acceptanceReport(recordFile), 'Example Fails Then Passes Status'), 'Failing then passing parameterised scenario');
            const [example] = examplesOf(group);

            expect(example.executions.map((execution) => execution.status).sort(), 'The example entry should hold one execution entry per execution').to.deep.equal(['failed', 'passed']);
            expect(example.status, 'The example entry\'s status: a claim answered differently across executions was not demonstrated').to.equal('unstable');
        });
    });
});
