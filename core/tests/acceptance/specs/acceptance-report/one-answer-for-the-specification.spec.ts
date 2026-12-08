import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { acceptanceReport } from '../../../../src/index.ts';
import { rejectionOf } from '../../support/common.ts';
import { examplesOf, featureNamed, parameterisedNamed, ruleNamed, scenarioNamed } from '../../support/report.ts';
import type { AcceptanceReport } from '../../../../src/index.ts';

describe('Acceptance Report - One Answer for the Specification', () => {
    const fixturesDir = 'core/tests/acceptance/fixtures/acceptance-report';
    const defaultProject = `${fixturesDir}/default`;

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const reportOf = async (tests: string[], { project = defaultProject, env = {} }: { project?: string; env?: Record<string, string> } = {}): Promise<AcceptanceReport> => {
        await runTests({
            project,
            tests,
            env: { EXECUTION_RECORD_FILE: recordFile, ...env },
        });

        return acceptanceReport(recordFile);
    };

    describe('Entries that group claims read the most severe status among them', () => {
        describe('Feature with scenarios of adjacent severity', () => {
            type Row = { name: string; fixture: string; feature: string; scenarios: Record<string, string> };

            const rows: Row[] = [
                { name: 'failed', fixture: 'failed-beside-inconclusive', feature: 'Failed Beside Inconclusive', scenarios: { 'Failing scenario': 'failed', 'Timing out scenario': 'inconclusive' } },
                { name: 'inconclusive', fixture: 'inconclusive-beside-unstable', feature: 'Inconclusive Beside Unstable', scenarios: { 'Failing then passing scenario': 'unstable', 'Timing out scenario': 'inconclusive' } },
                { name: 'unstable', fixture: 'unstable-beside-blocked', feature: 'Unstable Beside Blocked', scenarios: { 'Failing then passing scenario': 'unstable', 'Blocked scenario': 'blocked' } },
                { name: 'blocked', fixture: 'blocked-beside-passed', feature: 'Blocked Beside Passed', scenarios: { 'Passing scenario': 'passed', 'Blocked scenario': 'blocked' } },
            ];

            rows.forEach(({ name, fixture, feature: featureName, scenarios }) => {
                it(name, async () => {
                    const feature = featureNamed(await reportOf([`tests/${fixture}.spec.ts`], { project: 'core/tests/acceptance/fixtures/acceptance-report/adjacent-severity' }), featureName);

                    expect(Object.fromEntries(Object.keys(scenarios).map((scenario) => [scenario, scenarioNamed(feature, scenario).status])), 'The feature\'s scenario entries should read one status and a less severe one').to.deep.equal(scenarios);
                    expect(feature.status, `The feature entry's status should be the more severe of its scenarios' statuses, ${name}`).to.equal(name);
                });
            });
        });

        it('Rule with scenarios of different statuses', async () => {
            const rule = ruleNamed(featureNamed(await reportOf(['tests/rule-roll-up.spec.ts']), 'Acceptance Report Rule Roll-Up'), 'A rule of mixed statuses');

            expect(['Passing scenario', 'Blocked scenario', 'Skipped scenario'].map((scenario) => scenarioNamed(rule, scenario).status), 'The rule\'s scenario entries should read different statuses').to.deep.equal(['passed', 'blocked', 'skipped']);
            expect(rule.status, 'The rule entry\'s status should be the most severe of its scenarios\' statuses').to.equal('blocked');
        });

        it('Feature with scenarios inside and outside a rule', async () => {
            const feature = featureNamed(await reportOf(['tests/inside-and-outside-a-rule.spec.ts']), 'Acceptance Report Inside And Outside A Rule');

            expect(scenarioNamed(feature, 'Passing scenario outside the rule').status, 'The scenario entry outside the rule').to.equal('passed');
            expect(ruleNamed(feature, 'A failing rule').status, 'The rule entry').to.equal('failed');
            expect(feature.status, 'The feature entry\'s status should be the more severe of the rule\'s and the scenario\'s').to.equal('failed');
        });

        it('Parameterised scenario with a failing and a passing example', async () => {
            const scenario = parameterisedNamed(featureNamed(await reportOf(['tests/parameterised-roll-up.spec.ts']), 'Acceptance Report Parameterised Roll-Up'), 'A parameterised scenario');

            expect(examplesOf(scenario).map((example) => example.status), 'One example entry should pass and the other fail').to.deep.equal(['passed', 'failed']);
            expect(scenario.status, 'The scenario entry\'s status should be the most severe of its examples\' statuses').to.equal('failed');
        });

        it('Parameterised scenario with examples across Examples sections', async () => {
            const scenario = parameterisedNamed(featureNamed(await reportOf(['tests/parameterised-sections-roll-up.spec.ts']), 'Acceptance Report Parameterised Sections Roll-Up'), 'A parameterised scenario');

            expect(scenario.examples.map((section) => section.examples.map((example) => example.status)), 'The first Examples section should hold only passing example entries, and the second a failing one beside a passing one').to.deep.equal([
                ['passed', 'passed'],
                ['passed', 'failed'],
            ]);
            expect(scenario.status, 'The scenario entry\'s status should be the most severe of its examples\' statuses, across every Examples section').to.equal('failed');
        });

        it('Run with features of different statuses', async () => {
            const report = await reportOf(['tests/passing-beside-skipped.spec.ts', 'tests/parameterised-roll-up.spec.ts']);

            expect(featureNamed(report, 'Acceptance Report Passing Beside Skipped').status, 'One run feature entry should read passed').to.equal('passed');
            expect(featureNamed(report, 'Acceptance Report Parameterised Roll-Up').status, 'Another run feature entry should read failed').to.equal('failed');
            expect(report.status, 'The report\'s status should be the most severe of its feature entries\' statuses').to.equal('failed');
        });
    });

    describe('Skipped, unbound and unimplemented scenarios never stop a pass', () => {
        describe('Passing scenario beside a skipped or unimplemented one', () => {
            type Row = { name: string; fixture: string; feature: string; other: string; status: string };

            const rows: Row[] = [
                { name: 'declares its precondition unmet', fixture: 'passing-beside-skipped', feature: 'Acceptance Report Passing Beside Skipped', other: 'Skipped scenario', status: 'skipped' },
                { name: 'has no matching test', fixture: 'passing-beside-unimplemented', feature: 'Acceptance Report Passing Beside Unimplemented', other: 'Unimplemented scenario', status: 'unimplemented' },
            ];

            rows.forEach(({ name, fixture, feature: featureName, other, status }) => {
                it(name, async () => {
                    const feature = featureNamed(await reportOf([`tests/${fixture}.spec.ts`]), featureName);

                    expect([scenarioNamed(feature, 'Passing scenario').status, scenarioNamed(feature, other).status], 'The feature should hold a passing scenario entry beside one that demonstrated nothing').to.deep.equal(['passed', status]);
                    expect(feature.status, 'The feature entry\'s status: a scenario that demonstrated nothing never stops a pass').to.equal('passed');
                });
            });
        });

        describe('Passing feature beside one that demonstrated nothing', () => {
            type Row = { name: string; project: string; tests: string[]; features: Record<string, string> };

            const rows: Row[] = [
                { name: 'whose every scenario is skipped', project: `${fixturesDir}/passing-feature-beside-skipped`, tests: ['tests/passing.spec.ts', 'tests/skipped.spec.ts'], features: { 'Passing Feature Beside Skipped Passing': 'passed', 'Passing Feature Beside Skipped Skipped': 'skipped' } },
                { name: 'whose test file the run does not load', project: `${fixturesDir}/passing-feature-beside-unbound`, tests: ['tests/passing.spec.ts'], features: { 'Passing Feature Beside Unbound Passing': 'passed', 'Passing Feature Beside Unbound Unbound': 'unbound' } },
                { name: 'with no test file', project: `${fixturesDir}/passing-feature-beside-unimplemented`, tests: ['tests/passing.spec.ts'], features: { 'Passing Feature Beside Unimplemented Passing': 'passed', 'Passing Feature Beside Unimplemented Unimplemented': 'unimplemented' } },
            ];

            rows.forEach(({ name, project, tests, features }) => {
                it(name, async () => {
                    const report = await reportOf(tests, { project });

                    expect(Object.fromEntries(report.features.map((feature) => [feature.name, feature.status])), 'The run should hold a passing feature entry beside one that demonstrated nothing').to.deep.equal(features);
                    expect(report.status, 'The report\'s status: a feature that demonstrated nothing never stops a pass').to.equal('passed');
                });
            });
        });
    });

    describe('Entries that demonstrated nothing never read passed', () => {
        it('Feature whose every scenario is skipped', async () => {
            const feature = featureNamed(await reportOf(['tests/all-skipped.spec.ts']), 'Acceptance Report All Skipped');

            expect(['First skipped scenario', 'Second skipped scenario'].map((scenario) => scenarioNamed(feature, scenario).status), 'Every scenario entry of the feature should read skipped').to.deep.equal(['skipped', 'skipped']);
            expect(feature.status, 'The feature entry\'s status').to.equal('skipped');
        });

        it('Feature whose test file the run does not load', async () => {
            const project = 'core/tests/acceptance/fixtures/requirements-set/default';

            expect(fs.existsSync(path.join(project, 'tests/relative-path.spec.ts')), 'The test set should hold a test file at the feature file\'s mirrored path').to.equal(true);
            expect(featureNamed(await reportOf(['tests/bound.spec.ts'], { project }), 'Requirements Set Relative Path').status, 'The feature entry\'s status').to.equal('unbound');
        });

        describe('Feature with no implemented scenario', () => {
            type Row = { name: string; project: string; fixture: string; feature: string };

            const rows: Row[] = [
                { name: 'a feature file whose test file implements none of its scenarios', project: 'core/tests/acceptance/fixtures/execution-record/default', fixture: 'tests/none-implemented.spec.ts', feature: 'Execution Record None Implemented' },
                { name: 'a well-formed feature file with no test file', project: 'core/tests/acceptance/fixtures/requirements-set/default', fixture: 'tests/bound.spec.ts', feature: 'Requirements Set No Test File' },
            ];

            rows.forEach(({ name, project, fixture, feature }) => {
                it(name, async () => {
                    expect(featureNamed(await reportOf([fixture], { project }), feature).status, 'The feature entry\'s status').to.equal('unimplemented');
                });
            });
        });
    });

    describe('Entries that demonstrated nothing read the status nearest a demonstration', () => {
        it('Feature with a skipped scenario and an unimplemented one', async () => {
            const feature = featureNamed(await reportOf(['tests/skipped-beside-unimplemented.spec.ts']), 'Acceptance Report Skipped Beside Unimplemented');

            expect([scenarioNamed(feature, 'Skipped scenario').status, scenarioNamed(feature, 'Unimplemented scenario').status], 'The feature\'s scenario entries').to.deep.equal(['skipped', 'unimplemented']);
            expect(feature.status, 'The feature entry\'s status').to.equal('skipped');
        });

        describe('Run whose features demonstrated nothing', () => {
            type Row = { name: string; project: string; launch: (project: string) => Promise<unknown>; features: Record<string, string> };

            const rows: Row[] = [
                {
                    name: 'skipped',
                    project: `${fixturesDir}/skipped-feature-beside-unbound`,
                    launch: (project) => runTests({ project, tests: ['tests/skipped.spec.ts'], env: { EXECUTION_RECORD_FILE: recordFile } }),
                    features: { 'Skipped Feature Beside Unbound Skipped': 'skipped', 'Skipped Feature Beside Unbound Unbound': 'unbound' },
                },
                {
                    // The run loads only the unbound feature's test file, which throws as it loads, so it binds nothing.
                    name: 'unbound',
                    project: `${fixturesDir}/unbound-feature-beside-unimplemented`,
                    launch: (project) => rejectionOf(runTests({ project, tests: ['tests/unbound.spec.ts'], env: { EXECUTION_RECORD_FILE: recordFile } })),
                    features: { 'Unbound Feature Beside Unimplemented Unbound': 'unbound', 'Unbound Feature Beside Unimplemented Unimplemented': 'unimplemented' },
                },
            ];

            rows.forEach(({ name, project, launch, features }) => {
                it(name, async () => {
                    await launch(project);
                    const report = acceptanceReport(recordFile);

                    expect(Object.fromEntries(report.features.map((feature) => [feature.name, feature.status])), 'The run should hold two features, one nearer a demonstration than the other').to.deep.equal(features);
                    expect(report.status, 'The report\'s status should be the status nearest a demonstration').to.equal(name);
                });
            });
        });
    });
});
