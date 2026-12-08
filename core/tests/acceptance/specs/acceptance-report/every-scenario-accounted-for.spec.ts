import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport, RECORD_FORMAT_VERSION } from '../../../../src/index.ts';
import { rejectionOf, RUN_START } from '../../support/common.ts';
import { readStream, runEventIn, snapshotFeatureNamed } from '../../support/stream.ts';
import { exampleNamed, examplesOf, featureNamed, leavesOf, linesOf, parameterisedNamed, ruleNamed, scenarioNamed, writeLines } from '../../support/report.ts';
import type { AcceptanceReport, RecordEvent, Step } from '../../../../src/index.ts';

describe('Acceptance Report - Every Scenario Accounted For', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/acceptance-report/default';

    const unimplementedProject = 'core/tests/acceptance/fixtures/scenarios-without-a-test';
    const recordProject = 'core/tests/acceptance/fixtures/execution-record/default';

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const reportOf = async (fixture: string, { project = defaultProject, clock = false } = {}): Promise<AcceptanceReport> => {
        await runTests({
            project,
            tests: [fixture],
            env: { EXECUTION_RECORD_FILE: recordFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return acceptanceReport(recordFile);
    };

    const recordEditedTo = (lines: string[]): string => writeLines(path.join(outputDir, 'edited.jsonl'), lines);

    const errorFrom = (read: () => unknown): Error => {
        try {
            read();
        }
        catch (error) {
            return error as Error;
        }

        throw new Error('Expected the reading to throw, but it returned');
    };

    describe('Scenarios with no execution are still reported', () => {
        const requirementsSetProject = 'core/tests/acceptance/fixtures/requirements-set/default';

        it('Scenario in a file whose binding failed validation', async () => {
            await rejectionOf(runTests({
                project: 'core/tests/acceptance/fixtures/binding-validation',
                tests: ['tests/missing-scenarios.spec.ts'],
                env: { EXECUTION_RECORD_FILE: recordFile },
            }));

            const feature = featureNamed(acceptanceReport(recordFile), 'Binding Validation Missing Scenarios');
            const message = 'Feature: "Binding Validation Missing Scenarios" contains tests with no matching scenario in the feature file: "Missing Scenario 1", "Missing Scenario 2"';

            expect(feature.failure?.name, 'The feature entry should carry the failure\'s name').to.equal('Error');
            expect(feature.failure?.message, 'The feature entry should carry the failure\'s message').to.include(message);
            expect(feature.failure?.stack, 'The feature entry should carry the failure\'s stack trace').to.be.a('string').and.include(message);
            expect(leavesOf(feature).map((leaf) => leaf.status), 'Every scenario entry of the feature should read inconclusive: a test file claimed the feature and no answer came').to.deep.equal(leavesOf(feature).map(() => 'inconclusive'));
            expect(leavesOf(feature).flatMap((leaf) => leaf.executions), 'No scenario entry of the feature should hold an execution').to.deep.equal([]);
        });

        it('Scenario with no matching test', async () => {
            const entry = scenarioNamed(featureNamed(await reportOf('tests/no-test.spec.ts', { project: unimplementedProject }), 'Unimplemented No Test'), 'Unimplemented scenario');

            expect(entry.status, 'The scenario entry\'s status').to.equal('unimplemented');
            expect(entry.executions, 'An unimplemented scenario should hold no execution').to.deep.equal([]);
        });

        it('Rule with no matching rule call', async () => {
            const rule = ruleNamed(featureNamed(await reportOf('tests/rule-no-call.spec.ts', { project: unimplementedProject }), 'Unimplemented Rule'), 'An unimplemented rule');

            expect(rule.scenarios.map((scenario) => ('status' in scenario ? scenario.status : undefined)), 'Each of the rule\'s scenario entries should read unimplemented').to.deep.equal(['unimplemented', 'unimplemented']);
        });

        it('Parameterised scenario with no matching test', async () => {
            const scenario = parameterisedNamed(featureNamed(await reportOf('tests/parameterised-no-test.spec.ts', { project: unimplementedProject }), 'Unimplemented Parameterised'), 'A parameterised scenario');

            expect(examplesOf(scenario).map((example) => example.status), 'Each example entry should read unimplemented').to.deep.equal(['unimplemented', 'unimplemented']);
            expect(examplesOf(scenario).flatMap((example) => example.executions), 'No example entry should hold an execution').to.deep.equal([]);
        });

        it('Partially implemented parameterised scenario', async () => {
            const scenario = parameterisedNamed(featureNamed(await reportOf('tests/partial-rows.spec.ts', { project: unimplementedProject }), 'Unimplemented Partial Rows'), 'A parameterised scenario');

            expect(exampleNamed(scenario, 'second example').status, 'The uncovered row\'s example entry should read unimplemented').to.equal('unimplemented');
            expect(exampleNamed(scenario, 'first example').status, 'A covered row\'s example entry should carry the status its execution derives').to.equal('passed');
            expect(exampleNamed(scenario, 'third example').status, 'A covered row\'s example entry should carry the status its execution derives').to.equal('passed');
        });

        describe('Scenario beneath a failing setup hook', () => {
            type Row = { name: string; fixture: string; feature: string };

            const rows: Row[] = [
                { name: 'a before-all hook', fixture: 'tests/feature-setup-fail.spec.ts', feature: 'Reporting Feature Setup Fail' },
                { name: 'a before-each hook', fixture: 'tests/feature-setup-each-fail.spec.ts', feature: 'Reporting Feature Setup Each Fail' },
            ];

            rows.forEach(({ name, fixture, feature: featureName }) => {
                it(name, async () => {
                    const feature = featureNamed(await reportOf(fixture, { project: recordProject }), featureName);

                    expect(leavesOf(feature).map((leaf) => leaf.status), 'Every scenario entry of the feature should read inconclusive: its file registered, and execution never began').to.deep.equal(['inconclusive', 'inconclusive']);
                    expect(leavesOf(feature).flatMap((leaf) => leaf.executions), 'No scenario entry of the feature should hold an execution').to.deep.equal([]);
                });
            });
        });

        describe('Scenario beneath a failing setup hook in a rule', () => {
            type Row = { name: string; fixture: string; feature: string };

            const rows: Row[] = [
                { name: 'a before-all hook', fixture: 'tests/rule-setup-fail.spec.ts', feature: 'Acceptance Report Rule Setup Fail' },
                { name: 'a before-each hook', fixture: 'tests/rule-setup-each-fail.spec.ts', feature: 'Acceptance Report Rule Setup Each Fail' },
            ];

            rows.forEach(({ name, fixture, feature: featureName }) => {
                it(name, async () => {
                    const feature = featureNamed(await reportOf(fixture), featureName);
                    const rule = ruleNamed(feature, 'A rule with a failing setup hook');
                    const beneathHook = ['First scenario beneath the failing hook', 'Second scenario beneath the failing hook'].map((scenario) => scenarioNamed(rule, scenario));

                    expect(beneathHook.map((entry) => entry.status), 'Every scenario entry of the rule should read inconclusive: its file registered, and execution never began').to.deep.equal(['inconclusive', 'inconclusive']);
                    expect(beneathHook.flatMap((entry) => entry.executions), 'No scenario entry of the rule should hold an execution').to.deep.equal([]);
                    expect(scenarioNamed(feature, 'Top level scenario').status, 'The top-level scenario entry should carry the status its execution derives: the rule\'s hook stops the rule\'s scenarios alone').to.equal('passed');
                });
            });
        });

        describe('Unimplemented scenario beneath a failing setup hook', () => {
            type Row = { name: string; fixture: string; feature: string; rule?: string };

            const rows: Row[] = [
                { name: 'a feature\'s before-all hook', fixture: 'tests/feature-hook-fail-unimplemented.spec.ts', feature: 'Acceptance Report Feature Hook Fail Unimplemented' },
                { name: 'a feature\'s before-each hook', fixture: 'tests/feature-hook-each-fail-unimplemented.spec.ts', feature: 'Acceptance Report Feature Hook Each Fail Unimplemented' },
                { name: 'a rule\'s before-all hook', fixture: 'tests/rule-hook-fail-unimplemented.spec.ts', feature: 'Acceptance Report Rule Hook Fail Unimplemented', rule: 'A rule with a failing setup hook' },
                { name: 'a rule\'s before-each hook', fixture: 'tests/rule-hook-each-fail-unimplemented.spec.ts', feature: 'Acceptance Report Rule Hook Each Fail Unimplemented', rule: 'A rule with a failing setup hook' },
            ];

            rows.forEach(({ name, fixture, feature: featureName, rule: ruleName }) => {
                it(name, async () => {
                    const feature = featureNamed(await reportOf(fixture), featureName);
                    const hookScope = ruleName ? ruleNamed(feature, ruleName) : feature;
                    const others = ['First scenario beneath the failing hook', 'Second scenario beneath the failing hook'].map((scenario) => scenarioNamed(hookScope, scenario));
                    const untested = scenarioNamed(hookScope, 'Unimplemented scenario');

                    expect(untested.status, 'The scenario with no matching test should read unimplemented: whether a test exists is read before execution').to.equal('unimplemented');
                    expect(others.map((entry) => entry.status), 'Every other scenario entry beneath the hook should read inconclusive: its file registered, and execution never began').to.deep.equal(['inconclusive', 'inconclusive']);
                    expect([untested, ...others].flatMap((entry) => entry.executions), 'No scenario entry beneath the hook should hold an execution').to.deep.equal([]);
                });
            });
        });

        const expectGherkinContentAsSnapshotted = (featureName: string): void => {
            const contentOf = ({ name, tags, description, steps }: { name: string; tags: string[]; description: string; steps: Step[] }) => ({ name, tags, description, steps });
            const snapshot = snapshotFeatureNamed(runEventIn(readStream(recordFile)), featureName);
            const feature = featureNamed(acceptanceReport(recordFile), featureName);

            expect(snapshot.scenarios.flatMap((scenario) => scenario.steps), 'The fixture\'s scenarios should declare steps').to.not.deep.equal([]);
            expect(feature.scenarios.map(contentOf), 'Every scenario entry should carry the scenario\'s Gherkin content as the snapshot does').to.deep.equal(snapshot.scenarios.map(contentOf));
        };

        it('Feature file with no test file', async () => {
            const feature = featureNamed(await reportOf('tests/bound.spec.ts', { project: requirementsSetProject }), 'Requirements Set No Test File');

            expect(leavesOf(feature).map((leaf) => leaf.status), 'Every scenario entry of the feature should read unimplemented: no test file exists for it').to.deep.equal(['unimplemented']);
            expect(leavesOf(feature).flatMap((leaf) => leaf.executions), 'No scenario entry of the feature should hold an execution').to.deep.equal([]);
            expectGherkinContentAsSnapshotted('Requirements Set No Test File');
        });

        describe('Feature whose test file the run binds nothing from', () => {
            type Row = { name: string; project: string; testFile: string; feature: string; launch: () => Promise<unknown> };

            const rows: Row[] = [
                {
                    name: 'the run does not load it',
                    project: requirementsSetProject,
                    testFile: 'tests/relative-path.spec.ts',
                    feature: 'Requirements Set Relative Path',
                    launch: () => runTests({ project: requirementsSetProject, tests: ['tests/bound.spec.ts'], env: { EXECUTION_RECORD_FILE: recordFile } }),
                },
                {
                    name: 'the test file throws as it loads',
                    project: defaultProject,
                    testFile: 'tests/throws-as-it-loads.spec.ts',
                    feature: 'Acceptance Report Throws As It Loads',
                    launch: () => rejectionOf(runTests({ project: defaultProject, tests: ['tests/throws-as-it-loads.spec.ts'], env: { EXECUTION_RECORD_FILE: recordFile } })),
                },
                {
                    name: 'the test file never calls feature()',
                    project: defaultProject,
                    testFile: 'tests/never-calls-feature.spec.ts',
                    feature: 'Acceptance Report Never Calls Feature',
                    launch: () => runTests({ project: defaultProject, tests: ['tests/never-calls-feature.spec.ts', 'tests/passing-beside-skipped.spec.ts'], env: { EXECUTION_RECORD_FILE: recordFile } }),
                },
            ];

            rows.forEach(({ name, project, testFile, feature: featureName, launch }) => {
                it(name, async () => {
                    expect(fs.existsSync(path.join(project, testFile)), 'The test set should hold a test file at the feature file\'s mirrored path').to.equal(true);

                    await launch();
                    const feature = featureNamed(acceptanceReport(recordFile), featureName);

                    expect(leavesOf(feature).map((leaf) => leaf.status), 'Every scenario entry of the feature should read unbound: the run bound nothing from its test file').to.deep.equal(['unbound']);
                    expect(leavesOf(feature).flatMap((leaf) => leaf.executions), 'No scenario entry of the feature should hold an execution').to.deep.equal([]);
                    expectGherkinContentAsSnapshotted(featureName);
                    expect(feature.hasTestFile, 'The feature entry should record that its test file exists').to.equal(true);
                });
            });
        });
    });

    describe('A record with no structural basis is refused', () => {
        it('Path naming no file', () => {
            const missing = path.join(outputDir, 'missing.jsonl');

            expect(errorFrom(() => acceptanceReport(missing)).message, 'The error should name the path and the cause').to.equal(`Execution record "${missing}" not found`);
        });

        it('Empty file', () => {
            const empty = writeLines(path.join(outputDir, 'empty.jsonl'), []);

            expect(errorFrom(() => acceptanceReport(empty)).message, 'The error should name the path and the cause').to.equal(`Execution record "${empty}" is empty`);
        });

        it('First line that is not a run event', async () => {
            await reportOf('tests/passing.spec.ts', { project: recordProject, clock: true });
            const [, ...withoutRunEvent] = linesOf(recordFile);
            const headless = recordEditedTo(withoutRunEvent);

            expect(errorFrom(() => acceptanceReport(headless)).message, 'The error should name the path and the cause').to.equal(`Execution record "${headless}" does not open with a run event`);
        });

        it('Only line unparseable', async () => {
            await reportOf('tests/passing.spec.ts', { project: recordProject, clock: true });
            const [run] = linesOf(recordFile);
            const torn = recordEditedTo([run.slice(0, Math.floor(run.length / 2))]);

            expect(errorFrom(() => acceptanceReport(torn)).message, 'The error should name the path and the cause').to.equal(`Execution record "${torn}" does not open with a run event`);
        });

        it('Format version newer than the reader\'s', async () => {
            await reportOf('tests/passing.spec.ts', { project: recordProject, clock: true });
            const [run, ...rest] = linesOf(recordFile);
            const newer = RECORD_FORMAT_VERSION + 1;
            const future = recordEditedTo([JSON.stringify({ ...(JSON.parse(run) as RecordEvent), version: newer }), ...rest]);

            expect(errorFrom(() => acceptanceReport(future)).message, 'The error should name the path and both versions').to.equal(`Execution record "${future}" was written at format version ${newer}, newer than this reader's ${RECORD_FORMAT_VERSION}`);
        });
    });

    describe('Only the line a dying process was writing may be malformed', () => {
        it('Unparseable last line', async () => {
            const report = await reportOf('tests/passing.spec.ts', { project: recordProject, clock: true });
            const torn = recordEditedTo([...linesOf(recordFile), '{"kind":"log","mess']);

            expect(acceptanceReport(torn), 'The report should be the same as for the record without the torn line').to.deep.equal(report);
        });

        it('Unparseable line before the last', async () => {
            await reportOf('tests/passing.spec.ts', { project: recordProject, clock: true });
            const lines = linesOf(recordFile);
            lines.splice(2, 0, '{"kind":"log","mess');
            const damaged = recordEditedTo(lines);
            const error = errorFrom(() => acceptanceReport(damaged));

            expect(error.message, 'The error should name the path and the line number').to.equal(`Execution record "${damaged}" line 3 could not be parsed`);
            expect(error.cause, 'The cause should be the parser\'s own error').to.be.an.instanceOf(SyntaxError);
        });
    });
});
