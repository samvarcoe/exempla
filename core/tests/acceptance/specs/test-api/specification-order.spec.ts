import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';

describe('Test API - Specification Order', () => {
    const examplesProject = 'core/tests/acceptance/fixtures/examples';

    // Order holds only within a test: a concurrent mode interleaves a file's tests.

    describe('Tests run in the order of the feature file', () => {
        it('Tests declared out of order', async () => {
            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/scenarios',
                tests: ['tests/ordering-scenarios.spec.ts'],
            });

            expect(result.evidence.map((x) => x.name), 'Tests should run in the feature file\'s order, not the order they were declared in the test file').to.deep.equal([
                'First scenario',
                'Second scenario',
                'Third scenario',
            ]);
        });
    });

    describe('Rules run in the order of the feature file', () => {
        it('Rules declared out of order', async () => {
            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/rules',
                tests: ['tests/ordering.spec.ts'],
            });

            const executed = result.evidence.map((x) => ({ rule: x.path.at(-1), name: x.name }));

            expect(executed, 'Rules should run in the feature file\'s order, and the tests within each rule should run in the feature file\'s order, regardless of declaration order').to.deep.equal([
                { rule: 'First rule', name: 'First scenario of the first rule' },
                { rule: 'First rule', name: 'Second scenario of the first rule' },
                { rule: 'Second rule', name: 'First scenario of the second rule' },
                { rule: 'Second rule', name: 'Second scenario of the second rule' },
            ]);
        });
    });

    describe('Example tests run in the feature file\'s order', () => {
        it('Examples declared out of order', async () => {
            const result = await runTests({
                project: examplesProject,
                tests: ['tests/out-of-order.spec.ts'],
            });

            expect(result.evidence.map((x) => x.name), 'The generated tests should run in the Examples table\'s row order, not the order of the examples array').to.deep.equal([
                'first example',
                'second example',
                'third example',
            ]);
        });

        it('Parameterised scenarios between plain scenarios', async () => {
            const result = await runTests({
                project: examplesProject,
                tests: ['tests/ordering-mixed.spec.ts'],
            });

            const exampleNames = result.evidence.map((x) => x.name).filter((name) => name.endsWith('example'));

            expect(exampleNames, 'The parameterised scenarios\' tests should run in the feature file\'s order relative to each other, whatever plain scenarios sit between them').to.deep.equal([
                'first alpha example',
                'second alpha example',
                'first beta example',
                'second beta example',
            ]);
        });
    });
});
