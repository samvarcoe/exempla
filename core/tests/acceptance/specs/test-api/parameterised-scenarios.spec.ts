import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { passedOrFailedIn, verdictFor, verdictsWith } from '../../support/common.ts';
import { entriesOf, tracepointsOf } from '../../support/trace.ts';

describe('Test API - Parameterised Scenarios', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/examples';

    // Order holds only within a test: a concurrent mode interleaves a file's tests.

    describe('Each example runs as its own test', () => {
        it('Scenario with multiple examples', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/multiple-examples.spec.ts'],
            });

            expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: one per example').to.have.members(['adds numbers', 'subtracts numbers']);
            expect(verdictFor(result, 'adds numbers')?.path.at(-1), 'Parent suite of the "adds numbers" test').to.equal('A parameterised scenario');
            expect(verdictFor(result, 'subtracts numbers')?.path.at(-1), 'Parent suite of the "subtracts numbers" test').to.equal('A parameterised scenario');

            expect(verdictsWith(result, 'passed').length, 'The fixture tests assert on their example parameters, a failure means the parameters did not reach the test function').to.equal(2);
        });

        it('Scenario with a single example', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/single-example.spec.ts'],
            });

            expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: the single example').to.deep.equal(['only example']);
            expect(verdictFor(result, 'only example')?.state, 'State of the single example').to.equal('passed');
        });

        it('Scenario with hooks in scope', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['tests/hooks.spec.ts'],
            });

            const entries = entriesOf(trace);
            const tracepoints = entries.flat();

            for (const entry of entries) {
                expect([entry.at(0), entry.at(-1)], 'The feature-level tracepoints first and last in each entry of the feature, around its examples').to.deep.equal(['feature setup', 'feature teardown']);
            }

            for (const example of ['first example', 'second example']) {
                expect(tracepointsOf(tracepoints, example), `The per-example tracepoints once each, around the test of "${example}"`).to.deep.equal([
                    `${example}: example setup`,
                    `${example}: test function`,
                    `${example}: example teardown`,
                ]);
            }

            expect(tracepoints.length, 'No tracepoint beyond each entry\'s feature-level pair and each example\'s three').to.equal(2 * entries.length + 6);
        });

        it('Scenario with a failing example', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/failing-example.spec.ts'],
            });

            expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: one per example').to.have.members(['failing example', 'passing example', 'another passing example']);

            const failing = verdictFor(result, 'failing example');
            expect(failing?.state, 'State of the failing example').to.equal('failed');

            const passingA = verdictFor(result, 'passing example');
            expect(passingA?.state, 'State of a sibling example').to.equal('passed');

            const passingB = verdictFor(result, 'another passing example');
            expect(passingB?.state, 'State of a sibling example').to.equal('passed');
        });
    });
});
