import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { readStream, registrationOf, registrationsOf, runEventIn, snapshotFeatureNamed } from '../../support/stream.ts';
import type { EventOfKind } from '../../support/stream.ts';
import { evidenceOfRunAdmittingNothing } from '../../support/common.ts';

describe('Execution Record - Requirements Snapshot', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/execution-record/default';

    const configurations = 'configurations';

    const requirementsSetProject = 'core/tests/acceptance/fixtures/requirements-set/default';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const runEventFor = async (fixture: string, { project = defaultProject, env = {} }: { project?: string; env?: Record<string, string> } = {}): Promise<EventOfKind<'run'>> => {
        await runTests({
            project,
            tests: [fixture],
            env: { EXECUTION_RECORD_FILE: reportFile, ...env },
        });

        return runEventIn(readStream(reportFile));
    };

    describe('The snapshot is on the record before any test executes', () => {
        it('Run event opens the record', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/configured.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const events = readStream(reportFile);
            expect(events[0]?.kind, 'The first event of the stream should be the run event').to.equal('run');

            const run = runEventIn(events);
            expect(run.snapshot.map((feature) => feature.name), 'The run event should carry the snapshot, holding the bound feature among the requirements set').to.include('Configured Reporting');
        });
    });

    describe('Every admitted feature file is in the snapshot, whether or not a test binds it', () => {
        it('Feature file a test binds', async () => {
            const run = await runEventFor('tests/bound.spec.ts', { project: requirementsSetProject });
            const feature = snapshotFeatureNamed(run, 'Requirements Set Bound');

            expect(feature.scenarios.map((scenario) => scenario.name), 'The snapshot should hold the bound feature with every scenario').to.deep.equal(['A bound scenario']);
            expect(feature.mirroredPath, 'The feature should record its mirrored path').to.equal('bound');
        });

        it('Feature file with no test file', async () => {
            const run = await runEventFor('tests/bound.spec.ts', { project: requirementsSetProject });
            const feature = snapshotFeatureNamed(run, 'Requirements Set No Test File');

            expect(feature.scenarios.map((scenario) => scenario.name), 'The snapshot should hold the feature with no test file with every scenario').to.deep.equal(['A scenario with no test file']);
            expect(feature.mirroredPath, 'The feature should record its mirrored path').to.equal('no-test-file');
        });

        it('Feature files in path order', async () => {
            const run = await runEventFor('tests/bound.spec.ts', { project: requirementsSetProject, env: { REQUIREMENTS: 'requirements/**/*.feature' } });

            // The walk yields a directory's files before its subdirectories', in no promised order, so find order is not path order.
            // path-order-suffixed.feature sorts before path-order.feature, though their mirrored paths sort the other way round.
            expect(run.snapshot.map((feature) => feature.mirroredPath), 'The snapshot should hold the features in the order of their file paths, whatever order the glob yielded them in').to.deep.equal([
                'absolute-path',
                'alpha/alpha',
                'beta/beta',
                'bound',
                'no-test-file',
                'path-order-suffixed',
                'path-order',
                'relative-path',
                'unmatched-suffix',
            ]);
        });

        it('Feature structure in file order', async () => {
            const run = await runEventFor('tests/out-of-order.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Out Of Order');

            expect(feature.scenarios.map((scenario) => scenario.name), 'The snapshot feature should hold its top-level scenarios in the feature file\'s order, unimplemented and parameterised included').to.deep.equal([
                'First scenario',
                'Unimplemented scenario',
                'Second scenario',
                'A parameterised scenario',
            ]);
            expect(feature.rules.map((rule) => rule.name), 'The rules should follow the feature file\'s order').to.deep.equal(['First rule', 'Second rule']);
            expect(feature.rules[0].scenarios.map((scenario) => scenario.name), 'Each rule should hold its scenarios in the feature file\'s order').to.deep.equal(['First rule scenario', 'Second rule scenario']);
            expect(feature.scenarios[3].examples?.map((section) => ({ name: section.name, rows: section.rows.map((row) => row.name) })), 'The parameterised scenario should hold its Examples sections in the feature file\'s order, each holding its rows in the table\'s row order').to.deep.equal([
                { name: 'First section', rows: ['first example', 'second example'] },
                { name: 'Second section', rows: ['third example', 'fourth example'] },
            ]);
            expect(feature.scenarios[0], 'A plain scenario should hold no Examples sections, rather than an empty list').to.not.have.property('examples');
        });
    });

    describe('Features record whether the test set holds their test file', () => {
        it('Test file the run binds', async () => {
            const run = await runEventFor('tests/bound.spec.ts', { project: requirementsSetProject });

            expect(registrationOf(readStream(reportFile), 'Requirements Set Bound').failure, 'The run should bind the feature\'s test file').to.equal(null);
            expect(snapshotFeatureNamed(run, 'Requirements Set Bound').hasTestFile, 'The snapshot feature should record that its test file exists').to.equal(true);
        });

        it('Test file the run does not load', async () => {
            expect(fs.existsSync(path.join(requirementsSetProject, 'tests/relative-path.spec.ts')), 'The test set should hold a test file at the feature file\'s mirrored path').to.equal(true);

            const run = await runEventFor('tests/bound.spec.ts', { project: requirementsSetProject });

            expect(registrationsOf(readStream(reportFile), 'Requirements Set Relative Path'), 'The run, narrowed to another test file, should not bind the feature\'s test file').to.deep.equal([]);
            expect(snapshotFeatureNamed(run, 'Requirements Set Relative Path').hasTestFile, 'The snapshot feature should record that its test file exists, though the run did not load it').to.equal(true);
        });

        describe('No test file at the mirrored path', () => {
            type Row = { name: string; feature: string; mirroredPath: string; atMirroredPath: string[] };

            const rows: Row[] = [
                { name: 'nothing', feature: 'Requirements Set No Test File', mirroredPath: 'no-test-file', atMirroredPath: [] },
                { name: 'a file whose suffix the test declaration does not match', feature: 'Requirements Set Unmatched Suffix', mirroredPath: 'unmatched-suffix', atMirroredPath: ['unmatched-suffix.test.ts'] },
            ];

            rows.forEach(({ name, feature, mirroredPath, atMirroredPath }) => {
                it(name, async () => {
                    const files = fs.readdirSync(path.join(requirementsSetProject, 'tests')).filter((file) => file.startsWith(`${mirroredPath}.`));

                    expect(files, 'What sits at the mirrored path below the test root').to.deep.equal(atMirroredPath);

                    const run = await runEventFor('tests/bound.spec.ts', { project: requirementsSetProject });

                    expect(snapshotFeatureNamed(run, feature).hasTestFile, 'The snapshot feature should record that it has no test file').to.equal(false);
                });
            });
        });
    });

    describe('Gherkin content is carried as written', () => {
        it('Element keywords', async () => {
            const run = await runEventFor('tests/element-keywords.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Element Keywords');
            const [rule] = feature.rules;
            const [template] = feature.scenarios.filter((scenario) => scenario.examples);

            expect(feature.keyword, 'The snapshot feature should record its keyword as written').to.equal('Business Need');
            expect(rule.keyword, 'The rule should record its keyword as written').to.equal('Rule');
            expect([feature.background?.keyword, rule.background?.keyword], 'The feature\'s and the rule\'s Backgrounds should record their keyword as written').to.deep.equal(['Background', 'Background']);
            expect([...feature.scenarios, ...rule.scenarios].map((scenario) => scenario.keyword), 'Each scenario should record its keyword as written, never normalised to Scenario').to.deep.equal(['Example', 'Scenario Template', 'Scenario Outline']);
            expect([template, rule.scenarios[0]].map((scenario) => scenario.examples?.map((section) => section.keyword)), 'Each Examples section should record its keyword as written, never normalised to Examples').to.deep.equal([['Scenarios'], ['Examples']]);
        });

        it('Scenario steps', async () => {
            const run = await runEventFor('tests/steps.spec.ts');
            const { steps } = snapshotFeatureNamed(run, 'Reporting Steps').scenarios[0];

            expect(steps, 'The snapshot scenario should carry the steps in order, each recording its keyword and text as written and nothing more').to.deep.equal([
                { keyword: 'Given', text: 'a precondition holds' },
                { keyword: 'When', text: 'the user performs the action' },
                { keyword: 'Then', text: 'the primary outcome is observed' },
                { keyword: 'And', text: 'a secondary outcome is observed' },
                { keyword: 'But', text: 'an excluded outcome is not observed' },
            ]);

            for (const step of steps) {
                expect(step.keyword, `Step keyword for "${step.text}" should carry no trailing whitespace`).to.equal(step.keyword.trim());
            }

            expect(steps.filter((step) => 'docString' in step || 'dataTable' in step), 'No step should carry a doc string or a data table').to.deep.equal([]);
        });

        it('Steps with And and But keywords', async () => {
            const run = await runEventFor('tests/steps.spec.ts');
            const { steps } = snapshotFeatureNamed(run, 'Reporting Steps').scenarios[0];

            expect(steps[3].keyword, 'The And keyword should not be normalised to the semantic keyword it continues').to.equal('And');
            expect(steps[4].keyword, 'The But keyword should not be normalised to the semantic keyword it continues').to.equal('But');
        });

        it('Step with a doc string', async () => {
            const run = await runEventFor('tests/step-arguments.spec.ts');
            const { docString } = snapshotFeatureNamed(run, 'Reporting Step Arguments').scenarios[0].steps[2];

            expect(docString?.content, 'The step should record the doc string\'s content as written, its relative indentation kept').to.equal('Welcome back\n  to your account');
            expect(docString?.mediaType, 'The step should record the doc string\'s media type as written').to.equal('text/plain');
        });

        it('Doc string without a media type', async () => {
            const run = await runEventFor('tests/step-arguments.spec.ts');
            const { docString } = snapshotFeatureNamed(run, 'Reporting Step Arguments').scenarios[1].steps[0];

            expect(docString?.content, 'The step should record the doc string\'s content as written').to.equal('Welcome back');
            expect(docString?.mediaType, 'A doc string that declares no media type should record a null media type').to.equal(null);
        });

        it('Step with a data table', async () => {
            const run = await runEventFor('tests/step-arguments.spec.ts');
            const { dataTable } = snapshotFeatureNamed(run, 'Reporting Step Arguments').scenarios[0].steps[0];

            expect(dataTable, 'The step should record the data table\'s rows in order, each row\'s cells in order, its first row among them rather than set apart as a header').to.deep.equal([
                ['email', 'role'],
                ['ada@example.com', 'admin'],
                ['bob@example.com', 'viewer'],
            ]);
        });

        it('Parameterised scenario steps', async () => {
            const run = await runEventFor('tests/parameterised-steps.spec.ts');
            const { steps } = snapshotFeatureNamed(run, 'Reporting Parameterised Steps').scenarios[0];

            expect(steps.map(({ keyword, text }) => ({ keyword, text })), 'The snapshot scenario should carry the steps with their placeholders intact, never expanded with example values').to.deep.equal([
                { keyword: 'Given', text: 'the user has entered <an invalid value>' },
                { keyword: 'And', text: 'the form holds these fields:' },
                { keyword: 'When', text: 'the user submits the form' },
                { keyword: 'Then', text: 'the value is rejected' },
                { keyword: 'And', text: 'the user is told:' },
            ]);
            expect(steps[1].dataTable, 'The data table\'s cells should carry their placeholders intact').to.deep.equal([
                ['field', 'value'],
                ['name', '<an invalid value>'],
            ]);
            expect(steps[4].docString?.content, 'The doc string\'s content should carry its placeholders intact').to.equal('Enter a valid value in place of <an invalid value>');
        });

        it('Examples sections', async () => {
            const run = await runEventFor('tests/examples-sections.spec.ts');
            const { examples = [] } = snapshotFeatureNamed(run, 'Reporting Examples Sections').scenarios[0];

            expect(examples.map((section) => section.name), 'The snapshot scenario should carry both Examples sections in the feature file\'s order: the first with its name as written, the second with an empty name').to.deep.equal(['Links past their time', '']);
            expect(examples.map((section) => section.header), 'Each section should record its table\'s header').to.deep.equal([
                ['a refused link', 'age'],
                ['a refused link', 'uses'],
            ]);
            expect(examples.map((section) => section.rows), 'Each section should record its rows in the table\'s order, each row its name and every cell in order, its name\'s cell included').to.deep.equal([
                [
                    { name: 'expired', cells: ['expired', '25 hours'] },
                    { name: 'long expired', cells: ['long expired', '30 days'] },
                ],
                [
                    { name: 'used once', cells: ['used once', '1'] },
                ],
            ]);
        });

        it('Tagged elements', async () => {
            const run = await runEventFor('tests/tagged.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Tagged');

            expect(feature.tags, 'The snapshot feature should carry the feature\'s tags').to.deep.equal(['@feature-tag']);
            expect(feature.rules[0].tags, 'The rule should carry the rule\'s tags').to.deep.equal(['@rule-tag']);
            expect(feature.rules[0].scenarios[0].tags, 'The scenario should carry only its own tags: the rule and feature tags are not cascaded').to.deep.equal(['@scenario-tag']);
            expect(feature.rules[0].scenarios[0].examples?.[0].tags, 'The Examples section should carry only its own tags: the scenario, rule and feature tags are not cascaded').to.deep.equal(['@examples-tag']);
        });

        it('Described elements', async () => {
            const run = await runEventFor('tests/described.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Described');

            expect(feature.description, 'The snapshot feature should carry the multi-line description with the common leading indentation removed and relative indentation preserved').to.equal(
                'User Story: As a report consumer, I want descriptions carried in the report\n  - so that derived reports can render them without reading the feature file',
            );
            expect(feature.rules[0].description, 'The rule should carry its description as written, without its leading indentation').to.equal('A rule description line.');
            expect(feature.scenarios[0].description, 'The scenario should carry its description as written, without its leading indentation').to.equal('A scenario description line.');
            expect(feature.scenarios[0].examples?.[0].description, 'The Examples section should carry its description as written, without its leading indentation').to.equal('An Examples description line.');
        });

        it('Elements without tags or descriptions', async () => {
            const run = await runEventFor('tests/bare.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Bare');
            const rule = feature.rules[0];
            const section = feature.scenarios[1].examples?.[0];

            expect([feature.tags, rule.tags, ...feature.scenarios.map((scenario) => scenario.tags), rule.scenarios[0].tags, section?.tags], 'The feature, its rule, its scenarios and the Examples section should carry empty tags').to.deep.equal([[], [], [], [], [], []]);
            expect([feature.description, rule.description, ...feature.scenarios.map((scenario) => scenario.description), rule.scenarios[0].description, section?.description], 'The feature, its rule, its scenarios and the Examples section should carry empty descriptions').to.deep.equal(['', '', '', '', '', '']);
        });

        it('Feature with a Background', async () => {
            const run = await runEventFor('tests/feature-background.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Feature Background');

            expect(feature.background?.name, 'The snapshot feature should carry the Background\'s name as written').to.equal('Environment prepared');
            expect(feature.background?.description, 'The snapshot feature should carry the Background\'s description without its common leading indentation').to.equal('A background description line\n  with extra relative indentation');
            expect(feature.background?.steps, 'The snapshot feature should carry the Background\'s steps in order, as written').to.deep.equal([
                { keyword: 'Given', text: 'the service is running' },
                { keyword: 'And', text: 'the database is empty' },
            ]);
            expect(feature.rules[0], 'No rule should carry the feature Background\'s content').to.not.have.property('background');
            expect(feature.scenarios[0], 'No scenario should carry the feature Background\'s content').to.not.have.property('background');
            expect(feature.rules[0].scenarios[0], 'No rule scenario should carry the feature Background\'s content').to.not.have.property('background');
        });

        it('Rule with a Background', async () => {
            const run = await runEventFor('tests/rule-background.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting Rule Background');
            const rule = feature.rules[0];

            expect(rule.background?.name, 'The snapshot rule should carry the Background\'s name as written').to.equal('Strict validation enabled');
            expect(rule.background?.description, 'The snapshot rule should carry the Background\'s description as written').to.equal('A rule background description line');
            expect(rule.background?.steps, 'The snapshot rule should carry the Background\'s steps in order, as written').to.deep.equal([
                { keyword: 'Given', text: 'strict validation is enabled' },
                { keyword: 'And', text: 'the audit log is empty' },
            ]);
            expect(feature, 'The feature should not carry the rule Background\'s content').to.not.have.property('background');
            expect(feature.scenarios[0], 'No scenario should carry the rule Background\'s content').to.not.have.property('background');
            expect(rule.scenarios[0], 'No rule scenario should carry the rule Background\'s content').to.not.have.property('background');
        });

        it('Elements without Backgrounds', async () => {
            const run = await runEventFor('tests/no-backgrounds.spec.ts');
            const feature = snapshotFeatureNamed(run, 'Reporting No Backgrounds');

            expect(feature, 'A feature without a declared Background should carry no Background content').to.not.have.property('background');
            expect(feature.rules[0], 'A rule without a declared Background should carry no Background content').to.not.have.property('background');
        });
    });

    describe('The tag filter shapes the snapshot as it shapes the run', () => {
        it('Implemented scenario excluded by the tag expression', async () => {
            const run = await runEventFor('tests/tag-excluded.spec.ts', { env: { TAG_EXPRESSION: 'not @filtered' } });

            expect(snapshotFeatureNamed(run, 'Reporting Tag Excluded').scenarios.map((scenario) => scenario.name), 'The snapshot feature should not hold the excluded implemented scenario').to.not.include('Filtered implemented scenario');
        });

        it('Unimplemented scenario excluded by the tag expression', async () => {
            const run = await runEventFor('tests/tag-excluded.spec.ts', { env: { TAG_EXPRESSION: 'not @filtered' } });

            expect(snapshotFeatureNamed(run, 'Reporting Tag Excluded').scenarios.map((scenario) => scenario.name), 'The snapshot feature should not hold the excluded unimplemented scenario').to.not.include('Filtered unimplemented scenario');
        });

        it('Rule with all scenarios excluded by the tag expression', async () => {
            const run = await runEventFor('tests/excluded-rule.spec.ts', { env: { TAG_EXPRESSION: 'not @excluded' } });
            const feature = snapshotFeatureNamed(run, 'Reporting Excluded Rule');

            expect(feature.scenarios.map((scenario) => scenario.name), 'The admitted top-level scenario should keep the feature in the snapshot').to.deep.equal(['Anchor scenario']);
            expect(feature.rules, 'A rule whose scenarios are all excluded should be omitted from the snapshot feature').to.deep.equal([]);
        });

        it('Feature with every scenario excluded by the tag expression', async () => {
            await evidenceOfRunAdmittingNothing({
                project: defaultProject,
                tests: ['tests/all-excluded.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TAG_EXPRESSION: 'not @excluded' },
            });

            const run = runEventIn(readStream(reportFile));

            expect(run.snapshot.map((feature) => feature.name), 'A feature whose scenarios are all excluded should be omitted from the snapshot whole').to.not.include('Execution Record All Excluded');
        });

        it('Snapshot and binding event under one tag expression', async () => {
            const feature = 'Execution Record Mixed Selection';

            await runTests({
                project: defaultProject,
                tests: ['tests/mixed-selection.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TAG_EXPRESSION: 'not @filtered' },
            });

            const events = readStream(reportFile);
            const snapshotScenarios = snapshotFeatureNamed(runEventIn(events), feature).scenarios.map((scenario) => scenario.name);
            const { bound, unimplemented } = registrationOf(events, feature);
            const registered = [...bound, ...unimplemented].map((scenario) => scenario.scenario);

            expect(snapshotScenarios, 'The snapshot should admit exactly the scenarios the expression selects').to.deep.equal(['Included implemented scenario', 'Included unimplemented scenario']);
            expect(registered.sort(), 'The union of the binding event\'s bound and unimplemented sets should be exactly the snapshot feature\'s scenarios').to.deep.equal([...snapshotScenarios].sort());
        });
    });

    describe('The run event carries the tag expression as configured', () => {
        it('No tag expression configured', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/fresh-run.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            expect(runEventIn(readStream(reportFile)).tagExpression, 'The run event should record an empty tag expression when none is configured').to.equal('');
        });

        it('Tag expression configured', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/configured.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TAG_EXPRESSION: '@report' },
            });

            expect(runEventIn(readStream(reportFile)).tagExpression, 'The run event should record the tag expression as configured').to.equal('@report');
        });
    });

    describe('The run event carries the metadata as declared', () => {
        it('No metadata configured', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/fresh-run.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            expect(runEventIn(readStream(reportFile)).metadata, 'The run event should record empty metadata when none is declared').to.deep.equal({});
        });

        it('Metadata with nested structure', async () => {
            const metadata = {
                environment: 'staging',
                runType: 'smoke',
                browser: { name: 'chrome', channel: 'beta' },
                platforms: ['macos', 'linux'],
                licensed: true,
                shard: 2,
                gateway: null,
            };

            await runTests({
                project: defaultProject,
                tests: ['tests/metadata-nested.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, EXEMPLA_CONFIG: `${configurations}/metadata-nested.ts` },
            });

            expect(runEventIn(readStream(reportFile)).metadata, 'The run event should carry the metadata exactly as declared').to.deep.equal(metadata);
        });

        it('Metadata containing a value with its own JSON form', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/metadata-json-form.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, EXEMPLA_CONFIG: `${configurations}/metadata-json-form.ts` },
            });

            expect(runEventIn(readStream(reportFile)).metadata, 'A value defining its own JSON form should be recorded in that form')
                .to.deep.equal({ startedAt: '2026-08-03T09:30:00.000Z' });
        });

        it('Metadata containing an Error', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/metadata-error.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, EXEMPLA_CONFIG: `${configurations}/metadata-error.ts` },
            });

            const { failure } = runEventIn(readStream(reportFile)).metadata as { failure: Record<string, unknown> };

            expect(failure, 'The error\'s name and message in its place in the run event\'s metadata').to.deep.include({ name: 'Error', message: 'metadata-error-breadcrumb' });
            expect(failure, 'The error\'s stack trace in its place in the run event\'s metadata').to.have.property('stack').that.is.a('string').and.includes('metadata-error-breadcrumb');
            expect(failure, 'The cause\'s name and message in the recorded error\'s cause').to.have.property('cause').that.deep.includes({ name: 'TypeError', message: 'metadata-cause-breadcrumb' });
            expect(failure, 'The cause\'s stack trace in the recorded error\'s cause').to.have.nested.property('cause.stack').that.is.a('string').and.includes('metadata-cause-breadcrumb');
            expect(failure, 'The error\'s own enumerable properties in the recorded error').to.deep.include({ code: 'E_METADATA', status: 503 });
        });

        it('Metadata mutated after configuration', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/metadata-mutated.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, EXEMPLA_CONFIG: `${configurations}/metadata-mutated.ts` },
            });

            expect(runEventIn(readStream(reportFile)).metadata, 'The run event should carry the metadata as declared at configuration, not the later mutation')
                .to.deep.equal({ environment: 'staging' });
        });
    });
});
