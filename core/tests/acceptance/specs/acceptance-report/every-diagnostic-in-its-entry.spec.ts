import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../../src/index.ts';
import { ofKind, readStream, spansOf } from '../../support/stream.ts';
import { RUN_START } from '../../support/common.ts';
import { bucketsHolding, exampleNamed, featureNamed, leavesOf, parameterisedNamed, ruleNamed, scenarioNamed, soleExecution } from '../../support/report.ts';
import type { ExecutionEntry, FeatureEntry, RecordEvent, SpanEntry } from '../../../../src/index.ts';
import type { SpanEvents } from '../../support/stream.ts';

describe('Acceptance Report - Every Diagnostic in Its Entry', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/execution-record/default';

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

    const executionsOf = (feature: FeatureEntry): ExecutionEntry[] => leavesOf(feature).flatMap((leaf) => leaf.executions);

    const expectNoExecutionSpans = (feature: FeatureEntry): void => {
        expect(executionsOf(feature).flatMap((execution) => execution.spans), 'No execution entry should hold a span entry').to.deep.equal([]);
    };

    const soleExecutionOf = (feature: string, scenario: string): ExecutionEntry =>
        soleExecution(scenarioNamed(featureNamed(acceptanceReport(recordFile), feature), scenario));

    describe('Every log event lands in exactly one entry', () => {
        it('Entry logged in a test', async () => {
            const events = await runFixture('tests/log-in-test.spec.ts');
            const [event] = ofKind(events, 'log').filter((candidate) => candidate.message === 'log-in-test-breadcrumb');
            const report = acceptanceReport(recordFile);
            const execution = soleExecution(scenarioNamed(featureNamed(report, 'Execution Record Log In Test'), 'A logging scenario'));

            // Core's own precondition-met debug log sits beside the fixture's entry.
            const entries = execution.logs.filter((entry) => entry.message === 'log-in-test-breadcrumb').map(({ level, message, timestamp }) => ({ level, message, timestamp }));
            expect(entries, 'The execution entry\'s logs should hold the entry with its level, message and timestamp').to.deep.equal([
                { level: event.level, message: 'log-in-test-breadcrumb', timestamp: event.timestamp },
            ]);
            expect(bucketsHolding(report, 'log-in-test-breadcrumb'), 'The entry should appear in the execution\'s logs and nowhere else in the report').to.deep.equal([`Execution Record Log In Test / A logging scenario / ${execution.executionId}`]);
        });

        it('Entry logged with structured detail', async () => {
            await runFixture('tests/log-with-detail.spec.ts');
            const feature = featureNamed(acceptanceReport(recordFile), 'Execution Record Log With Detail');
            const [entry] = soleExecution(scenarioNamed(feature, 'A scenario logging detail')).logs.filter((candidate) => candidate.message === 'log-with-detail-breadcrumb');

            expect(entry?.detail, 'The execution entry\'s log entry should carry the detail as logged').to.deep.equal({ tenant: '3f9a', roles: ['admin', 'auditor'] });
        });

        it('Entry logged in an example', async () => {
            await runFixture('tests/log-in-example.spec.ts');
            const report = acceptanceReport(recordFile);
            const scenario = parameterisedNamed(featureNamed(report, 'Execution Record Log In Example'), 'A logging parameterised scenario');

            for (const name of ['first example', 'second example']) {
                const execution = soleExecution(exampleNamed(scenario, name));

                expect(execution.logs.map((entry) => entry.message), `The execution entry of "${name}" should hold the entry it logged`).to.include(`${name}-breadcrumb`);
                expect(bucketsHolding(report, `${name}-breadcrumb`), `The entry of "${name}" should appear in that example's execution and nowhere else in the report`).to.deep.equal([`Execution Record Log In Example / ${name} / ${execution.executionId}`]);
            }
        });

        describe('Entry logged in a hook', () => {
            type Row = { name: string; fixture: string; message: string };

            const rows: Row[] = [
                { name: 'a before-all hook', fixture: 'feature-log', message: 'feature-hook-breadcrumb' },
                { name: 'a before-each hook', fixture: 'before-each-log', message: 'before-each-hook-breadcrumb' },
            ];

            rows.forEach(({ name, fixture, message }) => {
                it(name, async () => {
                    const events = await runFixture(`tests/${fixture}.spec.ts`);
                    const [event] = ofKind(events, 'log').filter((candidate) => candidate.message === message);
                    const report = acceptanceReport(recordFile);
                    const entry = report.logs.find((candidate) => candidate.message === message);

                    expect(entry, 'The run\'s logs should hold the entry: a hook\'s work outside a span serves no execution').to.not.equal(undefined);
                    expect(entry, 'The run\'s log entry should carry the process and thread that wrote it').to.deep.include({ pid: event.pid, threadId: event.threadId });
                    expect(bucketsHolding(report, message), 'The entry should appear at run level and nowhere else in the report').to.deep.equal(['run']);
                });
            });
        });

        it('Entry logged while no feature is executing', async () => {
            await runFixture('tests/orphan-log.spec.ts');
            const report = acceptanceReport(recordFile);

            expect(report.logs.map((entry) => entry.message), 'The run\'s logs should hold the entry').to.include('orphan-breadcrumb');
            expect(bucketsHolding(report, 'orphan-breadcrumb'), 'The entry should appear at run level and nowhere else in the report').to.deep.equal(['run']);
        });

        it('Entry logged in a test\'s span', async () => {
            const events = await runSpanFixture('log-in-span');
            const [log] = ofKind(events, 'log').filter((event) => event.message === 'log-in-span-breadcrumb');
            const report = acceptanceReport(recordFile);
            const span = soleSpanOf(soleExecution(scenarioNamed(featureNamed(report, 'Spans Log In Span'), 'A scenario')), 'the execution entry');

            expect(span.logs, 'The span entry\'s logs should hold the entry with its level, message and timestamp').to.deep.equal([{ level: 'info', message: 'log-in-span-breadcrumb', timestamp: log.timestamp }]);
            expect(bucketsHolding(report, 'log-in-span-breadcrumb'), 'The entry should appear nowhere else in the report').to.have.length(1);
        });

        it('Entry logged in a feature\'s span', async () => {
            await runSpanFixture('log-in-feature-span');
            const report = acceptanceReport(recordFile);
            const feature = featureNamed(report, 'Spans Log In Feature Span');
            const span = soleSpanOf(feature, 'the feature entry');

            expect(span.logs.map((entry) => entry.message), 'The span entry\'s logs should hold the entry').to.deep.equal(['log-in-feature-span-breadcrumb']);
            expect(bucketsHolding(report, 'log-in-feature-span-breadcrumb'), 'The entry should appear on the span entry and nowhere else in the report').to.deep.equal([`Spans Log In Feature Span / span ${span.spanId}`]);
        });

        it('Entry logged in a nested span', async () => {
            await runSpanFixture('nested-span');
            const report = acceptanceReport(recordFile);
            const child = soleExecution(scenarioNamed(featureNamed(report, 'Spans Nested'), 'A scenario')).spans.find((span) => span.label === 'Request a token');

            expect(child?.logs.map((entry) => entry.message), 'The child\'s span entry\'s logs should hold the entry').to.deep.equal(['nested-span-breadcrumb']);
            expect(bucketsHolding(report, 'nested-span-breadcrumb'), 'The entry should appear nowhere else in the report, its parent\'s span entry included').to.have.length(1);
        });

        it('Entry logged after a span concludes', async () => {
            await runSpanFixture('log-after-span');
            const report = acceptanceReport(recordFile);
            const execution = soleExecution(scenarioNamed(featureNamed(report, 'Spans Log After Span'), 'A scenario'));

            expect(execution.logs.map((entry) => entry.message), 'The execution entry\'s logs should hold the entry').to.include('log-after-span-breadcrumb');
            expect(bucketsHolding(report, 'log-after-span-breadcrumb'), 'The entry should appear nowhere else in the report').to.have.length(1);
        });
    });

    describe('A span\'s failure is on its span entry', () => {
        it('Span throwing in a setup hook', async () => {
            await runSpanFixture('hook-setup-throws', { clock: true });
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Setup Throws');

            // The hook runs once in each process that enters the feature, and each run is a span entry of its own.
            expect(feature.spans, 'The span entries the feature entry holds').to.have.length.above(0);

            for (const { error } of feature.spans) {
                expect(error?.name, 'The span entry should carry the error\'s name').to.equal('Error');
                expect(error?.message, 'The span entry should carry the error\'s message').to.equal('hook-setup-throws-breadcrumb');
                expect(error?.stack, 'The span entry should carry the error\'s stack trace').to.be.a('string').and.include('hook-setup-throws-breadcrumb');
            }
            expect(leavesOf(feature).map((leaf) => [leaf.name, leaf.status]), 'Every scenario entry in the feature should read inconclusive').to.deep.equal([
                ['First scenario', 'inconclusive'],
                ['Second scenario', 'inconclusive'],
            ]);
            expect(feature.failure, 'The feature entry should carry no failure: a span decides nothing').to.equal(null);
        });

        it('Span throwing in a test', async () => {
            await runSpanFixture('span-throws-sync');
            const execution = soleExecutionOf('Spans Throws Sync', 'A scenario');
            const { error } = soleSpanOf(execution, 'the execution entry');

            expect(error?.name, 'The span entry should carry the error\'s name').to.equal('Error');
            expect(error?.message, 'The span entry should carry the error\'s message').to.equal('span-throws-sync-breadcrumb');
            expect(error?.stack, 'The span entry should carry the error\'s stack trace').to.be.a('string').and.include('span-throws-sync-breadcrumb');
            expect(execution.error, 'The execution entry should carry the same error').to.deep.equal(error);
            expect(execution.status, 'The execution entry\'s status should be failed').to.equal('failed');
        });
    });

    describe('Every span is presented in the entry it attaches to', () => {
        it('Feature\'s span', async () => {
            const run = spanLabelled(await runSpanFixture('hook-feature-setup', { clock: true }), 'Start the payment stub');
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Feature Setup');
            const span = soleSpanOf(feature, 'the feature entry');

            expect(span.spanId, 'The span entry should carry the span\'s id').to.equal(run.started.spanId);
            expect(span.label, 'The span entry should carry the span\'s label').to.equal('Start the payment stub');
            expect(span.start, 'The span entry\'s start should be the instant of its started event').to.equal(run.started.timestamp);
            expect(span.end, 'The span entry\'s end should be the instant of its span-ended event').to.equal(run.ended?.timestamp);
            expect(span.error, 'The span entry should carry no error').to.equal(null);
            expect(span.parentId, 'The span entry should carry no parent').to.equal(null);
            expectNoExecutionSpans(feature);
        });

        it('Rule\'s span', async () => {
            await runSpanFixture('hook-rule-setup', { clock: true });
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Hook Rule Setup');

            expect(soleSpanOf(ruleNamed(feature, 'A rule'), 'the rule entry').label, 'The rule entry\'s span entry').to.equal('Register a saved card');
            expect(feature.spans, 'The feature entry should hold no span entry').to.deep.equal([]);
        });

        it('Test\'s span', async () => {
            await runSpanFixture('test-span');
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Test Span');
            const scenario = scenarioNamed(feature, 'A scenario');

            expect(soleSpanOf(soleExecution(scenario), 'the execution entry').label, 'The execution entry\'s span entry').to.equal('Check out');
            expect(scenario, 'The scenario entry should hold no span entry: its executions do').to.not.have.property('spans');
            expect(feature.spans, 'The feature entry should hold no span entry').to.deep.equal([]);
        });

        it('Feature\'s span called in a test', async () => {
            await runSpanFixture('feature-span-in-test');
            const feature = featureNamed(acceptanceReport(recordFile), 'Spans Feature Span In Test');

            expect(soleSpanOf(feature, 'the feature entry').label, 'The feature entry\'s span entry').to.equal('Warm the catalogue cache');
            expectNoExecutionSpans(feature);
        });
    });

    describe('Every span is its own entry', () => {
        it('Span in every test', async () => {
            await runSpanFixture('hook-each-setup');
            const { spans } = featureNamed(acceptanceReport(recordFile), 'Spans Hook Each Setup');

            expect(spans.map((span) => span.label), 'The feature entry should hold one span entry per scenario').to.deep.equal(['Reset the basket store', 'Reset the basket store']);
            expect(new Set(spans.map((span) => span.spanId)).size, 'Each span entry should carry a distinct id').to.equal(2);
        });

        it('Spans sharing a label', async () => {
            await runSpanFixture('shared-label');
            const { spans } = soleExecutionOf('Spans Shared Label', 'A scenario');

            expect(spans.map((span) => span.label), 'The execution entry should hold two span entries carrying the label').to.deep.equal(['Add an item', 'Add an item']);
            expect(new Set(spans.map((span) => span.spanId)).size, 'The two span entries should carry distinct ids').to.equal(2);
        });
    });

    describe('Span entries are listed flat, each naming its parent', () => {
        it('Nested spans', async () => {
            await runSpanFixture('nested-span');
            const { spans } = soleExecutionOf('Spans Nested', 'A scenario');

            expect(spans.map((span) => span.label).sort(), 'The execution entry should hold a span entry for each span').to.deep.equal(['Fetch the nonce', 'Request a token', 'Sign in']);

            for (const [parentLabel, childLabel] of [['Sign in', 'Request a token'], ['Request a token', 'Fetch the nonce']]) {
                const parent = spans.find((span) => span.label === parentLabel);
                const child = spans.find((span) => span.label === childLabel);

                expect(child?.parentId, `The span entry of "${childLabel}" should carry the id of "${parentLabel}" as its parent`).to.equal(parent?.spanId);
            }
        });
    });

    describe('Execution and span entries name the process and thread that ran them', () => {
        it('Execution', async () => {
            const events = await runFixture('tests/log-in-test.spec.ts');
            const [started] = ofKind(events, 'test-started');
            const execution = soleExecutionOf('Execution Record Log In Test', 'A logging scenario');

            expect({ pid: execution.pid, threadId: execution.threadId }, 'The execution entry should carry the process and thread that ran the test').to.deep.equal({ pid: started.pid, threadId: started.threadId });
        });

        describe('Span', () => {
            type Row = { name: string; fixture: string; label: string; holder: (feature: FeatureEntry) => { spans: SpanEntry[] }; which: string };

            const rows: Row[] = [
                { name: 'a scenario\'s span', fixture: 'test-span', label: 'Check out', holder: (feature) => soleExecution(scenarioNamed(feature, 'A scenario')), which: 'the execution entry' },
                { name: 'a feature\'s span in a before-all hook', fixture: 'hook-feature-setup', label: 'Start the payment stub', holder: (feature) => feature, which: 'the feature entry' },
            ];

            rows.forEach(({ name, fixture, label, holder, which }) => {
                it(name, async () => {
                    const { started } = spanLabelled(await runSpanFixture(fixture, { clock: true }), label);
                    const feature = featureNamed(acceptanceReport(recordFile), started.feature as string);
                    const span = soleSpanOf(holder(feature), which);

                    expect({ pid: span.pid, threadId: span.threadId }, 'The span entry should carry the process and thread that ran the span').to.deep.equal({ pid: started.pid, threadId: started.threadId });
                });
            });
        });
    });
});
