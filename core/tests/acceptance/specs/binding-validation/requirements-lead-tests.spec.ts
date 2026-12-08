import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { verdictFor } from '../../support/common.ts';

describe('Binding Validation - Requirements Lead Tests', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/binding-validation';

    const requirementsGlob = 'requirements/**/*.feature';

    const boundFixture = 'tests/bound.spec.ts';

    describe('A test is matched to the feature file by its scenario name', () => {
        it('Unimplemented scenarios in feature file', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/unimplemented-scenarios.spec.ts'],
            });
        });
    });

    describe('Each example matches a row in its Examples table', () => {
        it('Row without a matching example', async () => {
            await runTests({
                project: defaultProject,
                tests: ['tests/unmatched-row.spec.ts'],
            });
        });
    });

    describe('Every feature file in the requirements set is validated when the run opens', () => {
        it('Feature file with no test file', async () => {
            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/requirements-set/default',
                tests: [boundFixture],
                env: { REQUIREMENTS: requirementsGlob },
            });

            expect(verdictFor(result, 'A bound scenario')?.state, 'The run should proceed past a feature file with no test file').to.equal('passed');
        });
    });
});
