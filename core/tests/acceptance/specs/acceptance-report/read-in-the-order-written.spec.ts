import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../../src/index.ts';
import { RUN_START } from '../../support/common.ts';
import { featureNamed, linesOf, ruleNamed, scenarioNamed, soleExecution, writeLines } from '../../support/report.ts';
import type { AcceptanceReport, ExecutionEntry, RecordEvent } from '../../../../src/index.ts';

describe('Acceptance Report - Read in the Order Written', () => {
    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const runFixture = async (project: string, fixture: string, { clock = false } = {}): Promise<void> => {
        await runTests({
            project,
            tests: [fixture],
            env: { EXECUTION_RECORD_FILE: recordFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });
    };

    const runSpanFixture = (fixture: string, options: { clock?: boolean } = {}): Promise<void> =>
        runFixture('core/tests/acceptance/fixtures/spans/default', `tests/${fixture}.spec.ts`, options);

    const runSameInstantLogs = (): Promise<void> =>
        runFixture('core/tests/acceptance/fixtures/acceptance-report/default', 'tests/same-instant-logs.spec.ts', { clock: true });

    const runRetried = (): Promise<void> =>
        runFixture('core/tests/acceptance/fixtures/execution-record/retried', 'tests/retried.spec.ts');

    const spanLabelsIn = (report: AcceptanceReport, feature: string): string[] =>
        soleExecution(scenarioNamed(featureNamed(report, feature), 'A scenario')).spans.map((span) => span.label);

    const sameInstantMessages = ['Submitting the order', 'Awaiting the confirmation'];

    const sameInstantLogsIn = (report: AcceptanceReport): string[] =>
        soleExecution(scenarioNamed(ruleNamed(featureNamed(report, 'Acceptance Report Same Instant Logs'), 'A rule logging at one instant'), 'Scenario logging twice at one instant')).logs
            .map((entry) => entry.message)
            .filter((message) => sameInstantMessages.includes(message));

    const retriedExecutionsIn = (report: AcceptanceReport): ExecutionEntry[] =>
        scenarioNamed(featureNamed(report, 'Retried Status'), 'Retried scenario').executions;

    describe('Entries are listed in the order the run wrote them', () => {
        it('Several spans', async () => {
            await runSpanFixture('several-spans', { clock: true });

            expect(spanLabelsIn(acceptanceReport(recordFile), 'Spans Several'), 'The execution entry\'s span entries should appear in the order the spans started').to.deep.equal(['Sign in', 'Fill the basket', 'Check out']);
        });

        it('Nested spans', async () => {
            await runSpanFixture('nested-span');

            expect(spanLabelsIn(acceptanceReport(recordFile), 'Spans Nested'), 'The parent\'s span entry should appear before the child\'s').to.deep.equal(['Sign in', 'Request a token', 'Fetch the nonce']);
        });

        it('Retried scenario', async () => {
            await runRetried();

            expect(retriedExecutionsIn(acceptanceReport(recordFile)).map((execution) => execution.status), 'The scenario\'s execution entries should appear in the order the executions started: the failed first attempt, then its passing retry').to.deep.equal(['failed', 'passed']);
        });
    });

    describe('Instants never reorder entries', () => {
        it('Entries logged within one millisecond', async () => {
            await runSameInstantLogs();

            expect(sameInstantLogsIn(acceptanceReport(recordFile)), 'The execution entry\'s log entries should appear in the order they were written').to.deep.equal(sameInstantMessages);
        });

        it('Spans started within one millisecond', async () => {
            await runSpanFixture('same-instant-spans', { clock: true });

            expect(spanLabelsIn(acceptanceReport(recordFile), 'Spans Same Instant'), 'The execution entry\'s span entries should appear in the order the spans started').to.deep.equal(['Sign in', 'Fill the basket', 'Check out']);
        });

        describe('Entry stamped earlier than the one written before it', () => {
            type Row = { name: string; run: () => Promise<void>; stamped: (event: RecordEvent) => boolean; entriesIn: (report: AcceptanceReport) => string[]; written: string[] };

            const rows: Row[] = [
                {
                    name: 'a log entry\'s log event',
                    run: runSameInstantLogs,
                    stamped: (event) => event.kind === 'log' && sameInstantMessages.includes(event.message),
                    entriesIn: sameInstantLogsIn,
                    written: sameInstantMessages,
                },
                {
                    name: 'a span entry\'s span-started event',
                    run: () => runSpanFixture('several-spans', { clock: true }),
                    stamped: (event) => event.kind === 'span-started',
                    entriesIn: (report) => spanLabelsIn(report, 'Spans Several'),
                    written: ['Sign in', 'Fill the basket', 'Check out'],
                },
                {
                    name: 'an execution\'s test-started event',
                    run: runRetried,
                    stamped: (event) => event.kind === 'test-started',
                    entriesIn: (report) => retriedExecutionsIn(report).map((execution) => execution.status),
                    written: ['failed', 'passed'],
                },
            ];

            rows.forEach(({ name, run, stamped, entriesIn, written }) => {
                it(name, async () => {
                    await run();
                    const events = linesOf(recordFile).map((line) => JSON.parse(line) as RecordEvent);
                    const [earlier, later] = events.filter(stamped);
                    const stepped = events.map((event) => (event === later ? { ...event, timestamp: earlier.timestamp - 1 } : event));
                    const edited = writeLines(path.join(outputDir, 'edited.jsonl'), stepped.map((event) => JSON.stringify(event)));

                    expect(entriesIn(acceptanceReport(edited)), 'The entries should appear in the order their events were written').to.deep.equal(written);
                });
            });
        });
    });
});
