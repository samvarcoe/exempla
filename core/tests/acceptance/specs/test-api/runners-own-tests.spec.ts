import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { verdictFor, verdictsWith } from '../../support/common.ts';

describe('Test API - Runner\'s Own Tests', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/scenarios';

    describe('Each scenario reports its test\'s result', () => {
        it('Passing test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/passing.spec.ts'],
            });

            const testResult = verdictFor(result, 'The acceptance test passes');
            expect(testResult).to.not.equal(undefined);
            expect(testResult?.reason, 'A passing test carries no stated reason').to.equal(undefined);
            expect(testResult?.state).to.equal('passed');
        });

        it('Failing test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/failing.spec.ts'],
            });

            const testResult = verdictFor(result, 'The acceptance test fails');
            expect(testResult).to.not.equal(undefined);
            expect(testResult?.reason).to.include('expected true to equal false');
            expect(testResult?.state).to.equal('failed');
        });

        it('Skipped test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/skipped.spec.ts'],
            });

            const testResult = verdictFor(result, 'The acceptance test is skipped');
            expect(testResult, 'The test results should include the skipped test').to.not.equal(undefined);
            expect(testResult?.state).to.equal('skipped');
        });
    });

    describe('The runner\'s results count every scenario\'s test', () => {
        it('Multiple scenarios in a single file', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/multiple.spec.ts'],
            });

            expect(verdictsWith(result, 'passed').length, 'Number of passing tests').to.equal(1);
            expect(verdictsWith(result, 'failed').length, 'Number of failing tests').to.equal(1);
            expect(verdictFor(result, 'The acceptance test passes')?.state).to.equal('passed');
            expect(verdictFor(result, 'The acceptance test fails')?.state).to.equal('failed');
            expect(verdictFor(result, 'The acceptance test is skipped')?.state, 'The skipped test should be reported as never run by the runner').to.equal('skipped');
        });

        it('Acceptance tests across multiple files', async () => {
            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/test-execution',
                tests: [
                    'tests/multi-file-a.spec.ts',
                    'tests/multi-file-b.spec.ts',
                ],
            });

            expect(result.evidence.length, 'Total test count across both files').to.equal(3);
            expect(verdictsWith(result, 'passed').length, 'Passing test count').to.equal(1);
            expect(verdictsWith(result, 'failed').length, 'Failing test count').to.equal(1);
            expect(verdictsWith(result, 'skipped').length, 'Skipped count — the single skipped fixture test').to.equal(1);

            expect(verdictFor(result, 'The acceptance test passes')?.state, 'State of the passing fixture test').to.equal('passed');
            expect(verdictFor(result, 'The acceptance test fails')?.state, 'State of the failing fixture test').to.equal('failed');
            expect(verdictFor(result, 'The acceptance test is skipped')?.state, 'State of the skipping fixture test').to.equal('skipped');
        });
    });

    describe('Hooks run in their lifecycle phase', () => {
        it('Test file with hooks', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['tests/hooks.spec.ts'],
            });

            expect(trace, 'Tracepoints in the order the fixture\'s hooks ran around its single test').to.deep.equal([
                'before all',
                'before each',
                'after each',
                'after all',
            ]);
        });

        it('Hooks inside a rule', async () => {
            const { trace } = await runTests({
                project: 'core/tests/acceptance/fixtures/rules',
                tests: ['tests/hooks.spec.ts'],
            });

            expect(trace, 'Tracepoints in the order the rule\'s hooks ran around its single scenario').to.deep.equal([
                'before all',
                'before each',
                'after each',
                'after all',
            ]);
        });
    });
});
