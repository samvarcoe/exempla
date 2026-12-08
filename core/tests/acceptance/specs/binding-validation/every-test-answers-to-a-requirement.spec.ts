import * as path from 'node:path';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import type { RunFailure } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf, verdictFor } from '../../support/common.ts';

describe('Binding Validation - Every Test Answers to a Requirement', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/binding-validation';
    const rulesProject = 'core/tests/acceptance/fixtures/rules';
    const requirementsSetProject = 'core/tests/acceptance/fixtures/requirements-set/default';
    const testSetProject = 'core/tests/acceptance/fixtures/test-set';
    const mirrorDir = 'core/tests/acceptance/fixtures/mirror';

    const testFileDir = 'tests';
    const testDeclaration = 'tests/**/*.spec.ts';

    describe('Test files in the test set need a feature file at their mirrored path', () => {
        it('Several test files with no feature file at their mirrored path', async () => {
            const failure = await rejectionOf(runTests({
                project: `${mirrorDir}/orphans`,
                tests: ['tests/bound.spec.ts'],
            })) as RunFailure;

            // The walk can meet tests/a/ after its sibling files, and tests/bound.spec.ts sorts between the orphans.
            expect(failure.message, 'The run should fail as it opens, naming every orphan in path order with the feature file each needs, and no file that has one')
                .to.include('Test files need a feature file at their mirrored path: tests/a/nested.spec.ts needs requirements/a/nested.feature, tests/b.spec.ts needs requirements/b.feature, tests/c.spec.ts needs requirements/c.feature');
            expect(failure.trace, 'No test should execute').to.deep.equal([]);
        });

        describe('Test file with no feature file at its mirrored path', () => {
            const rows: Array<{ name: string; project: string; fixture: string; orphan: string }> = [
                { name: 'a test file the runner loads', project: 'orphan', fixture: 'orphan', orphan: 'orphan' },
                { name: 'a test file the runner\'s selection excludes', project: 'orphan', fixture: 'bound', orphan: 'orphan' },
                { name: 'a test file that binds no feature file', project: 'orphan-binding-nothing', fixture: 'binding-nothing', orphan: 'binding-nothing' },
            ];

            rows.forEach(({ name, project, fixture, orphan }) => {
                it(name, async () => {
                    const failure = await rejectionOf(runTests({
                        project: `${mirrorDir}/${project}`,
                        tests: [`tests/${fixture}.spec.ts`],
                    })) as RunFailure;

                    expect(failure.message, 'The run should fail as it opens, naming the test file and the feature file it needs')
                        .to.include(`Test files need a feature file at their mirrored path: tests/${orphan}.spec.ts needs requirements/${orphan}.feature`);
                    expect(failure.trace, 'No test should execute').to.deep.equal([]);
                });
            });
        });
    });

    describe('Bindings come only from test files in the test set', () => {
        it('Test file in the test set', async () => {
            const result = await runTests({
                project: testSetProject,
                tests: ['tests/in-set.spec.ts'],
                env: { TESTS: testDeclaration },
            });

            expect(verdictFor(result, 'A scenario bound from the test set')?.state, 'A test file the test declaration matches should bind and run').to.equal('passed');
        });

        it('Test file outside the test set binding a path naming no file', async () => {
            const fixture = 'elsewhere/missing-feature.spec.ts';

            const failure = await rejectionOf(runTests({
                project: testSetProject,
                tests: [fixture],
                env: { TESTS: testDeclaration },
            })) as RunFailure;

            expect(failure.message, 'A test file outside the test set should be refused as such, before the path it binds is checked')
                .to.include(`Test file is not in the test set declared by the configuration file: "${testDeclaration}" [${fixture}]`);
            expect(failure.trace, 'No test should execute').to.deep.equal([]);
        });

        it('Test file outside the test set binding no feature file', async () => {
            const result = await runTests({
                project: testSetProject,
                tests: ['elsewhere/native.spec.ts'],
                env: { TESTS: testDeclaration },
            });

            expect(verdictFor(result, 'A test outside the specification')?.state, 'A test file outside the test set that binds nothing should load and run its tests').to.equal('passed');
        });

        describe('Test declaration carrying a ./ segment', () => {
            const rows: Array<{ name: string; declaration: string }> = [
                { name: 'leading the pattern', declaration: './tests/**/*.spec.ts' },
                { name: 'following a separator', declaration: 'tests/./**/*.spec.ts' },
            ];

            rows.forEach(({ name, declaration }) => {
                it(name, async () => {
                    const result = await runTests({
                        project: testSetProject,
                        tests: ['tests/in-set.spec.ts'],
                        env: { TESTS: declaration },
                    });

                    expect(verdictFor(result, 'A scenario bound from the test set')?.state, 'A test file the declaration matches through a ./ segment should bind and run').to.equal('passed');
                });
            });
        });

        describe('Test file outside the test set', () => {
            const rows: Array<{ name: string; fixture: string }> = [
                { name: 'a test file outside the test root', fixture: 'elsewhere/outside-root.spec.ts' },
                { name: 'a test file without the test suffix', fixture: 'tests/no-suffix.test.ts' },
                // tests/ and Tests/ cannot coexist on a case-insensitive file system, so the case differs in the suffix.
                { name: 'a test file differing from the declaration only in case', fixture: 'tests/by-case.SPEC.ts' },
            ];

            rows.forEach(({ name, fixture }) => {
                it(name, async () => {
                    const failure = await rejectionOf(runTests({
                        project: testSetProject,
                        tests: [fixture],
                        env: { TESTS: testDeclaration },
                    })) as RunFailure;

                    expect(failure.message, 'A binding from a test file the test declaration does not match should throw as the file loads, naming the declaration and the test file')
                        .to.include(`Test file is not in the test set declared by the configuration file: "${testDeclaration}" [${fixture}]`);
                    expect(failure.trace, 'No test should execute').to.deep.equal([]);
                });
            });
        });
    });

    describe('Test files bind only the feature file at their mirrored path', () => {
        describe('Requirements declaration carrying a ./ segment', () => {
            const rows: Array<{ name: string; declaration: string; fixture: string; scenario: string }> = [
                { name: 'leading the pattern', declaration: './requirements/**/*.feature', fixture: 'bound.spec.ts', scenario: 'A bound scenario' },
                { name: 'following a separator', declaration: 'requirements/./**/*.feature', fixture: 'bound.spec.ts', scenario: 'A bound scenario' },
            ];

            rows.forEach(({ name, declaration, fixture, scenario }) => {
                it(name, async () => {
                    const result = await runTests({
                        project: requirementsSetProject,
                        tests: [`tests/${fixture}`],
                        env: { REQUIREMENTS: declaration },
                    });

                    expect(verdictFor(result, scenario)?.state, 'A file the declaration matches through a ./ segment should bind and run').to.equal('passed');
                });
            });
        });

        describe('Path other than the mirrored path', () => {
            const mirrorProject = `${mirrorDir}/default`;

            const rows: Array<{ name: string; fixture: string; bound: string }> = [
                { name: 'another feature file\'s path', fixture: 'another-feature', bound: 'other' },
                { name: 'a path naming no file', fixture: 'naming-no-file', bound: 'missing' },
                { name: 'a path differing only in case', fixture: 'by-case', bound: 'By-Case' },
                { name: 'a path with a leading ./ segment', fixture: 'leading-dot', bound: './leading-dot' },
                { name: 'a path carrying the requirements suffix', fixture: 'with-suffix', bound: 'with-suffix.feature' },
                { name: 'a path from the working directory', fixture: 'from-working-directory', bound: 'requirements/from-working-directory' },
                { name: 'an absolute path', fixture: 'absolute-path', bound: path.resolve(mirrorProject, 'requirements/absolute-path') },
                { name: 'a path climbing out of the requirements root', fixture: 'climbing-out', bound: '../elsewhere/outside' },
            ];

            rows.forEach(({ name, fixture, bound }) => {
                it(name, async () => {
                    const failure = await rejectionOf(runTests({
                        project: mirrorProject,
                        tests: [`tests/${fixture}.spec.ts`],
                    })) as RunFailure;

                    expect(failure.message, 'The binding should be refused as the file loads, naming the mirrored path beside the path written')
                        .to.include(`feature() should name "${fixture}" instead of "${bound}" [tests/${fixture}.spec.ts]`);
                    expect(failure.trace, 'No test should execute').to.deep.equal([]);
                });
            });
        });
    });

    describe('A test is matched to the feature file by its scenario name', () => {
        describe('Implemented scenarios in feature file', () => {
            it('a plain scenario', async () => {
                await runTests({
                    project: defaultProject,
                    tests: ['tests/implemented-plain.spec.ts'],
                });
            });

            it('a parameterised scenario', async () => {
                await runTests({
                    project: defaultProject,
                    tests: ['tests/implemented-parameterised.spec.ts'],
                });
            });
        });

        describe('Unrecognised scenario names', () => {
            it('a plain scenario', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/missing-scenarios.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(
                        `Feature: "Binding Validation Missing Scenarios" contains tests with no matching scenario in the feature file: "Missing Scenario 1", "Missing Scenario 2" [${testFileDir}/missing-scenarios.spec.ts]`,
                    );
            });

            it('a parameterised scenario', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/unrecognised-parameterised.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(
                        `Feature: "Binding Validation Unrecognised Parameterised" contains tests with no matching scenario in the feature file: "Non-existent parameterised" [${testFileDir}/unrecognised-parameterised.spec.ts]`,
                    );
            });
        });
    });

    describe('Rules are validated against the feature file', () => {
        it('Unrecognised rule name', async () => {
            const error = await rejectionOf(runTests({
                project: rulesProject,
                tests: ['tests/unrecognised-rule.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(
                    'Feature: "Rules Unrecognised Rule" contains rules with no matching rule in the feature file: "Non-existent rule" [tests/unrecognised-rule.spec.ts]',
                );
        });

        it('Unrecognised scenario within a rule', async () => {
            const error = await rejectionOf(runTests({
                project: rulesProject,
                tests: ['tests/unrecognised-scenario.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(
                    'Feature: "Rules Unrecognised Scenario" contains tests with no matching scenario in the feature file: "Non-existent scenario" [tests/unrecognised-scenario.spec.ts]',
                );
        });

        it('Test registered at wrong level', async () => {
            const error = await rejectionOf(runTests({
                project: rulesProject,
                tests: ['tests/wrong-level.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(
                    'Feature: "Rules Wrong Level" contains tests with no matching scenario in the feature file: "Valid scenario" [tests/wrong-level.spec.ts]',
                );
        });

        it('Rule registered inside another rule', async () => {
            const error = await rejectionOf(runTests({
                project: rulesProject,
                tests: ['tests/nested-rule.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(
                    'Rule "Inner rule" is registered inside another rule [tests/nested-rule.spec.ts]',
                );
        });
    });

    describe('A parameterised scenario defines at least one uniquely named example', () => {
        it('No examples provided', async () => {
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/empty-examples.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(`Parameterised scenario "Parameterised" has no examples [${testFileDir}/empty-examples.spec.ts]`);
        });
    });

    describe('Each example matches a row in its Examples table', () => {
        it('Examples with matching rows', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/matching-rows.spec.ts'],
            });
        });

        describe('Example without a matching row', () => {
            it('a misspelled name', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/unmatched-example-misspelled.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(`Parameterised scenario "Parameterised" has examples with no matching row in the Examples table: "frist example", "secodn example" [${testFileDir}/unmatched-example-misspelled.spec.ts]`);
            });

            it('an empty name', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/unmatched-example-empty.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(`Parameterised scenario "Parameterised" has examples with no matching row in the Examples table: "" [${testFileDir}/unmatched-example-empty.spec.ts]`);
            });

            it('a whitespace-only name', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/unmatched-example-whitespace.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(`Parameterised scenario "Parameterised" has examples with no matching row in the Examples table: "   " [${testFileDir}/unmatched-example-whitespace.spec.ts]`);
            });
        });
    });

    describe("A scenario's Examples rows determine its implementation form", () => {
        it('Plain implementation of a scenario with Examples rows', async () => {
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/plain-with-rows.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(`Scenario "Parameterised" has Examples rows and must be implemented with scenario.each() [${testFileDir}/plain-with-rows.spec.ts]`);
        });

        it('Parameterised implementation of a scenario without Examples rows', async () => {
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/each-without-rows.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(`Parameterised scenario "Implemented" has no Examples rows in the feature file [${testFileDir}/each-without-rows.spec.ts]`);
        });
    });
});
