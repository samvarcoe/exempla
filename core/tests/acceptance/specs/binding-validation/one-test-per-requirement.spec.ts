import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import type { RunFailure } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf } from '../../support/common.ts';

describe('Binding Validation - One Test per Requirement', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/binding-validation';

    const testFileDir = 'tests';

    describe('Test files bind one feature file', () => {
        describe('Second feature() call', () => {
            const rows: Array<{ name: string; fixture: string }> = [
                { name: 'its mirrored path', fixture: 'second-call-mirrored' },
                { name: 'another feature file\'s path', fixture: 'second-call-another' },
            ];

            rows.forEach(({ name, fixture }) => {
                it(name, async () => {
                    const failure = await rejectionOf(runTests({
                        project: 'core/tests/acceptance/fixtures/mirror/default',
                        tests: [`tests/${fixture}.spec.ts`],
                    })) as RunFailure;

                    expect(failure.message, 'A second feature() call should be refused whatever it binds, naming the test file')
                        .to.include(`feature() should be called once per test file: a test file binds one feature file [${testFileDir}/${fixture}.spec.ts]`);
                    expect(failure.trace, 'No test should execute, the first binding\'s included').to.deep.equal([]);
                });
            });
        });
    });

    describe('A scenario is implemented by at most one call', () => {
        describe('Duplicate scenario names in test file', () => {
            it('two plain scenarios', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/duplicate-scenarios.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(`Tests with duplicate names: "Duplicate 1", "Duplicate 2" [${testFileDir}/duplicate-scenarios.spec.ts]`);
            });

            it('two parameterised scenarios', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/duplicate-parameterised.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(`Tests with duplicate names: "Parameterised" [${testFileDir}/duplicate-parameterised.spec.ts]`);
            });

            it('a plain and a parameterised scenario', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['tests/duplicate-mixed.spec.ts'],
                }));

                expect(error)
                    .to.have.property('message')
                    .to.include(`Tests with duplicate names: "Parameterised" [${testFileDir}/duplicate-mixed.spec.ts]`);
            });
        });
    });

    describe('Rules are validated against the feature file', () => {
        it('Duplicate rule registration', async () => {
            const error = await rejectionOf(runTests({
                project: 'core/tests/acceptance/fixtures/rules',
                tests: ['tests/duplicate-rule.spec.ts'],
            }));

            expect(error)
                .to.have.property('message')
                .to.include(
                    'Rules with duplicate names: "First rule", "Second rule" [tests/duplicate-rule.spec.ts]',
                );
        });
    });

    describe('A parameterised scenario defines at least one uniquely named example', () => {
        describe('Duplicate example names', () => {
            const rows: Array<{ name: string; fixture: string; duplicates: string }> = [
                { name: 'matching its rows', fixture: 'duplicate-example-names', duplicates: '"first example", "second example"' },
                { name: 'matching no row', fixture: 'duplicate-example-names-unmatched', duplicates: '"unmatched example"' },
            ];

            rows.forEach(({ name, fixture, duplicates }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [`tests/${fixture}.spec.ts`],
                    }));

                    expect(error, 'Duplicate example names should be reported as duplicates, whether or not they match a row')
                        .to.have.property('message')
                        .to.include(`Parameterised scenario "Parameterised" has duplicate example names: ${duplicates} [${testFileDir}/${fixture}.spec.ts]`);
                });
            });
        });
    });
});
