import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { verdictFor } from '../../support/common.ts';

describe('Test API - Scenarios Without a Test', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/scenarios-without-a-test';

    describe('Scenarios with no test appear as placeholder tests', () => {
        it('Scenario with no matching test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/no-test.spec.ts'],
            });

            const placeholder = verdictFor(result, 'Unimplemented scenario (no test)');
            expect(placeholder, 'The scenario with no matching test should register a placeholder test titled "Unimplemented scenario (no test)"').to.not.equal(undefined);
            expect(placeholder?.state, 'The placeholder should be reported as never run, never as an executed test').to.equal('skipped');
            expect(placeholder?.path.at(-1), 'The placeholder should sit in the feature\'s suite alongside the implemented tests').to.equal('Unimplemented No Test');

            const implemented = verdictFor(result, 'Implemented scenario');
            expect(implemented?.state, 'The implemented scenario should still run — placeholders must not displace real tests').to.equal('passed');
        });

        it('Rule with no matching rule call', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/rule-no-call.spec.ts'],
            });

            const ruleTests = result.evidence.filter((t) => t.path.includes('An unimplemented rule'));
            expect(ruleTests.map((t) => t.name), 'Exempla should create the rule\'s suite and fill it with a placeholder per scenario').to.deep.equal([
                'First rule scenario (no test)',
                'Second rule scenario (no test)',
            ]);

            for (const testcase of ruleTests) {
                expect(testcase.state, `Placeholder "${testcase.name}" in the unimplemented rule should be reported as never run by the runner`).to.equal('skipped');
            }
        });

        it('Unimplemented scenarios between implemented scenarios', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/interleaved.spec.ts'],
            });

            expect(result.evidence.map((t) => t.name), 'The placeholder tests should hold their scenarios\' positions in the feature file\'s order, interleaved with the implemented tests').to.deep.equal([
                'First scenario',
                'Second scenario (no test)',
                'Third scenario',
                'Fourth scenario (no test)',
            ]);
        });
    });

    describe('Rows with no example appear as individual placeholder tests', () => {
        it('Parameterised scenario with no matching test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/parameterised-no-test.spec.ts'],
            });

            const rowTests = result.evidence.filter((t) => t.path.includes('A parameterised scenario'));
            expect(rowTests.map((t) => t.name), 'Each Examples row should register its own placeholder, nested in a suite named after the scenario, in the table\'s row order').to.deep.equal([
                'first example (no test)',
                'second example (no test)',
            ]);

            for (const testcase of rowTests) {
                expect(testcase.state, `Row placeholder "${testcase.name}" should be reported as never run by the runner`).to.equal('skipped');
            }
        });

        it('Partially implemented parameterised scenario', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/partial-rows.spec.ts'],
            });

            const rowTests = result.evidence.filter((t) => t.path.includes('A parameterised scenario'));
            expect(rowTests.map((t) => t.name), 'The uncovered row\'s placeholder should sit alongside the examples\' tests, in the Examples table\'s row order').to.deep.equal([
                'first example',
                'second example (no test)',
                'third example',
            ]);

            expect(rowTests.map((t) => t.state), 'The covered rows should execute while the uncovered row is never run').to.deep.equal([
                'passed',
                'skipped',
                'passed',
            ]);
        });
    });
});
