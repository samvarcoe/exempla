import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { ofKind, readStream, registrationOf, registrationsOf } from '../../support/stream.ts';
import { evidenceOfRunAdmittingNothing, rejectionOf, RUN_START } from '../../support/common.ts';

describe('Execution Record - Bindings on the Record', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/execution-record/default';
    const validationProject = 'core/tests/acceptance/fixtures/binding-validation';
    const mirrorProject = 'core/tests/acceptance/fixtures/mirror/default';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    describe('Every test file the framework collects writes a binding event', () => {
        it('All top-level scenarios implemented', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/statuses.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const registration = registrationOf(readStream(reportFile), 'Reporting Statuses');

            expect(registration.bound, 'The bound set should hold each scenario with no rule and no example, in feature-file order').to.deep.equal([
                { rule: null, scenario: 'Passing scenario', example: null },
                { rule: null, scenario: 'Failing scenario', example: null },
                { rule: null, scenario: 'Skipped scenario', example: null },
            ]);
            expect(registration.unimplemented, 'The unimplemented set should be empty when every scenario is implemented').to.deep.equal([]);
            expect(registration.failure, 'A file that validated should carry no failure').to.equal(null);
        });

        it('All scenarios under a rule implemented', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/rules-only.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            expect(registrationOf(readStream(reportFile), 'Reporting Rules Only').bound, 'The bound set should hold each scenario with the rule\'s name').to.deep.equal([
                { rule: 'A reporting rule', scenario: 'First rule scenario', example: null },
                { rule: 'A reporting rule', scenario: 'Second rule scenario', example: null },
            ]);
        });

        it('Fully implemented parameterised scenario', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/parameterised.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, REPORTING_CLOCK_START: String(RUN_START) },
            });

            expect(registrationOf(readStream(reportFile), 'Reporting Parameterised').bound, 'The bound set should hold one entry per example, each carrying the example\'s name').to.deep.equal([
                { rule: null, scenario: 'A parameterised scenario', example: 'first example' },
                { rule: null, scenario: 'A parameterised scenario', example: 'second example' },
            ]);
        });

        it('No scenario implemented', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/none-implemented.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const registration = registrationOf(readStream(reportFile), 'Execution Record None Implemented');

            expect(registration.bound, 'The bound set should be empty when the file implements nothing').to.deep.equal([]);
            expect(registration.unimplemented, 'The unimplemented set should hold every scenario, top-level and under the rule').to.deep.equal([
                { rule: null, scenario: 'First unimplemented scenario', example: null },
                { rule: 'A rule', scenario: 'Second unimplemented scenario', example: null },
            ]);
        });

        it('Scenario with no matching test', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/unimplemented.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const registration = registrationOf(readStream(reportFile), 'Reporting Unimplemented');

            expect(registration.unimplemented, 'The unimplemented set should hold the scenario with no matching test').to.deep.equal([{ rule: null, scenario: 'Unimplemented scenario', example: null }]);
            expect(registration.bound, 'The bound set should hold only the implemented scenario').to.deep.equal([{ rule: null, scenario: 'Implemented scenario', example: null }]);
        });

        it('Rule with no matching rule call', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/unimplemented-rule.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            expect(registrationOf(readStream(reportFile), 'Reporting Unimplemented Rule').unimplemented, 'The unimplemented set should hold each of the rule\'s scenarios with the rule\'s name').to.deep.equal([
                { rule: 'An unimplemented rule', scenario: 'First rule scenario', example: null },
                { rule: 'An unimplemented rule', scenario: 'Second rule scenario', example: null },
            ]);
        });

        it('Partially implemented parameterised scenario', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/partially-implemented.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const registration = registrationOf(readStream(reportFile), 'Reporting Partially Implemented');

            expect(registration.bound, 'The bound set should hold each covered row').to.deep.equal([
                { rule: null, scenario: 'A parameterised scenario', example: 'first example' },
                { rule: null, scenario: 'A parameterised scenario', example: 'third example' },
            ]);
            expect(registration.unimplemented, 'The unimplemented set should hold the uncovered row').to.deep.equal([
                { rule: null, scenario: 'A parameterised scenario', example: 'second example' },
            ]);
        });
    });

    describe('Validation failures are recorded under the feature file their test file mirrors', () => {
        // The record may restate an event, so every binding event carrying a failure must state it.
        const failedRegistrationsOf = (feature: string) => {
            const failed = registrationsOf(readStream(reportFile), feature).filter((registration) => registration.failure !== null);
            expect(failed.length, `Binding events for "${feature}" carrying a failure`).to.be.at.least(1);
            return failed;
        };

        describe('Validation failure in a test file', () => {
            type Row = { name: string; fixture: string; feature: string; message: string };

            const rows: Row[] = [
                { name: 'a test with no matching scenario', fixture: 'missing-scenarios', feature: 'Binding Validation Missing Scenarios', message: 'Feature: "Binding Validation Missing Scenarios" contains tests with no matching scenario in the feature file: "Missing Scenario 1", "Missing Scenario 2"' },
                { name: 'a test in a rule with no matching scenario', fixture: 'rule-missing-scenario', feature: 'Binding Validation In A Rule', message: 'Feature: "Binding Validation In A Rule" contains tests with no matching scenario in the feature file: "Missing Scenario In Rule"' },
                { name: 'two tests with the same name', fixture: 'duplicate-scenarios', feature: 'Binding Validation Duplicate Scenarios', message: 'Tests with duplicate names: "Duplicate 1", "Duplicate 2"' },
                { name: 'a parameterised scenario with no examples', fixture: 'empty-examples', feature: 'Binding Validation Empty Examples', message: 'Parameterised scenario "Parameterised" has no examples' },
                { name: 'a parameterised scenario with duplicate example names', fixture: 'duplicate-example-names', feature: 'Binding Validation Duplicate Example Names', message: 'Parameterised scenario "Parameterised" has duplicate example names: "first example", "second example"' },
                { name: 'an example matching no Examples row', fixture: 'unmatched-example-misspelled', feature: 'Binding Validation Unmatched Example Misspelled', message: 'Parameterised scenario "Parameterised" has examples with no matching row in the Examples table: "frist example", "secodn example"' },
                { name: 'a plain implementation of a scenario with Examples rows', fixture: 'plain-with-rows', feature: 'Binding Validation Plain With Rows', message: 'Scenario "Parameterised" has Examples rows and must be implemented with scenario.each()' },
            ];

            rows.forEach(({ name, fixture, feature, message }) => {
                it(name, async () => {
                    await rejectionOf(runTests({
                        project: validationProject,
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile },
                    }));

                    for (const registration of failedRegistrationsOf(feature)) {
                        expect(registration.failure?.name, 'The failure should record the error\'s name').to.equal('Error');
                        expect(registration.failure?.message, 'The failure should record the error\'s message, trailed once by the test file').to.equal(`${message} [tests/${fixture}.spec.ts]`);
                        expect(registration.failure?.stack, 'The failure should record the error\'s stack trace').to.be.a('string').and.include(message);
                        expect(registration.bound, 'A file that failed validation should carry an empty bound set').to.deep.equal([]);
                        expect(registration.unimplemented, 'A file that failed validation should carry an empty unimplemented set').to.deep.equal([]);
                    }

                    expect(ofKind(readStream(reportFile), 'test-started'), 'The run-wide abort should stand: no test should have started').to.deep.equal([]);
                });
            });
        });

        // Every event must carry the failure: an event without it would record the file as bound.
        const expectEveryBindingEventCarries = (feature: string, message: string, fixture: string): void => {
            const events = readStream(reportFile);
            const registrations = registrationsOf(events, feature);

            expect(registrations.length, `Binding events for "${feature}", the feature file the test file mirrors`).to.be.at.least(1);

            for (const registration of registrations) {
                expect(registration.failure?.name, 'The failure should record the error\'s name').to.equal('Error');
                expect(registration.failure?.message, 'The failure should record the error\'s message, trailed once by the test file').to.equal(`${message} [tests/${fixture}.spec.ts]`);
                expect(registration.failure?.stack, 'The failure should record the error\'s stack trace').to.be.a('string').and.include(message);
                expect(registration.bound, 'A file that failed validation should carry an empty bound set').to.deep.equal([]);
                expect(registration.unimplemented, 'A file that failed validation should carry an empty unimplemented set').to.deep.equal([]);
            }

            expect(ofKind(events, 'binding').map((event) => event.feature), 'No binding event should be written at any other feature\'s coordinates')
                .to.deep.equal(registrations.map(() => feature));
            expect(ofKind(events, 'test-started'), 'No test should have started').to.deep.equal([]);
        };

        describe('Path other than the mirrored path', () => {
            const rows: Array<{ name: string; fixture: string; feature: string; bound: string }> = [
                { name: 'another feature file\'s path', fixture: 'another-feature', feature: 'Mirror Another Feature', bound: 'other' },
                { name: 'a path naming no file', fixture: 'naming-no-file', feature: 'Mirror Naming No File', bound: 'missing' },
                { name: 'a path carrying the requirements suffix', fixture: 'with-suffix', feature: 'Mirror With Suffix', bound: 'with-suffix.feature' },
            ];

            rows.forEach(({ name, fixture, feature, bound }) => {
                it(name, async () => {
                    await rejectionOf(runTests({
                        project: mirrorProject,
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile },
                    }));

                    expectEveryBindingEventCarries(feature, `feature() should name "${fixture}" instead of "${bound}"`, fixture);
                });
            });
        });

        describe('Second feature() call', () => {
            const rows: Array<{ name: string; fixture: string; feature: string }> = [
                { name: 'its mirrored path', fixture: 'second-call-mirrored', feature: 'Mirror Second Call Mirrored' },
                { name: 'another feature file\'s path', fixture: 'second-call-another', feature: 'Mirror Second Call Another' },
            ];

            rows.forEach(({ name, fixture, feature }) => {
                it(name, async () => {
                    await rejectionOf(runTests({
                        project: mirrorProject,
                        tests: [`tests/${fixture}.spec.ts`],
                        env: { EXECUTION_RECORD_FILE: reportFile },
                    }));

                    expectEveryBindingEventCarries(feature, 'feature() should be called once per test file: a test file binds one feature file', fixture);
                });
            });
        });

        it('Validation failure in a file the tag expression excludes whole', async () => {
            const message = 'Feature: "Execution Record Excluded With Failure" contains tests with no matching scenario in the feature file: "A scenario the feature file does not declare"';

            await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/excluded-with-failure.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TAG_EXPRESSION: 'not @excluded' },
            }));

            for (const registration of failedRegistrationsOf('Execution Record Excluded With Failure')) {
                expect(registration.failure?.name, 'The failure should record the error\'s name: validation runs before the filter, so an excluded file still fails').to.equal('Error');
                expect(registration.failure?.message, 'The failure should record the error\'s message').to.include(message);
                expect(registration.failure?.stack, 'The failure should record the error\'s stack trace').to.be.a('string').and.include(message);
            }
        });
    });

    describe('Test files outside the test set leave no event', () => {
        it('Test file outside the test set', async () => {
            await rejectionOf(runTests({
                project: 'core/tests/acceptance/fixtures/test-set',
                tests: ['elsewhere/outside-root.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TESTS: 'tests/**/*.spec.ts' },
            }));

            expect(ofKind(readStream(reportFile), 'binding'), 'A test file outside the test set answers for no feature, so no binding event should be written').to.deep.equal([]);
        });
    });

    describe('The tag filter shapes the sets, never the event', () => {
        const excludedScenarioLeavesNoTrace = async (scenario: string): Promise<void> => {
            await runTests({
                project: defaultProject,
                tests: ['tests/tag-excluded.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TAG_EXPRESSION: 'not @filtered' },
            });

            const events = readStream(reportFile);
            const registration = registrationOf(events, 'Reporting Tag Excluded');

            expect(registration.bound, 'The bound set should hold only the admitted scenario').to.deep.equal([{ rule: null, scenario: 'Executed scenario', example: null }]);
            expect(registration.unimplemented, 'The unimplemented set should hold nothing: the only unimplemented scenario is excluded').to.deep.equal([]);
            expect(events.filter((event) => event.scenario === scenario), `No event of any kind should carry the coordinates of "${scenario}"`).to.deep.equal([]);
        };

        it('Implemented scenario excluded by the tag expression', async () => {
            await excludedScenarioLeavesNoTrace('Filtered implemented scenario');
        });

        it('Unimplemented scenario excluded by the tag expression', async () => {
            await excludedScenarioLeavesNoTrace('Filtered unimplemented scenario');
        });

        it('File with every scenario excluded by the tag expression', async () => {
            await evidenceOfRunAdmittingNothing({
                project: defaultProject,
                tests: ['tests/all-excluded.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile, TAG_EXPRESSION: 'not @excluded' },
            });

            const registration = registrationOf(readStream(reportFile), 'Execution Record All Excluded');

            expect(registration.bound, 'A file the filter excludes whole should still write its binding event, with an empty bound set').to.deep.equal([]);
            expect(registration.unimplemented, 'The unimplemented set should be empty too: no admitted scenario lacks a test').to.deep.equal([]);
        });
    });
});
