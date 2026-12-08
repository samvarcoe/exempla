import { expect } from 'chai';
import { runTests } from '../../../../harness/src/index.ts';

describe('Evidence', () => {
    const defaultProject = `adapters/reporter/tests/acceptance/fixtures/${process.env.VARIANT_RUNNER}`;

    describe('Every test the runner reports appears in the evidence exactly once', () => {
        describe('Test at any depth', () => {
            it('outside any suite', async () => {
                const result = await runTests({
                    project: defaultProject,
                    tests: ['depth/root.spec.ts'],
                });

                expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
                expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test outside any suite');
                expect(result.evidence[0].path, 'No suite encloses the test, so nothing is named').to.deep.equal([]);
            });

            it('directly under the top-level suite', async () => {
                const result = await runTests({
                    project: defaultProject,
                    tests: ['depth/top-level.spec.ts'],
                });

                expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
                expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test at the top level');
                expect(result.evidence[0].path, 'Suites enclosing the test, outermost first').to.deep.equal(['Top level suite']);
            });

            it('inside a nested suite', async () => {
                const result = await runTests({
                    project: defaultProject,
                    tests: ['depth/nested.spec.ts'],
                });

                expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
                expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test in the nested suite');
                expect(result.evidence[0].path, 'Suites enclosing the test, outermost first').to.deep.equal(['Top level suite', 'Nested suite']);
            });

            it('inside a doubly nested suite', async () => {
                const result = await runTests({
                    project: defaultProject,
                    tests: ['depth/doubly-nested.spec.ts'],
                });

                expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
                expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test in the doubly nested suite');
                expect(result.evidence[0].path, 'Suites enclosing the test, outermost first').to.deep.equal(['Top level suite', 'Nested suite', 'Doubly nested suite']);
            });
        });

        it('Tests spread across several files', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: [
                    'several-files/first.spec.ts',
                    'several-files/second.spec.ts',
                ],
            });

            // Sorted, because the parallel modes finish files in no set order.
            expect(result.evidence.map((verdict) => verdict.name).sort(), 'Every test in both files, and no verdict beyond them').to.deep.equal([
                'the first file\'s closing test',
                'the first file\'s opening test',
                'the second file\'s closing test',
                'the second file\'s opening test',
            ]);
        });

        it('Tests sharing a name in different suites', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['shared-names.spec.ts'],
            });

            expect(result.evidence.map((verdict) => [verdict.path, verdict.name]), 'A verdict per test, each placed in its own suite, and no verdict beyond them').to.deep.equal([
                [['First suite'], 'the test with a shared name'],
                [['Second suite'], 'the test with a shared name'],
            ]);
        });
    });

    describe('Verdicts report the state the runner assigned', () => {
        it('Test whose function completes', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['completing-test-function.spec.ts'],
            });

            expect(result.evidence.map(({ state, reason }) => ({ state, reason })), 'State the runner assigned the test whose test function ran to completion, with no reason').to.deep.equal([{ state: 'passed', reason: undefined }]);
        });

        it('Test whose function throws', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['throwing-test-function.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.state), 'State the runner assigned the test whose test function threw').to.deep.equal(['failed']);
            // A runner may state the error's name before its message.
            expect(result.evidence[0].reason, 'The runner\'s stated reason, with the colour the fixture threw it in stripped out').to.match(/^(Error: )?the fixture test threw deliberately$/);
        });

        it('Test whose function throws a value with no message', async () => {
            // Each runner states such a value its own way, so the reason is not claimed.
            const result = await runTests({
                project: defaultProject,
                tests: ['messageless-throw.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.state), 'State the runner assigned the test whose test function threw a value with no message').to.deep.equal(['failed']);
        });
    });

    describe('Skipped tests are reported as skipped', () => {
        describe('Skipped test', () => {
            it('declared skipped', async () => {
                const result = await runTests({
                    project: defaultProject,
                    tests: ['not-run/declared-skipped.spec.ts'],
                });

                expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
                expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test the runner was told to skip');
                expect(result.evidence[0].state, 'State the runner assigned a test it never ran').to.equal('skipped');
            });

            it('that skips itself partway through its function', async () => {
                const result = await runTests({
                    project: defaultProject,
                    tests: ['not-run/skipping.spec.ts'],
                });

                expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
                expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test that skips itself partway through');
                expect(result.evidence[0].state, 'State the runner assigned a test that skipped itself rather than ran; the skip is not a failure').to.equal('skipped');
            });
        });

        it('Test that skips itself with a reason', async function () {
            const runner = `${process.env.VARIANT_RUNNER}`;

            // Mocha's skip takes no reason, so the scenario is skipped on Mocha and WebdriverIO.
            if (['mocha', 'wdio'].includes(runner)) {
                this.skip();
            }

            // Playwright skips a test through fixme as through skip.
            const verdicts: Record<string, { name: string; state: string; reason: string }[]> = {
                vitest: [
                    { name: 'the test that skips itself with a reason', state: 'skipped', reason: 'the-skip-reason' },
                ],
                playwright: [
                    { name: 'the test that skips itself with a reason', state: 'skipped', reason: 'the-skip-reason' },
                    { name: 'the test that marks itself fixme with a reason', state: 'skipped', reason: 'the-fixme-reason' },
                ],
            };

            const result = await runTests({
                project: defaultProject,
                tests: ['not-run/skipping-with-reason.spec.ts'],
            });

            expect(result.evidence.map(({ name, state, reason }) => ({ name, state, reason })), 'The verdict for each test that skipped itself, with the reason its skip was given').to.deep.equal(verdicts[runner]);
        });
    });

    describe('Hooks leave no verdicts of their own', () => {
        it('Run whose test files register hooks', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['hooks.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'A verdict per test and none for any of the four hooks around them').to.deep.equal([
                'the first test passes',
                'the second test passes',
            ]);
        });

        it('Suite whose hook fails before its tests', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['hook-fails-before-tests.spec.ts'],
            });

            // Runners report the tests beneath a failing hook differently (adapters README, Gotchas), so only the suite outside is claimed.
            const outside = result.evidence.filter((verdict) => verdict.path[0] !== 'Failing suite');
            expect(outside.map((verdict) => ({ path: verdict.path, name: verdict.name, state: verdict.state })), 'The test outside the failing suite keeps its verdict, and the failing hook leaves none there').to.deep.equal([
                { path: ['Passing suite'], name: 'the test outside the failing suite passes', state: 'passed' },
            ]);

            const inside = result.evidence.filter((verdict) => verdict.path[0] === 'Failing suite');
            expect(inside.filter((verdict) => verdict.name === 'the first test beneath the failing hook'), 'Verdicts for the first test beneath the failing hook').to.have.length.at.most(1);
            expect(inside.filter((verdict) => verdict.name === 'the second test beneath the failing hook'), 'Verdicts for the second test beneath the failing hook').to.have.length.at.most(1);
            expect(inside.filter((verdict) => verdict.name !== 'the first test beneath the failing hook' && verdict.name !== 'the second test beneath the failing hook'), 'Verdicts in the failing suite for anything but its tests: the failing hook leaves none').to.deep.equal([]);
        });
    });
});
