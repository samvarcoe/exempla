import * as path from 'node:path';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf, verdictFor } from '../../support/common.ts';

describe('Configuration by Convention', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/configuration/default';
    const situations = 'core/tests/acceptance/fixtures/configuration';

    const configurationsDir = 'configurations';

    const validatedFixture = 'tests/validated.spec.ts';

    describe('The configuration file is found by convention', () => {
        it('No configuration file', async () => {
            const project = `${situations}/no-configuration-file`;

            const error = await rejectionOf(runTests({
                project,
                tests: ['tests/bound.spec.ts'],
            }));

            expect(error, 'A working directory with no conventional file should fail the run when the entry point loads, naming the names looked for and the directory')
                .to.have.property('message').to.include(`No configuration file found: looked for exempla.config.ts, exempla.config.js and exempla.config.mjs in ${path.resolve(project)}`);
        });

        describe('Configuration file in the working directory', () => {
            const rows: Array<{ name: string; situation: string }> = [
                { name: 'exempla.config.ts', situation: 'conventional-ts' },
                { name: 'exempla.config.js', situation: 'conventional-js' },
                { name: 'exempla.config.mjs', situation: 'conventional-mjs' },
            ];

            rows.forEach(({ name, situation }) => {
                it(name, async () => {
                    const result = await runTests({
                        project: `${situations}/${situation}`,
                        tests: ['tests/bound.spec.ts'],
                    });

                    expect(verdictFor(result, `A scenario in the requirements set ${name} declares`)?.state, `The run should execute under the ${name} the working directory holds`)
                        .to.equal('passed');
                });
            });
        });

        describe('Several conventional files in the working directory', () => {
            const rows: Array<{ name: string; situation: string; first: string }> = [
                { name: 'exempla.config.ts, exempla.config.js and exempla.config.mjs', situation: 'several-conventional', first: 'exempla.config.ts' },
                { name: 'exempla.config.js and exempla.config.mjs', situation: 'several-conventional-js', first: 'exempla.config.js' },
            ];

            rows.forEach(({ name, situation, first }) => {
                it(name, async () => {
                    const result = await runTests({
                        project: `${situations}/${situation}`,
                        tests: ['tests/bound.spec.ts'],
                    });

                    expect(verdictFor(result, `A scenario in the requirements set ${first} declares`)?.state, `The run should execute under ${first}, the first conventional name present, not the files after it`)
                        .to.equal('passed');
                });
            });
        });

        describe('Configuration file named by EXEMPLA_CONFIG', () => {
            const namedByVariableProject = `${situations}/named-by-variable`;
            const namedFile = 'configurations/named.ts';

            const rows: Array<{ name: string; value: string }> = [
                { name: 'a relative path', value: namedFile },
                { name: 'an absolute path', value: path.resolve(namedByVariableProject, namedFile) },
            ];

            rows.forEach(({ name, value }) => {
                it(name, async () => {
                    const result = await runTests({
                        project: namedByVariableProject,
                        tests: ['tests/bound.spec.ts'],
                        env: { EXEMPLA_CONFIG: value },
                    });

                    expect(verdictFor(result, 'A scenario in the requirements set the named file declares')?.state, 'The run should execute under the file EXEMPLA_CONFIG names, not the conventional file beside it')
                        .to.equal('passed');
                });
            });
        });

        describe('EXEMPLA_CONFIG naming no file', () => {
            // The fixture root holds exempla.config.ts, which the run must not fall back to.
            const rows: Array<{ name: string; value: string }> = [
                { name: 'a path with no file at it', value: `${configurationsDir}/missing.ts` },
                { name: 'an empty value', value: '' },
            ];

            rows.forEach(({ name, value }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [validatedFixture],
                        env: { EXEMPLA_CONFIG: value },
                    }));

                    expect(error, 'EXEMPLA_CONFIG naming no file should fail the run rather than fall back to the conventional file, naming the value and where it resolved')
                        .to.have.property('message').to.include(`EXEMPLA_CONFIG names no file: "${value}" resolved to ${path.resolve(defaultProject, value)}`);
                });
            });
        });
    });

    describe('The configuration is the file\'s default export', () => {
        it('Configuration computed as the file evaluates', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/computed.spec.ts'],
                env: { EXEMPLA_CONFIG: `${configurationsDir}/computed.ts`, SELECTED_TAG: 'second' },
            });

            expect(result.evidence.map((t) => t.name), 'The run should execute under the tag expression the file computed from the environment')
                .to.deep.equal(['Second scenario']);
        });

        it('Configuration file holding on a top-level await', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/awaited.spec.ts'],
                env: { EXEMPLA_CONFIG: `${configurationsDir}/awaited.ts` },
            });

            expect(result.evidence.map((t) => t.name), 'The run should execute under the configuration the file exported once its await settled')
                .to.deep.equal(['Awaited scenario']);
        });

        it('Configuration file that throws while evaluating', async () => {
            const configurationFile = `${configurationsDir}/throwing.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A configuration file that throws should fail the run when the entry point loads with the file\'s own error')
                .to.have.property('message').to.include('The configuration file threw as it evaluated');
            expect(error, 'The failure should name the configuration file the error came from')
                .to.have.property('message').to.include(configurationFile);
        });

        describe('Default export that is not an object', () => {
            const rows: Array<{ name: string; configurationFile: string }> = [
                { name: 'no default export', configurationFile: `${configurationsDir}/no-default-export.ts` },
                { name: 'a null default export', configurationFile: `${configurationsDir}/default-null.ts` },
                { name: 'a string default export', configurationFile: `${configurationsDir}/default-string.ts` },
                { name: 'a function default export', configurationFile: `${configurationsDir}/default-function.ts` },
            ];

            rows.forEach(({ name, configurationFile }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [validatedFixture],
                        env: { EXEMPLA_CONFIG: configurationFile },
                    }));

                    expect(error, 'A configuration file whose default export is not an object should fail the run when the entry point loads, naming the file')
                        .to.have.property('message').to.include(`Configuration file must export a configuration object as its default export [${configurationFile}]`);
                });
            });
        });
    });
});
