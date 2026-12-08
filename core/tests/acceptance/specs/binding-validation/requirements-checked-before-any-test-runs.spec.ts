import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf, verdictFor } from '../../support/common.ts';

describe('Binding Validation - Requirements Checked Before Any Test Runs', () => {
    const requirementsSetDir = 'core/tests/acceptance/fixtures/requirements-set';
    const defaultProject = `${requirementsSetDir}/default`;

    const unreached = 'tests/unreached.spec.ts';

    const boundFixture = 'tests/bound.spec.ts';

    describe('Every run declares its specification', () => {
        it('Specification omitted', async () => {
            const configurationFile = 'configurations/specification-omitted.ts';

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [boundFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A configuration without a specification option should fail the run when the entry point loads, naming the configuration file')
                .to.have.property('message').to.include(`Configuration option "specification" is required [${configurationFile}]`);
        });

        it('Requirements declaration omitted', async () => {
            const configurationFile = 'configurations/requirements-omitted.ts';

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [boundFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A specification without a requirements declaration should fail the run when the entry point loads, naming the nested option and the configuration file')
                .to.have.property('message').to.include(`Configuration option "specification.requirements" is required [${configurationFile}]`);
        });

        it('Test declaration omitted', async () => {
            const configurationFile = 'configurations/tests-omitted.ts';

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [boundFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A specification without a test declaration should fail the run when the entry point loads, naming the nested option and the configuration file')
                .to.have.property('message').to.include(`Configuration option "specification.tests" is required [${configurationFile}]`);
        });

        it('Requirements declaration matching no feature file', async () => {
            const declaration = 'requirements/none/**/*.feature';

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [boundFixture],
                env: { REQUIREMENTS: declaration },
            }));

            expect(error, 'A requirements declaration matching no file should fail the run rather than open one with an empty requirements set')
                .to.have.property('message').to.include(`Configuration option "specification.requirements" matches no feature file: "${declaration}" [exempla.config.ts]`);
        });

        it('Test declaration matching no test file', async () => {
            const declaration = 'tests/none/**/*.spec.ts';

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [boundFixture],
                env: { TESTS: declaration },
            }));

            expect(error, 'A test declaration matching no file should fail the run rather than open one with an empty test set')
                .to.have.property('message').to.include(`Configuration option "specification.tests" matches no test file: "${declaration}" [exempla.config.ts]`);
        });

        it('Requirements declaration matching no scenario', async () => {
            const declaration = 'requirements/no-scenario/**/*.feature';

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [boundFixture],
                env: { REQUIREMENTS: declaration },
            }));

            expect(error, 'A requirements declaration whose feature files declare no scenario should fail the run rather than open one that can demonstrate nothing')
                .to.have.property('message').to.include(`Configuration option "specification.requirements" matches no scenario: "${declaration}" [exempla.config.ts]`);
        });
    });

    describe('Declarations name one root and one suffix', () => {
        describe('Declarations of the root and suffix shape', () => {
            const rows: Array<{ name: string; project: string; requirements: string; tests: string; fixture: string; scenario: string }> = [
                {
                    name: 'roots of several segments',
                    project: defaultProject,
                    requirements: 'requirements/alpha/**/*.feature',
                    tests: 'tests/alpha/**/*.spec.ts',
                    fixture: 'tests/alpha/alpha.spec.ts',
                    scenario: 'A scenario under the first directory',
                },
                {
                    name: 'a root both trees share',
                    project: `${requirementsSetDir}/shared-root`,
                    requirements: 'specification/**/*.feature',
                    tests: 'specification/**/*.spec.ts',
                    fixture: 'specification/shared.spec.ts',
                    scenario: 'A scenario under a root both trees share',
                },
                {
                    name: 'a requirements root outside the working directory',
                    project: `${requirementsSetDir}/external-root/project`,
                    requirements: '../requirements/**/*.feature',
                    tests: 'tests/**/*.spec.ts',
                    fixture: 'tests/external.spec.ts',
                    scenario: 'A scenario under a root outside the working directory',
                },
            ];

            rows.forEach(({ name, project, requirements, tests, fixture, scenario }) => {
                it(name, async () => {
                    const result = await runTests({
                        project,
                        tests: [fixture],
                        env: { REQUIREMENTS: requirements, TESTS: tests },
                    });

                    expect(verdictFor(result, scenario)?.state, 'Declarations of the root and suffix shape should open the run, and the file they pair should bind and run').to.equal('passed');
                });
            });
        });

        describe('Requirements declaration of another shape', () => {
            const rows: Array<{ name: string; declaration: string }> = [
                { name: 'an empty string', declaration: '' },
                { name: 'a glob with no root', declaration: '**/*.feature' },
                { name: 'a glob rooted at a ./ segment alone', declaration: './**/*.feature' },
                { name: 'a glob with no recursive segment', declaration: 'requirements/*.feature' },
                { name: 'a glob with a segment between its recursive segment and its suffix', declaration: 'requirements/**/alpha/*.feature' },
                { name: 'a glob with a segment after its suffix', declaration: 'requirements/**/*.feature/alpha' },
                { name: 'a glob with an empty suffix', declaration: 'requirements/**/*' },
                { name: 'a glob with a wildcard in its root', declaration: 'req*/**/*.feature' },
                { name: 'a glob with a single-character wildcard in its root', declaration: 'requirement?/**/*.feature' },
                { name: 'a glob with a character class in its root', declaration: '[r]equirements/**/*.feature' },
                { name: 'a glob with a brace group in its root', declaration: '{requirements,elsewhere}/**/*.feature' },
                { name: 'a glob with a parenthesis in its root', declaration: 'requirements(draft)/**/*.feature' },
                { name: 'a glob with a backslash in its root', declaration: 'require\\ments/**/*.feature' },
                { name: 'a glob with a wildcard in its suffix', declaration: 'requirements/**/*.feat*' },
                { name: 'a glob with a single-character wildcard in its suffix', declaration: 'requirements/**/*.featur?' },
                { name: 'a glob with a character class in its suffix', declaration: 'requirements/**/*.f[e]ature' },
                { name: 'a glob with a brace group in its suffix', declaration: 'requirements/**/*.{feature,gherkin}' },
                { name: 'a glob with a parenthesis in its suffix', declaration: 'requirements/**/*.@(feature)' },
                { name: 'a glob with a backslash in its suffix', declaration: 'requirements/**/*.fea\\ture' },
            ];

            rows.forEach(({ name, declaration }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [boundFixture],
                        env: { REQUIREMENTS: declaration },
                    }));

                    expect(error, 'A requirements declaration not of the root and suffix shape should fail the run when the entry point loads, naming the declaration')
                        .to.have.property('message').to.include(`Configuration option "specification.requirements" must take the shape "<root>/**/*<suffix>": "${declaration}" [exempla.config.ts]`);
                });
            });
        });

        describe('Test declaration of another shape', () => {
            const rows: Array<{ name: string; declaration: string }> = [
                { name: 'an empty string', declaration: '' },
                { name: 'a glob with no root', declaration: '**/*.spec.ts' },
                { name: 'a glob rooted at a ./ segment alone', declaration: './**/*.spec.ts' },
                { name: 'a glob with no recursive segment', declaration: 'tests/*.spec.ts' },
                { name: 'a glob with a segment between its recursive segment and its suffix', declaration: 'tests/**/alpha/*.spec.ts' },
                { name: 'a glob with a segment after its suffix', declaration: 'tests/**/*.spec.ts/alpha' },
                { name: 'a glob with an empty suffix', declaration: 'tests/**/*' },
                { name: 'a glob with a wildcard in its root', declaration: 'tes*/**/*.spec.ts' },
                { name: 'a glob with a single-character wildcard in its root', declaration: 'test?/**/*.spec.ts' },
                { name: 'a glob with a character class in its root', declaration: '[t]ests/**/*.spec.ts' },
                { name: 'a glob with a brace group in its root', declaration: '{tests,elsewhere}/**/*.spec.ts' },
                { name: 'a glob with a parenthesis in its root', declaration: 'tests(draft)/**/*.spec.ts' },
                { name: 'a glob with a backslash in its root', declaration: 'te\\sts/**/*.spec.ts' },
                { name: 'a glob with a wildcard in its suffix', declaration: 'tests/**/*.sp*c.ts' },
                { name: 'a glob with a single-character wildcard in its suffix', declaration: 'tests/**/*.sp?c.ts' },
                { name: 'a glob with a character class in its suffix', declaration: 'tests/**/*.sp[e]c.ts' },
                { name: 'a glob with a brace group in its suffix', declaration: 'tests/**/*.{spec,test}.ts' },
                { name: 'a glob with a parenthesis in its suffix', declaration: 'tests/**/*.@(spec).ts' },
                { name: 'a glob with a backslash in its suffix', declaration: 'tests/**/*.sp\\ec.ts' },
            ];

            rows.forEach(({ name, declaration }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [boundFixture],
                        env: { TESTS: declaration },
                    }));

                    expect(error, 'A test declaration not of the root and suffix shape should fail the run when the entry point loads, naming the declaration')
                        .to.have.property('message').to.include(`Configuration option "specification.tests" must take the shape "<root>/**/*<suffix>": "${declaration}" [exempla.config.ts]`);
                });
            });
        });
    });

    describe('Every feature file in the requirements set is validated when the run opens', () => {
        it('Directory matching the declaration', async () => {
            // requirements/directory.feature/ is a directory, matched by the project's requirements/**/*.feature.
            const result = await runTests({
                project: `${requirementsSetDir}/directory-match`,
                tests: [boundFixture],
            });

            expect(verdictFor(result, 'A bound scenario')?.state, 'The run should proceed past a directory the declaration matches').to.equal('passed');
        });

        it('File differing from the requirements suffix only in case', async () => {
            // requirements/malformed.FEATURE fails to parse. A case-insensitive walk matches it to requirements/**/*.feature.
            const result = await runTests({
                project: `${requirementsSetDir}/suffix-case`,
                tests: [boundFixture],
            });

            expect(verdictFor(result, 'A bound scenario')?.state, 'A file differing from the requirements suffix only in case is outside the requirements set, so it should not be read').to.equal('passed');
        });

        // The runner prints the thrown error with its cause chain, so the parser's own error is in the call's failure.
        describe('Feature file that fails to parse', () => {
            const rows: Array<{ name: string; situation: string; file: string; cause: string }> = [
                { name: 'malformed Gherkin syntax', situation: 'malformed-syntax', file: 'malformed.feature', cause: 'Failed to parse feature file' },
                { name: 'no feature definition', situation: 'no-feature-definition', file: 'no-feature.feature', cause: 'No feature found in file' },
            ];

            const previousRun = '{"kind":"run","feature":null,"rule":null,"scenario":null,"example":null,"executionId":null,"pid":1,"threadId":0,"timestamp":0,"version":1,"tagExpression":"@previous","metadata":{},"snapshot":[]}\n';

            let outputDir: string;
            let recordFile: string;

            beforeEach(() => {
                outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
                recordFile = path.join(outputDir, 'record.jsonl');
                fs.writeFileSync(recordFile, previousRun);
            });

            afterEach(() => {
                fs.rmSync(outputDir, { recursive: true, force: true });
            });

            rows.forEach(({ name, situation, file, cause }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: `${requirementsSetDir}/${situation}`,
                        tests: [unreached],
                        env: { EXECUTION_RECORD_FILE: recordFile },
                    }));

                    expect(error, 'A feature file that fails to parse should fail the run at configuration, naming the file')
                        .to.have.property('message').to.include(`Feature file "requirements/${file}" could not be parsed`);
                    expect(error, 'The error should carry the parser\'s own error as its cause')
                        .to.have.property('message').to.include(cause);
                    expect(fs.readFileSync(recordFile, 'utf8'), 'A requirements set that fails validation should open no run, leaving the previous run\'s events untouched')
                        .to.equal(previousRun);
                });
            });
        });

        it('Feature name declared in more than one file', async () => {
            const error = await rejectionOf(runTests({
                project: `${requirementsSetDir}/duplicate-name`,
                tests: [unreached],
            }));

            expect(error, 'Two feature files declaring one feature name should fail the run at configuration')
                .to.have.property('message').to.include('Feature "Requirements Set Duplicated" is declared in more than one file:');

            for (const file of ['first', 'second']) {
                expect(error, `The error should name ${file}.feature among the declaring files`)
                    .to.have.property('message').to.include(`"requirements/${file}.feature"`);
            }
        });
    });
});
