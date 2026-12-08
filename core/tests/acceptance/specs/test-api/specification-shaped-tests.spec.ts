import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { passedOrFailedIn, verdictFor, verdictsWith } from '../../support/common.ts';

describe('Test API - Specification-Shaped Tests', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/scenarios';
    const rulesProject = 'core/tests/acceptance/fixtures/rules';

    describe('Test files bind their feature file by their mirrored path', () => {
        describe('Test file bound to its feature file', () => {
            const mirrorDir = 'core/tests/acceptance/fixtures/mirror';

            const rows: Array<{ name: string; project: string; fixture: string; env: Record<string, string>; scenario: string }> = [
                {
                    name: 'the feature file directly below the requirements root',
                    project: `${mirrorDir}/default`,
                    fixture: 'tests/bound.spec.ts',
                    env: {},
                    scenario: 'A scenario bound directly below the root',
                },
                {
                    name: 'the feature file several directories below the requirements root',
                    project: `${mirrorDir}/default`,
                    fixture: 'tests/checkout/payment/card.spec.ts',
                    env: {},
                    scenario: 'A scenario bound several directories deep',
                },
                {
                    name: 'requirements and tests sharing one root',
                    project: `${mirrorDir}/shared-root`,
                    fixture: 'specification/shared.spec.ts',
                    env: { REQUIREMENTS: 'specification/**/*.feature', TESTS: 'specification/**/*.spec.ts' },
                    scenario: 'A scenario under a root both trees share',
                },
            ];

            rows.forEach(({ name, project, fixture, env, scenario }) => {
                it(name, async () => {
                    const result = await runTests({ project, tests: [fixture], env });

                    expect(verdictFor(result, scenario)?.state, 'A test file binding its mirrored path should run its test').to.equal('passed');
                });
            });
        });
    });

    describe('Tests carry their feature\'s and scenario\'s names', () => {
        it('Single scenario in a test file', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/executed.spec.ts'],
            });

            expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: the one the fixture implements').to.deep.equal(['An acceptance test is executed']);
            expect(verdictFor(result, 'An acceptance test is executed')?.path.at(-1)).to.equal('Scenarios Executed');
        });
    });

    describe('Rules group scenarios into nested suites', () => {
        it('Scenario within a rule', async () => {
            const result = await runTests({
                project: rulesProject,
                tests: ['tests/basic.spec.ts'],
            });

            expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: the fixture\'s other scenario is unimplemented').to.deep.equal(['Scenario in rule']);

            const ruleTest = verdictFor(result, 'Scenario in rule');
            expect(ruleTest?.path.at(-1)).to.equal('A business rule');
            expect(ruleTest?.state).to.equal('failed');
            expect(ruleTest?.reason).to.include('expected true to equal false');
        });

        it('Top-level and rule scenarios coexist', async () => {
            const result = await runTests({
                project: rulesProject,
                tests: ['tests/mixed.spec.ts'],
            });

            expect(result.evidence.length).to.equal(2);

            const topLevelTest = verdictFor(result, 'Top level scenario');
            expect(topLevelTest).to.not.equal(undefined);
            expect(topLevelTest?.path.at(-1)).to.equal('Rules Mixed');

            const ruleTest = verdictFor(result, 'Scenario in rule');
            expect(ruleTest).to.not.equal(undefined);
            expect(ruleTest?.path.at(-1)).to.equal('A business rule');
        });

        it('Parameterised scenario inside a rule', async () => {
            const result = await runTests({
                project: rulesProject,
                tests: ['tests/parameterised.spec.ts'],
            });

            expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: one per example, the fixture\'s other scenario being unimplemented').to.have.members(['first example', 'second example']);
            expect(verdictFor(result, 'first example')?.path, 'Suite nesting of the "first example" test').to.deep.equal(['Rules Parameterised', 'A business rule', 'Parameterised scenario in rule']);
            expect(verdictFor(result, 'second example')?.path, 'Suite nesting of the "second example" test').to.deep.equal(['Rules Parameterised', 'A business rule', 'Parameterised scenario in rule']);

            expect(verdictsWith(result, 'passed').length).to.equal(2);
        });
    });
});
