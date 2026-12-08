import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../../src/index.ts';
import { executionAt, ofKind, readStream, runEventIn, snapshotFeatureNamed, spansOf } from '../../support/stream.ts';
import { rejectionOf, RUN_START } from '../../support/common.ts';
import { examplesOf, featureNamed, leavesOf, linesOf, parameterisedNamed, ruleNamed, scenarioNamed, soleExecution, writeLines } from '../../support/report.ts';
import type { ExamplesSection, ExamplesSectionEntry, ExecutionEntry, RecordEvent, SpanEntry } from '../../../../src/index.ts';
import type { SpanEvents } from '../../support/stream.ts';

describe('Acceptance Report - Requirements View', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/acceptance-report/default';

    const recordProject = 'core/tests/acceptance/fixtures/execution-record/default';
    const requirementsSetProject = 'core/tests/acceptance/fixtures/requirements-set/default';
    const spansTimeoutProject = 'core/tests/acceptance/fixtures/spans/timeout';

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const runFixtures = async (tests: string[], { project = defaultProject, env = {} }: { project?: string; env?: Record<string, string> } = {}): Promise<RecordEvent[]> => {
        await runTests({
            project,
            tests,
            env: { EXECUTION_RECORD_FILE: recordFile, ...env },
        });

        return readStream(recordFile);
    };

    const runFixture = (fixture: string, { project = defaultProject, env = {}, clock = false }: { project?: string; env?: Record<string, string>; clock?: boolean } = {}): Promise<RecordEvent[]> =>
        runFixtures([fixture], { project, env: { ...env, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) } });

    const recordEditedTo = (lines: string[]): string => writeLines(path.join(outputDir, 'edited.jsonl'), lines);

    const runSpanFixture = async (fixture: string, { project = 'core/tests/acceptance/fixtures/spans/default', clock = false } = {}): Promise<RecordEvent[]> => {
        await runTests({
            project,
            tests: [`tests/${fixture}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: recordFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return readStream(recordFile);
    };

    const spanLabelled = (events: RecordEvent[], label: string): SpanEvents => {
        const matching = spansOf(events).filter((run) => run.label === label);

        expect(matching, `Spans labelled "${label}"`).to.have.length(1);

        return matching[0];
    };

    const soleSpanOf = (holder: { spans: SpanEntry[] }, which: string): SpanEntry => {
        expect(holder.spans, `The span entries ${which} holds`).to.have.length(1);

        return holder.spans[0];
    };

    const soleExecutionOf = (feature: string, scenario: string): ExecutionEntry =>
        soleExecution(scenarioNamed(featureNamed(acceptanceReport(recordFile), feature), scenario));

    describe('Acceptance report of a run', () => {
        type Row = { name: string; pathForm: (file: string) => string };

        const rows: Row[] = [
            { name: 'a relative path', pathForm: (file) => path.relative(process.cwd(), file) },
            { name: 'an absolute path', pathForm: (file) => file },
        ];

        rows.forEach(({ name, pathForm }) => {
            it(name, async () => {
                await runFixture('tests/passing.spec.ts', { project: recordProject, clock: true });

                const report = acceptanceReport(pathForm(recordFile));

                expect(report.features.map((feature) => feature.name), 'The report should hold the run\'s features, the bound one among them').to.include('Passing Status');
            });
        });
    });

    describe('The report follows the snapshot\'s structure', () => {
        it('Run level', async () => {
            const run = runEventIn(await runFixture('tests/passing.spec.ts', { project: recordProject, clock: true }));
            const report = acceptanceReport(recordFile);

            expect(report.runId, 'The report should carry the run id the run event recorded').to.equal(run.runId);
            expect(report.version, 'The report should carry the record format version the run event recorded').to.equal(run.version);
            expect(report.start, 'The report\'s start should be the run event\'s instant').to.equal(run.timestamp);
            expect(report.specification, 'The report should carry the specification declarations the run event recorded').to.deep.equal({ requirements: 'requirements/**/*.feature', tests: 'tests/**/*.spec.ts' });
            expect(report.tagExpression, 'The report should carry the tag expression the run event recorded').to.equal(run.tagExpression);
            expect(report.metadata, 'The report should carry the metadata the run event recorded').to.deep.equal(run.metadata);
            expect(report.status, 'The report should carry exactly one status').to.be.a('string');
            expect(report.features.map((feature) => feature.name), 'The report should hold one feature entry per snapshot feature').to.deep.equal(run.snapshot.map((feature) => feature.name));
        });

        it('Feature entry', async () => {
            const events = await runFixture('tests/described.spec.ts', { project: recordProject });
            const snapshot = snapshotFeatureNamed(runEventIn(events), 'Reporting Described');
            const entry = featureNamed(acceptanceReport(recordFile), 'Reporting Described');
            const { keyword, name, tags, description, background } = snapshot;

            expect(entry, 'The feature entry should carry the feature\'s Gherkin content as the snapshot does').to.deep.include({ keyword, name, tags, description, background });
            expect([entry.keyword, entry.background?.keyword], 'The feature entry\'s Gherkin content should hold the feature\'s and its Background\'s keywords').to.deep.equal(['Feature', 'Background']);
            expect(entry.mirroredPath, 'The feature entry should carry the feature\'s mirrored path as the snapshot does').to.equal('described');
            expect(entry.hasTestFile, 'The feature entry should record that its test file exists, as the snapshot does').to.equal(true);
            expect(entry.status, 'The feature entry should carry exactly one status').to.be.a('string');
            expect(entry.failure, 'A feature that validated should carry no failure').to.equal(null);
        });

        it('Feature file with no test file', async () => {
            const events = await runFixture('tests/bound.spec.ts', { project: requirementsSetProject });
            const snapshot = snapshotFeatureNamed(runEventIn(events), 'Requirements Set No Test File');
            const entry = featureNamed(acceptanceReport(recordFile), 'Requirements Set No Test File');

            expect(entry.mirroredPath, 'The feature entry should carry the feature\'s mirrored path as the snapshot does').to.equal('no-test-file');
            expect(entry.description, 'The feature entry should carry the feature\'s description as the snapshot does').to.equal(snapshot.description);
            expect(entry.hasTestFile, 'The feature entry should record that it has no test file, as the snapshot does').to.equal(false);
            expect(entry.scenarios.map((scenario) => scenario.name), 'The feature entry should hold a scenario entry for every snapshot scenario').to.deep.equal(snapshot.scenarios.map((scenario) => scenario.name));
        });

        it('Rule entry', async () => {
            const events = await runFixture('tests/described.spec.ts', { project: recordProject });
            const snapshot = snapshotFeatureNamed(runEventIn(events), 'Reporting Described').rules[0];
            const entry = ruleNamed(featureNamed(acceptanceReport(recordFile), 'Reporting Described'), 'A described rule');
            const { keyword, name, tags, description, background } = snapshot;

            expect(entry, 'The rule entry should carry the rule\'s Gherkin content as the snapshot does').to.deep.include({ keyword, name, tags, description, background });
            expect([entry.keyword, entry.background?.keyword], 'The rule entry\'s Gherkin content should hold the rule\'s and its Background\'s keywords').to.deep.equal(['Rule', 'Background']);
            expect(entry.status, 'The rule entry should carry exactly one status').to.be.a('string');
            expect(entry.scenarios.map((scenario) => scenario.name), 'The rule entry should hold a scenario entry for each of the rule\'s scenarios').to.deep.equal(snapshot.scenarios.map((scenario) => scenario.name));
        });

        it('Plain scenario entry', async () => {
            const events = await runFixture('tests/step-arguments.spec.ts', { project: recordProject });
            const snapshot = snapshotFeatureNamed(runEventIn(events), 'Reporting Step Arguments').scenarios[0];
            const entry = scenarioNamed(featureNamed(acceptanceReport(recordFile), 'Reporting Step Arguments'), snapshot.name);
            const [started] = ofKind(executionAt(events, { feature: 'Reporting Step Arguments', scenario: snapshot.name }), 'test-started');
            const { keyword, name, tags, description, steps } = snapshot;

            expect(entry, 'The scenario entry should carry the scenario\'s Gherkin content as the snapshot does').to.deep.include({ keyword, name, tags, description, steps });
            expect(entry.keyword, 'The scenario entry\'s Gherkin content should hold the scenario\'s keyword').to.equal('Scenario');
            expect(entry.steps[0].dataTable, 'The scenario entry\'s Gherkin content should hold its step\'s data table').to.deep.equal([
                ['email', 'role'],
                ['ada@example.com', 'admin'],
                ['bob@example.com', 'viewer'],
            ]);
            expect(entry.steps[2].docString, 'The scenario entry\'s Gherkin content should hold its step\'s doc string').to.deep.equal({ mediaType: 'text/plain', content: 'Welcome back\n  to your account' });
            expect(entry.status, 'The scenario entry should carry exactly one status').to.be.a('string');

            const execution = soleExecution(entry);
            expect(execution.executionId, 'The execution entry should carry the execution id').to.equal(started.executionId);
            expect(execution.status, 'The execution entry should carry its status').to.be.a('string');
            expect(execution.start, 'The execution entry should carry its start').to.be.a('number');
            expect(execution.end, 'The execution entry should carry its end').to.be.a('number');
            expect(execution.logs, 'The execution entry should carry its log entries').to.be.an('array');
            expect(execution.spans, 'The execution entry should carry its span entries').to.be.an('array');

            for (const field of ['start', 'end', 'logs', 'spans', 'error']) {
                expect(entry, `A plain scenario entry should carry no ${field} of its own`).to.not.have.property(field);
            }
        });

        it('Parameterised scenario entry', async () => {
            const events = await runFixture('tests/examples-sections.spec.ts', { project: recordProject });
            const snapshot = snapshotFeatureNamed(runEventIn(events), 'Reporting Examples Sections').scenarios[0];
            const entry = parameterisedNamed(featureNamed(acceptanceReport(recordFile), 'Reporting Examples Sections'), 'Reset link is refused');
            const { keyword, name, tags, description, steps, examples = [] } = snapshot;
            const sectionContentOf = (section: ExamplesSection | ExamplesSectionEntry): Omit<ExamplesSection, 'rows'> =>
                ({ keyword: section.keyword, name: section.name, tags: section.tags, description: section.description, header: section.header });

            expect(entry, 'The scenario entry should carry the scenario\'s Gherkin content once').to.deep.include({ keyword, name, tags, description, steps });
            expect(entry.examples.map((section) => section.name), 'The scenario entry should hold one Examples section entry per Examples section').to.deep.equal(['Links past their time', '']);
            expect(entry.examples.map(sectionContentOf), 'Each Examples section entry should carry the section\'s Gherkin content as the snapshot does').to.deep.equal(examples.map(sectionContentOf));
            expect(entry.examples.map((section) => section.examples.map((example) => ({ name: example.name, cells: example.cells }))), 'Each Examples section entry should hold one example entry per row, carrying the row\'s name and cells')
                .to.deep.equal(examples.map((section) => section.rows));

            for (const example of examplesOf(entry)) {
                expect(example.status, `The example entry "${example.name}" should carry exactly one status`).to.be.a('string');
                expect(example.executions, `The example entry "${example.name}" should carry its executions`).to.have.length(1);
            }

            expect(entry.status, 'The scenario entry should carry exactly one status').to.be.a('string');

            for (const section of entry.examples) {
                expect(section, `The Examples section entry "${section.name}" should carry no status`).to.not.have.property('status');
            }

            expect(entry, 'A parameterised scenario entry should carry no start of its own').to.not.have.property('start');
            expect(entry, 'A parameterised scenario entry should carry no end of its own').to.not.have.property('end');
            expect(entry, 'A parameterised scenario entry should carry no logs of its own').to.not.have.property('logs');
        });
    });

    describe('Entries follow the specification\'s order', () => {
        it('Tests declared out of order', async () => {
            await runFixture('tests/out-of-order.spec.ts', { project: recordProject });
            const feature = featureNamed(acceptanceReport(recordFile), 'Reporting Out Of Order');

            expect(feature.scenarios.map((scenario) => scenario.name), 'Scenario entries should appear in the feature file\'s order, the unimplemented one included').to.deep.equal([
                'First scenario',
                'Unimplemented scenario',
                'Second scenario',
                'A parameterised scenario',
            ]);
            expect(feature.rules.map((rule) => rule.name), 'Rule entries should appear in the feature file\'s order').to.deep.equal(['First rule', 'Second rule']);
            expect(feature.rules[0].scenarios.map((scenario) => scenario.name), 'A rule\'s scenario entries should appear in the feature file\'s order').to.deep.equal(['First rule scenario', 'Second rule scenario']);
            const scenario = parameterisedNamed(feature, 'A parameterised scenario');

            expect(scenario.examples.map((section) => section.name), 'Examples section entries should appear in the feature file\'s order').to.deep.equal(['First section', 'Second section']);
            expect(scenario.examples.map((section) => section.examples.map((example) => example.name)), 'Example entries should appear in their Examples table\'s row order, whatever order the test declared them in').to.deep.equal([
                ['first example', 'second example'],
                ['third example', 'fourth example'],
            ]);
        });

        it('Features across several files', async () => {
            const events = await runFixtures([
                'tests/multi-file-second.spec.ts',
                'tests/multi-file-first.spec.ts',
            ], { project: recordProject });

            expect(acceptanceReport(recordFile).features.map((feature) => feature.name), 'Feature entries should appear in the snapshot\'s order, whatever order the files ran in').to.deep.equal(runEventIn(events).snapshot.map((feature) => feature.name));
        });
    });

    describe('A fact restated on the record counts once', () => {
        it('Binding event restated', async () => {
            await runFixture('tests/test-log.spec.ts', { project: recordProject });
            const lines = linesOf(recordFile);
            const registration = lines.find((line) => (JSON.parse(line) as RecordEvent).kind === 'binding');

            expect(registration, 'A binding event on the record').to.not.equal(undefined);

            const restated = recordEditedTo([...lines, registration as string]);

            expect(acceptanceReport(restated), 'The report should be the same as for the record holding the binding event once').to.deep.equal(acceptanceReport(recordFile));
        });

        it('Test-ended event restated', async () => {
            await runFixture('tests/test-log.spec.ts', { project: recordProject });
            const lines = linesOf(recordFile);
            const testEnded = lines.find((line) => (JSON.parse(line) as RecordEvent).kind === 'test-ended');

            expect(testEnded, 'A test-ended event on the record').to.not.equal(undefined);

            const restated = recordEditedTo([...lines, testEnded as string]);

            expect(acceptanceReport(restated), 'The report should be the same as for the record holding the test-ended event once').to.deep.equal(acceptanceReport(recordFile));
        });
    });

    describe('Unknown event kinds are ignored', () => {
        it('Event of an unknown kind', async () => {
            // An execution id of its own: only ignoring the event whole keeps it from opening an execution.
            const events = await runFixture('tests/test-log.spec.ts', { project: recordProject });
            const [started] = ofKind(events, 'test-started');
            const unknown = JSON.stringify({ ...started, kind: 'test-queued', worker: 1, executionId: 'an-execution-no-known-event-names' });
            const extended = recordEditedTo([...linesOf(recordFile), unknown]);

            expect(acceptanceReport(extended), 'The report should be the same as for the record without the unknown event').to.deep.equal(acceptanceReport(recordFile));
        });
    });

    describe('An execution\'s interval covers its test', () => {
        it('Scenario the framework ended', async () => {
            const events = await runFixture('tests/passing.spec.ts', { project: recordProject, clock: true });
            const executionEvents = executionAt(events, { feature: 'Passing Status', scenario: 'Passing scenario' });
            const execution = soleExecution(scenarioNamed(featureNamed(acceptanceReport(recordFile), 'Passing Status'), 'Passing scenario'));

            expect(execution.start, 'The execution entry\'s start should be the instant of its started event').to.equal(ofKind(executionEvents, 'test-started')[0].timestamp);
            expect(execution.end, 'The execution entry\'s end should be the instant of its test-ended event').to.equal(ofKind(executionEvents, 'test-ended')[0].timestamp);
        });

        it('Scenario the framework abandoned', async () => {
            const events = await runFixture('tests/scenario-timeout.spec.ts', { project: 'core/tests/acceptance/fixtures/execution-record/scenario-timeout' });
            const executionEvents = executionAt(events, { feature: 'Scenario Timeout Status', scenario: 'Timing out scenario' });
            const execution = soleExecution(scenarioNamed(featureNamed(acceptanceReport(recordFile), 'Scenario Timeout Status'), 'Timing out scenario'));

            expect(execution.end, 'The execution entry\'s end should be the instant of its test-ended event, whatever the abandoned test function did afterwards').to.equal(ofKind(executionEvents, 'test-ended')[0].timestamp);
        });
    });

    describe('Execution entries mark the instant their precondition was met', () => {
        it('Precondition met', async () => {
            const events = await runFixture('tests/passing.spec.ts', { project: recordProject, clock: true });
            const [givenMet] = ofKind(executionAt(events, { feature: 'Passing Status', scenario: 'Passing scenario' }), 'given-met');
            const execution = soleExecution(scenarioNamed(featureNamed(acceptanceReport(recordFile), 'Passing Status'), 'Passing scenario'));

            expect(execution.givenMet, 'The execution entry\'s precondition-met instant should be the instant of its given-met event').to.equal(givenMet.timestamp);
        });

        describe('Precondition never met', () => {
            type Row = { name: string; fixture: string; feature: string; scenario: string };

            const rows: Row[] = [
                { name: 'an acceptance test whose setup throws', fixture: 'tests/blocked.spec.ts', feature: 'Blocked Status', scenario: 'Blocked scenario' },
                { name: 'an acceptance test that declares its precondition unmet', fixture: 'tests/skipped.spec.ts', feature: 'Skipped Status', scenario: 'Skipped scenario' },
            ];

            rows.forEach(({ name, fixture, feature, scenario }) => {
                it(name, async () => {
                    await runFixture(fixture, { project: recordProject, clock: true });
                    const execution = soleExecution(scenarioNamed(featureNamed(acceptanceReport(recordFile), feature), scenario));

                    expect(execution.givenMet, 'The execution entry should carry no precondition-met instant').to.equal(null);
                });
            });
        });
    });

    describe('A scope\'s interval covers the executions and spans it contains', () => {
        const envelopeOf = (executions: ExecutionEntry[]): { start: number; end: number } => ({
            start: Math.min(...executions.map((execution) => execution.start as number)),
            end: Math.max(...executions.map((execution) => execution.end as number)),
        });

        it('Feature with executed scenarios', async () => {
            await runFixture('tests/scope-intervals.spec.ts', { clock: true });
            const feature = featureNamed(acceptanceReport(recordFile), 'Acceptance Report Scope Intervals');
            const { start, end } = envelopeOf(leavesOf(feature).flatMap((leaf) => leaf.executions));

            expect(feature.start, 'The feature entry\'s start should be the earliest start among its execution entries').to.equal(start);
            expect(feature.end, 'The feature entry\'s end should be the latest end among its execution entries').to.equal(end);
        });

        it('Rule with executed scenarios', async () => {
            await runFixture('tests/scope-intervals.spec.ts', { clock: true });
            const feature = featureNamed(acceptanceReport(recordFile), 'Acceptance Report Scope Intervals');
            const rule = ruleNamed(feature, 'A timed rule');
            const { start, end } = envelopeOf(['First rule scenario', 'Second rule scenario'].map((name) => soleExecution(scenarioNamed(rule, name))));

            expect(rule.start, 'The rule entry\'s start should be the earliest start among its execution entries').to.equal(start);
            expect(rule.end, 'The rule entry\'s end should be the latest end among its execution entries').to.equal(end);
            expect(feature.start, 'The feature entry\'s interval should open no later than the rule entry\'s').to.be.at.most(rule.start as number);
            expect(feature.end, 'The feature entry\'s interval should close no earlier than the rule entry\'s').to.be.at.least(rule.end as number);
        });

        it('Feature\'s span in a setup hook', async () => {
            const run = spanLabelled(await runSpanFixture('hook-feature-setup', { clock: true }), 'Start the payment stub');
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Feature Setup');

            expect(feature.start, 'The feature entry\'s start should be the instant of the span\'s started event, which precedes every execution in the feature').to.equal(run.started.timestamp);
        });

        it('Feature\'s span in a teardown hook', async () => {
            const run = spanLabelled(await runSpanFixture('hook-feature-teardown', { clock: true }), 'Stop the payment stub');
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Feature Teardown');

            expect(feature.end, 'The feature entry\'s end should be the instant of the span\'s span-ended event, which follows every execution in the feature').to.equal(run.ended?.timestamp);
        });

        it('Rule\'s span in a setup hook', async () => {
            const run = spanLabelled(await runSpanFixture('hook-rule-setup', { clock: true }), 'Register a saved card');
            const rule = ruleNamed(featureNamed(acceptanceReport(recordFile), 'Spans Hook Rule Setup'), 'A rule');

            expect(rule.start, 'The rule entry\'s start should be the instant of the span\'s started event, which precedes every execution in the rule').to.equal(run.started.timestamp);
        });

        it('Feature whose spanned setup hook fails', async () => {
            // The hook runs once in each process that enters the feature, so the interval covers every run.
            const runs = spansOf(await runSpanFixture('hook-setup-throws', { clock: true })).filter((run) => run.label === 'Start the payment stub');
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Setup Throws');

            expect(runs, 'Spans labelled "Start the payment stub"').to.have.length.above(0);
            expect(feature.start, 'The feature entry\'s start should be the instant of the span\'s started event').to.equal(Math.min(...runs.map((run) => run.started.timestamp)));
            expect(feature.end, 'The feature entry\'s end should be the instant of the span\'s span-ended event').to.equal(Math.max(...runs.map((run) => run.ended!.timestamp)));
        });
    });

    describe('Entries left open when the record stops have no end', () => {
        it('Process dying during a scenario', async () => {
            await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/process-death.spec.ts'],
                env: { EXECUTION_RECORD_FILE: recordFile },
            }));

            const events = readStream(recordFile);
            const [started] = ofKind(executionAt(events, { feature: 'Acceptance Report Process Death', rule: 'A rule the process dies in', scenario: 'Dying scenario' }), 'test-started');
            const feature = featureNamed(acceptanceReport(recordFile), 'Acceptance Report Process Death');
            const rule = ruleNamed(feature, 'A rule the process dies in');
            const execution = soleExecution(scenarioNamed(rule, 'Dying scenario'));

            expect(execution.start, 'The execution entry\'s start should be the instant of its started event').to.equal(started.timestamp);
            expect(execution.end, 'The execution entry should have no end: the record stops in it').to.equal(null);
            expect(rule.end, 'The rule entry should have no end: the record stops in its scope').to.equal(null);
            expect(feature.end, 'The feature entry should have no end: the record stops in its scope').to.equal(null);
        });
    });

    describe('Span entries with no span-ended event have no end', () => {
        it('Test\'s span whose work never concludes', async () => {
            const events = await runSpanFixture('span-never-concludes', { project: spansTimeoutProject });
            const run = spanLabelled(events, 'Wait for the payment');
            const [testEnded] = ofKind(executionAt(events, { feature: 'Spans Never Concludes', scenario: 'A scenario' }), 'test-ended');
            const execution = soleExecutionOf('Spans Never Concludes', 'A scenario');
            const span = soleSpanOf(execution, 'the execution entry');

            expect(span.start, 'The span entry\'s start should be the instant of its started event').to.equal(run.started.timestamp);
            expect(span.end, 'The span entry should have no end').to.equal(null);
            expect(testEnded, 'A test-ended event in the execution').to.not.equal(undefined);
            expect(execution.end, 'The execution entry\'s end should be the instant of its test-ended event').to.equal(testEnded.timestamp);
            expect(featureNamed(acceptanceReport(recordFile), 'Spans Never Concludes').end, 'The feature entry should have no end: a span inside one of its executions never finished').to.equal(null);
        });

        it('Feature\'s span whose work never concludes', async () => {
            await runSpanFixture('hook-setup-never-concludes', { project: spansTimeoutProject });
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Setup Never Concludes');

            expect(soleSpanOf(feature, 'the feature entry').end, 'The span entry should have no end').to.equal(null);
            expect(feature.end, 'The feature entry should have no end: the work inside it never finished').to.equal(null);
        });

        it('Rule\'s span whose work never concludes', async () => {
            await runSpanFixture('hook-rule-setup-never-concludes', { project: spansTimeoutProject });
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Rule Setup Never Concludes');
            const rule = ruleNamed(feature, 'A rule');

            expect(soleSpanOf(rule, 'the rule entry').end, 'The span entry should have no end').to.equal(null);
            expect(rule.end, 'The rule entry should have no end: the work inside it never finished').to.equal(null);
            expect(feature.end, 'The feature entry should have no end: the work inside its rule never finished').to.equal(null);
        });
    });

    describe('A scope with no execution or span has no interval', () => {
        it('Feature file with no test file', async () => {
            await runFixture('tests/bound.spec.ts', { project: requirementsSetProject });
            const feature = featureNamed(acceptanceReport(recordFile), 'Requirements Set No Test File');

            expect(feature.start, 'A feature with no test file should have no start: it contains no execution or span').to.equal(null);
            expect(feature.end, 'A feature with no test file should have no end: it contains no execution or span').to.equal(null);
        });

        it('Feature whose setup hook fails', async () => {
            await runFixture('tests/feature-setup-fail.spec.ts', { project: recordProject });
            const feature = featureNamed(acceptanceReport(recordFile), 'Reporting Feature Setup Fail');

            expect(feature.start, 'The feature entry should have no start: the feature\'s setup hook failed before any of its tests started').to.equal(null);
            expect(feature.end, 'The feature entry should have no end: it contains no execution or span').to.equal(null);
        });
    });

    describe('The tag filter shapes the report as it shapes the run', () => {
        it('Scenario excluded by the tag expression', async () => {
            await runFixture('tests/tag-excluded.spec.ts', { project: recordProject, env: { TAG_EXPRESSION: 'not @filtered' } });
            const feature = featureNamed(acceptanceReport(recordFile), 'Reporting Tag Excluded');

            expect(feature.scenarios.map((scenario) => scenario.name), 'The report should hold no entry for the excluded scenarios, implemented or not').to.deep.equal(['Executed scenario']);
        });
    });
});
