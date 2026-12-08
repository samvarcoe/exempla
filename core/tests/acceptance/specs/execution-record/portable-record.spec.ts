import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { eventsAt, executionAt, messagesOf, ofKind, readStream, restatedFact, runEventIn } from '../../support/stream.ts';
import { verdictFor, verdictsWith, RUN_START } from '../../support/common.ts';
import type { RecordEvent } from '../../../../src/index.ts';
import type { Address } from '../../support/stream.ts';

describe('Execution Record - Portable Record', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/execution-record/default';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const expectDiagnostics = (event: RecordEvent, timestamp: number): void => {
        expect(event.pid, `The process that emitted the ${event.kind} event`).to.be.a('number');
        expect(event.threadId, `The thread that emitted the ${event.kind} event`).to.be.a('number');
        expect(event.timestamp, `The instant the ${event.kind} event was emitted`).to.equal(timestamp);
    };

    it('No execution record configured', async () => {
        // A project of its own, so "nothing is written" is a claim about a directory whose contents are known exactly.
        const project = 'core/tests/acceptance/fixtures/execution-record/no-report';
        const contents = ['.mocharc.json', 'exempla.config.ts', 'playwright.config.ts', 'requirements', 'tests', 'vitest.config.ts', 'wdio.conf.ts'];

        for (const entry of fs.readdirSync(project)) {
            if (!contents.includes(entry)) {
                fs.rmSync(path.join(project, entry), { recursive: true, force: true });
            }
        }

        const result = await runTests({
            project,
            tests: ['tests/no-report.spec.ts'],
        });

        expect(verdictFor(result, 'A scenario')?.state, 'The suite should run to completion with no execution record configured').to.equal('passed');
        expect(verdictsWith(result, 'failed').length, 'No emitter should error for want of a destination when no execution record is configured').to.equal(0);
        expect(fs.readdirSync(project).sort(), 'No execution record should be written anywhere when executionRecordFile is not configured').to.deep.equal(contents);
    });

    it('Configured execution record', async () => {
        await runTests({
            project: defaultProject,
            tests: ['tests/configured.spec.ts'],
            env: { EXECUTION_RECORD_FILE: reportFile },
        });

        expect(fs.existsSync(reportFile), 'The execution record should be written at the configured path').to.equal(true);
        expect(runEventIn(readStream(reportFile)).version, 'The run event should record the current format version').to.equal(1);
    });

    it('Execution record path in a directory that does not exist', async () => {
        const nestedReportFile = path.join(outputDir, 'nested', 'reports', 'acceptance.jsonl');

        await runTests({
            project: defaultProject,
            tests: ['tests/fresh-run.spec.ts'],
            env: { EXECUTION_RECORD_FILE: nestedReportFile },
        });

        expect(fs.existsSync(nestedReportFile), 'The execution record should be written at the configured path, creating the directories above it').to.equal(true);
    });

    it('Events from multiple files', async () => {
        const first = 'Reporting Multi File First';
        const second = 'Reporting Multi File Second';

        await runTests({
            project: defaultProject,
            tests: [
                'tests/multi-file-first.spec.ts',
                'tests/multi-file-second.spec.ts',
            ],
            env: { EXECUTION_RECORD_FILE: reportFile, REPORTING_CLOCK_START: String(RUN_START) },
        });

        let events: RecordEvent[] = [];
        expect(() => {
            events = readStream(reportFile);
        }, 'Every line of the execution record should parse independently as one event').to.not.throw();

        const features = events.map((event) => event.feature);
        expect(features.filter((feature) => feature !== null && feature !== first && feature !== second), 'Every event with a feature coordinate should name one of the two bound features').to.deep.equal([]);

        expect(messagesOf(executionAt(events, { feature: first, scenario: 'Multi file first scenario' })), 'The first feature\'s execution should carry its own breadcrumb and not the second\'s')
            .to.include('multi-file-first-breadcrumb').and.not.include('multi-file-second-breadcrumb');
        expect(messagesOf(executionAt(events, { feature: second, scenario: 'Multi file second scenario' })), 'The second feature\'s execution should carry its own breadcrumb and not the first\'s')
            .to.include('multi-file-second-breadcrumb').and.not.include('multi-file-first-breadcrumb');
    });

    describe('Every event carries the same envelope', () => {
        describe('Event outside an execution', () => {
            const feature = 'Execution Record Envelope Outside';

            type Row = { kind: 'run' | 'binding'; fixture: string; address: Address; timestamp: number };

            const rows: Row[] = [
                { kind: 'run', fixture: 'envelope-outside', address: {}, timestamp: RUN_START },
                { kind: 'binding', fixture: 'envelope-outside', address: { feature }, timestamp: RUN_START + 1000 },
            ];

            rows.forEach(({ kind, fixture, address, timestamp }) => {
                it(kind, async () => {
                    await runTests({
                        project: defaultProject,
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile, REPORTING_CLOCK_START: String(RUN_START) },
                    });

                    const events = readStream(reportFile);

                    const event = restatedFact(ofKind(eventsAt(events, address), kind), `a ${kind} event at ${JSON.stringify(address)}`);

                    expect(event.kind, 'The event should record its kind').to.equal(kind);
                    expect({ feature: event.feature, rule: event.rule, scenario: event.scenario, example: event.example }, 'The event should record the feature, rule, scenario and example it belongs to, null where none applies')
                        .to.deep.equal({ feature: null, rule: null, scenario: null, example: null, ...address });
                    expect(event.executionId, 'An event outside an execution should carry no execution id').to.equal(null);
                    expect(event.spanId, 'An event outside a span should carry no span id').to.equal(null);
                    expectDiagnostics(event, timestamp);
                });
            });
        });

        describe('Event within an execution', () => {
            const logging = { feature: 'Execution Record Envelope Within', scenario: 'Logging scenario' };
            const declaring = { feature: 'Execution Record Envelope Declaring', scenario: 'Declaring scenario' };

            type Row = { kind: 'test-started' | 'log' | 'given-met' | 'given-unmet' | 'test-function-ended' | 'test-ended'; fixture: string; address: Address; timestamp: number };

            const rows: Row[] = [
                { kind: 'test-started', fixture: 'envelope-within', address: logging, timestamp: RUN_START },
                { kind: 'log', fixture: 'envelope-within', address: logging, timestamp: RUN_START + 1000 },
                { kind: 'given-met', fixture: 'envelope-within', address: logging, timestamp: RUN_START + 2000 },
                { kind: 'given-unmet', fixture: 'envelope-declaring', address: declaring, timestamp: RUN_START + 1000 },
                { kind: 'test-function-ended', fixture: 'envelope-within', address: logging, timestamp: RUN_START + 3000 },
                { kind: 'test-ended', fixture: 'envelope-within', address: logging, timestamp: RUN_START + 3000 },
            ];

            rows.forEach(({ kind, fixture, address, timestamp }) => {
                it(kind, async () => {
                    await runTests({
                        project: defaultProject,
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile, REPORTING_CLOCK_START: String(RUN_START) },
                    });

                    const events = readStream(reportFile);
                    const [started] = ofKind(eventsAt(events, address), 'test-started');
                    // Core's own precondition-met debug log is a second log event in the execution.
                    const [event, ...more] = ofKind(eventsAt(events, address), kind).filter((candidate) => candidate.kind !== 'log' || candidate.message === 'envelope-within-breadcrumb');

                    expect(event, `A ${kind} event at ${JSON.stringify(address)}`).to.not.equal(undefined);
                    expect(more, `Further ${kind} events at ${JSON.stringify(address)}`).to.deep.equal([]);
                    expect(event.kind, 'The event should record its kind').to.equal(kind);
                    expect({ feature: event.feature, rule: event.rule, scenario: event.scenario, example: event.example }, 'The event should record the scenario\'s coordinates')
                        .to.deep.equal({ rule: null, example: null, ...address });
                    expect(event.executionId, 'The event should carry the id of the execution it belongs to').to.be.a('string').and.equal(started.executionId);
                    expect(event.spanId, 'An event outside a span should carry no span id').to.equal(null);
                    expectDiagnostics(event, timestamp);
                });
            });
        });

        describe('Event within a span', () => {
            const logging = { feature: 'Execution Record Envelope Span Logging', scenario: 'Logging scenario' };
            const meeting = { feature: 'Execution Record Envelope Span Met', scenario: 'Meeting scenario' };
            const declining = { feature: 'Execution Record Envelope Span Unmet', scenario: 'Declining scenario' };

            type Row = { kind: 'span-started' | 'span-ended' | 'log' | 'given-met' | 'given-unmet'; fixture: string; address: Address; timestamp: number };

            const rows: Row[] = [
                { kind: 'span-started', fixture: 'envelope-span-logging', address: logging, timestamp: RUN_START + 1000 },
                { kind: 'span-ended', fixture: 'envelope-span-logging', address: logging, timestamp: RUN_START + 3000 },
                { kind: 'log', fixture: 'envelope-span-logging', address: logging, timestamp: RUN_START + 2000 },
                { kind: 'given-met', fixture: 'envelope-span-met', address: meeting, timestamp: RUN_START + 2000 },
                { kind: 'given-unmet', fixture: 'envelope-span-unmet', address: declining, timestamp: RUN_START + 2000 },
            ];

            rows.forEach(({ kind, fixture, address, timestamp }) => {
                it(kind, async () => {
                    await runTests({
                        project: defaultProject,
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile, REPORTING_CLOCK_START: String(RUN_START) },
                    });

                    const events = readStream(reportFile);
                    const [started] = ofKind(eventsAt(events, address), 'test-started');
                    const [span] = ofKind(eventsAt(events, address), 'span-started');
                    // Core's own precondition diagnostics are further log events in the execution.
                    const [event, ...more] = ofKind(eventsAt(events, address), kind).filter((candidate) => candidate.kind !== 'log' || candidate.message === 'envelope-span-breadcrumb');

                    expect(span, `A span-started event at ${JSON.stringify(address)}`).to.not.equal(undefined);
                    expect(event, `A ${kind} event at ${JSON.stringify(address)}`).to.not.equal(undefined);
                    expect(more, `Further ${kind} events at ${JSON.stringify(address)}`).to.deep.equal([]);
                    expect(event.kind, 'The event should record its kind').to.equal(kind);
                    expect({ feature: event.feature, rule: event.rule, scenario: event.scenario, example: event.example }, 'The event should record the scenario\'s coordinates')
                        .to.deep.equal({ rule: null, example: null, ...address });
                    expect(event.executionId, 'The event should carry the id of the execution it belongs to').to.be.a('string').and.equal(started.executionId);
                    expect(event.spanId, 'The event should carry the id of the span it was written in').to.be.a('string').and.equal(span.spanId);
                    expectDiagnostics(event, timestamp);
                });
            });
        });
    });

    describe('Every run carries a run id of its own', () => {
        it('Successive runs', async () => {
            const runOnce = async (): Promise<string> => {
                await runTests({ project: defaultProject, tests: ['tests/configured.spec.ts'], env: { EXECUTION_RECORD_FILE: reportFile } });

                return runEventIn(readStream(reportFile)).runId;
            };

            const previous = await runOnce();
            const next = await runOnce();

            expect(next, 'The new run event should record a UUID as its run id').to.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
            expect(next, 'The run id should differ from the previous run\'s').to.not.equal(previous);
        });
    });

    describe('The run event carries the specification declarations as configured', () => {
        it('Specification declarations', async () => {
            // Declarations other than the shared configuration's defaults, so only the configured values can match.
            const specification = { requirements: 'specification/**/*.feature', tests: 'specification/**/*.spec.ts' };

            await runTests({
                project: 'core/tests/acceptance/fixtures/requirements-set/shared-root',
                tests: ['specification/shared.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, REQUIREMENTS: specification.requirements, TESTS: specification.tests },
            });

            expect(runEventIn(readStream(reportFile)).specification, 'The run event should record the requirements declaration and the test declaration as configured').to.deep.equal(specification);
        });
    });
});
