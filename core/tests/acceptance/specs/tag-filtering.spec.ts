import { expect } from 'chai';
import { runTests } from '../../../../adapters/harness/src/index.ts';
import { evidenceOfRunAdmittingNothing, rejectionOf, passedOrFailedIn, verdictFor, verdictsWith } from '../support/common.ts';

describe('Tag Filtering', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/tag-filtering';

    it('No tag expression configured', async () => {
        const result = await runTests({
            project: defaultProject,
            tests: ['tests/no-expression.spec.ts'],
        });

        expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: with no expression configured, the tagged scenario runs').to.deep.equal(['Included by scenario tag']);
    });

    it('Scenario matching the tag expression', async () => {
        const result = await runTests({
            project: defaultProject,
            tests: ['tests/include-scenario-tag.spec.ts'],
            env: { TAG_EXPRESSION: '@scenario' },
        });

        expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: the scenario the expression matches').to.deep.equal(['Included by scenario tag']);
    });

    it('Scenario not matching the tag expression', async () => {
        const result = await runTests({
            project: defaultProject,
            tests: ['tests/exclude-scenario-tag.spec.ts'],
            env: { TAG_EXPRESSION: 'not @scenario' },
        });

        expect(passedOrFailedIn(result).map(({ name }) => name), 'Tests that passed or failed: none, since the expression excludes the only implemented scenario').to.deep.equal([]);
        expect(verdictFor(result, 'Excluded by scenario tag'), 'A scenario the expression does not match should not run').to.equal(undefined);
    });

    it('Invalid tag expression', async () => {
        const error = await rejectionOf(runTests({
            project: defaultProject,
            tests: ['tests/invalid-expression.spec.ts'],
            env: { TAG_EXPRESSION: '£@ (' },
        }));

        // The suffix places the error at the configuration option: reading the requirements set would name a feature file instead.
        expect(error, 'An invalid expression should fail the run when the entry point loads, naming the configuration file').to.have.property('message').to.include(
            'Tag expression "£@ (" could not be parsed because of syntax error: Expected operator. [exempla.config.ts]',
        );
    });

    it('Tag expression admitting no scenario', async () => {
        const error = await rejectionOf(runTests({
            project: defaultProject,
            tests: ['tests/no-expression.spec.ts'],
            env: { TAG_EXPRESSION: '@admits-nothing' },
        }));

        expect(error, 'An expression admitting no scenario should fail the run when the entry point loads, rather than open a run that can demonstrate nothing')
            .to.have.property('message').to.include('Configuration option "tagExpression" admits no scenario: "@admits-nothing" [exempla.config.ts]');
    });

    describe('Tags apply to a parameterised scenario as a whole', () => {
        it('Included by tag expression', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/tag-include.spec.ts'],
                env: { TAG_EXPRESSION: '@included' },
            });

            expect(result.evidence.length, 'Number of example tests run for the included scenario').to.equal(2);
            expect(verdictFor(result, 'first example'), 'No test ran for the "first example" row').to.not.equal(undefined);
            expect(verdictFor(result, 'second example'), 'No test ran for the "second example" row').to.not.equal(undefined);
        });

        it('Excluded by tag expression', async () => {
            const evidence = await evidenceOfRunAdmittingNothing({
                project: defaultProject,
                tests: ['tests/tag-exclude.spec.ts'],
                env: { TAG_EXPRESSION: 'not @excluded' },
            });

            expect(evidence.length, 'Number of example tests run for the excluded scenario').to.equal(0);
        });
    });

    describe('Hooks do not run for a fully excluded rule or feature', () => {
        it('Rule whose every scenario is excluded', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/rule-excluded.spec.ts'],
                env: { TAG_EXPRESSION: 'not @excluded' },
            });

            expect(result.trace, 'Every tracepoint that ran: the scenario outside the rule, and none of the rule\'s hooks').to.deep.equal(['scenario in the included rule']);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The scenario outside the rule ran, and nothing of the rule').to.deep.equal([
                { name: 'Scenario in the included rule', state: 'passed' },
            ]);
            expect(result.exitCode, 'The runner ruled the run passed').to.equal(0);
        });

        it('Feature whose every scenario is excluded', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/feature-excluded.spec.ts', 'tests/feature-included.spec.ts'],
                env: { TAG_EXPRESSION: 'not @excluded' },
            });

            expect(result.trace, 'Every tracepoint that ran: the other feature\'s scenario, and none of the excluded feature\'s hooks').to.deep.equal(['scenario in the other feature']);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The other feature\'s scenario ran, and nothing of the excluded feature').to.deep.equal([
                { name: 'Scenario in the other feature', state: 'passed' },
            ]);
            expect(result.exitCode, 'The runner ruled the run passed').to.equal(0);
        });
    });

    describe('Unimplemented scenarios are filtered by tag', () => {
        it('Unimplemented scenario matching the tag expression', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/unimplemented-include.spec.ts'],
                env: { TAG_EXPRESSION: '@planned' },
            });

            expect(verdictsWith(result, 'skipped').length, 'An unimplemented scenario the expression matches should register its placeholder').to.equal(1);

            const placeholder = verdictFor(result, 'Planned scenario (no test)');
            expect(placeholder, 'The matching unimplemented scenario should appear in the test results as a placeholder test').to.not.equal(undefined);
            expect(placeholder?.state, 'The placeholder test should be reported as never run by the runner').to.equal('skipped');
        });

        it('Unimplemented scenario excluded by the tag expression', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/unimplemented-exclude.spec.ts'],
                env: { TAG_EXPRESSION: 'not @excluded' },
            });

            expect(verdictsWith(result, 'skipped').length, 'An excluded unimplemented scenario should register no placeholder — excluded scenarios are invisible, not pending').to.equal(0);
            expect(result.evidence.map((t) => t.name), 'The test results should hold only the anchor test, with no trace of the excluded scenario').to.deep.equal(['Anchor scenario']);
        });
    });
});
