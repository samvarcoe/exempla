import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../src/index.ts';
import { eventsAt, ofKind, readStream } from '../support/stream.ts';
import { rejectionOf, verdictFor } from '../support/common.ts';
import { featureNamed, leavesOf } from '../support/report.ts';
import type { RunFailure, RunResult } from '../../../../adapters/harness/src/index.ts';

describe('Spans', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/spans/default';

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const traceOf = async (fixture: string): Promise<string[]> => {
        const { trace } = await runTests({
            project: defaultProject,
            tests: [`tests/${fixture}.spec.ts`],
        });

        return trace;
    };

    describe('A span returns what its work returns', () => {
        it('Synchronous work', async () => {
            expect(await traceOf('returns-sync'), 'The span should hand back the work\'s value itself, not a promise of it').to.deep.equal([
                'returned a promise: false',
                'returned: 42',
            ]);
        });

        it('Asynchronous work', async () => {
            expect(await traceOf('returns-async'), 'The span should hand back a promise at once, resolving to the work\'s value only after the work settles').to.deep.equal([
                'returned a promise: true',
                'work settles',
                'resolved to: 42',
            ]);
        });
    });

    describe('A span rethrows its work\'s error untouched', () => {
        it('Synchronous work that throws', async () => {
            expect(await traceOf('rethrows-sync'), 'The span should throw at the call, and throw the very value the work threw').to.deep.equal([
                'span threw synchronously',
                'thrown value is the work\'s: true',
            ]);
        });

        it('Asynchronous work that rejects', async () => {
            expect(await traceOf('rethrows-async'), 'The span should hand back a promise that rejects with the very value the work rejected with').to.deep.equal([
                'returned a promise: true',
                'promise rejected',
                'rejection value is the work\'s: true',
            ]);
        });
    });

    describe('A span leaves the result of its work unchanged', () => {
        describe('Work wrapped in a span', () => {
            type Row = { name: string; project: string; fixture: string; feature: string };

            const rows: Row[] = [
                { name: 'a test\'s work that completes', project: defaultProject, fixture: 'result-completes', feature: 'Spans Result Completes' },
                { name: 'a test\'s work that throws after the precondition is met', project: defaultProject, fixture: 'result-throws-after-met', feature: 'Spans Result Throws After Met' },
                { name: 'a test\'s work that throws before the precondition is met', project: defaultProject, fixture: 'result-throws-before-met', feature: 'Spans Result Throws Before Met' },
                { name: 'a test\'s synchronous work that throws, its span not awaited', project: defaultProject, fixture: 'result-unawaited-throw', feature: 'Spans Result Unawaited Throw' },
                { name: 'a test\'s work that declares the precondition unmet', project: defaultProject, fixture: 'result-declares-unmet', feature: 'Spans Result Declares Unmet' },
                { name: 'a test\'s work that exceeds the test\'s timeout', project: 'core/tests/acceptance/fixtures/spans/timeout', fixture: 'result-exceeds-timeout', feature: 'Spans Result Exceeds Timeout' },
                { name: 'a setup hook\'s work that throws', project: defaultProject, fixture: 'result-hook-setup-throws', feature: 'Spans Result Hook Setup Throws' },
                { name: 'a teardown hook\'s work that throws', project: defaultProject, fixture: 'result-hook-teardown-throws', feature: 'Spans Result Hook Teardown Throws' },
            ];

            // The reason is left out: a runner may name the test file in it, and the two files differ by name alone.
            // The feature's suite is left out too, since each file binds a feature named for its variant.
            const resultsOf = ({ exitCode, evidence }: RunResult) => ({
                exitCode,
                verdicts: evidence.map(({ path, name, state }) => ({ path: path.slice(1), name, state })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
            });

            const statusesIn = (file: string, feature: string): Record<string, string> =>
                Object.fromEntries(leavesOf(featureNamed(acceptanceReport(file), feature)).map((leaf) => [leaf.name, leaf.status]));

            rows.forEach(({ name, project, fixture, feature }) => {
                it(name, async () => {
                    const plainRecordFile = path.join(outputDir, 'plain.jsonl');

                    const plain = await runTests({
                        project,
                        tests: [`tests/${fixture}-plain.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: plainRecordFile },
                    });

                    const spanned = await runTests({
                        project,
                        tests: [`tests/${fixture}-spanned.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: recordFile },
                    });

                    // Most rows' work throws anyway, so the comparison alone passes against a span that never runs it.
                    expect(ofKind(readStream(recordFile), 'span-started').map((event) => event.label), 'The spanned suite should have run its work in the span').to.deep.equal(['Wrapped work']);
                    expect(resultsOf(spanned), 'The test results should be those of the same suite without the span').to.deep.equal(resultsOf(plain));
                    expect(statusesIn(recordFile, `${feature} (spanned)`), 'Every scenario\'s status in the acceptance report should be the one it reads without the span').to.deep.equal(statusesIn(plainRecordFile, `${feature} (plain)`));
                });
            });
        });
    });

    describe('Span labels are non-empty strings', () => {
        describe('Invalid label', () => {
            type Row = { name: string; scenario: string; received: string };

            const rows: Row[] = [
                { name: 'an empty string', scenario: 'Empty string label', received: '""' },
                { name: 'whitespace only', scenario: 'Whitespace only label', received: '"   "' },
                { name: 'a value that is not a string', scenario: 'Non-string label', received: '42' },
            ];

            rows.forEach(({ name, scenario, received }) => {
                it(name, async () => {
                    const result = await runTests({
                        project: defaultProject,
                        tests: ['tests/invalid-label.spec.ts'],
                        env: { EXECUTION_RECORD_FILE: recordFile },
                    });

                    const verdict = verdictFor(result, scenario);
                    expect(verdict?.state, 'The test should fail').to.equal('failed');
                    expect(verdict?.reason, 'The failure should name what a label must be and the label received').to.include(`A span's label must be a non-empty string, received: ${received}`);
                    expect(result.trace, 'The work should not run').to.not.include(`work ran: ${scenario}`);

                    const atScenario = eventsAt(readStream(recordFile), { feature: 'Spans Invalid Label', scenario });
                    expect([...ofKind(atScenario, 'span-started'), ...ofKind(atScenario, 'span-ended')], 'No span event should be written').to.deep.equal([]);
                });
            });
        });
    });

    describe('Spans are refused while a feature or rule callback registers', () => {
        describe('Span called during registration', () => {
            type Row = { name: string; fixture: string };

            const rows: Row[] = [
                { name: 'feature', fixture: 'registration-feature-span' },
                { name: 'rule', fixture: 'registration-rule-span' },
            ];

            rows.forEach(({ name, fixture }) => {
                it(name, async () => {
                    const failure = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [`tests/${fixture}.spec.ts`],
                    })) as RunFailure;

                    expect(failure.message, 'The run should stop on an error naming the span, the callback it was called in and where to call it instead')
                        .to.include(`span("Warm the cache") was called while the ${name} callback registers: call it in a hook or a test [tests/${fixture}.spec.ts]`);
                    expect(failure.trace, 'The work should not run').to.deep.equal([]);
                });
            });
        });
    });
});
