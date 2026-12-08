import * as path from 'node:path';
import { expect } from 'chai';
import { runTests } from '../../../../harness/src/index.ts';

describe('Driver', () => {
    // The wdio testrunner runs Mocha in each worker, so its driver registers on Mocha, and Mocha's
    // framework-facing fixtures serve it. Only its held failures, which its testrunner holds, are its own.
    const DRIVERS: Record<string, string> = { mocha: 'mocha', vitest: 'vitest', playwright: 'playwright', wdio: 'wdio' };
    const FRAMEWORKS: Record<string, string> = { mocha: 'mocha', vitest: 'vitest', playwright: 'playwright', wdio: 'mocha' };
    const driver = DRIVERS[`${process.env.VARIANT_RUNNER}`];
    const framework = FRAMEWORKS[`${process.env.VARIANT_RUNNER}`];

    const fixtures = 'adapters/driver/tests/acceptance/fixtures';
    const defaultProject = `${fixtures}/default`;

    const rejectionOf = async (call: Promise<unknown>): Promise<unknown> => {
        try {
            await call;
        }
        catch (error) {
            return error;
        }

        throw new Error('Expected runTests to reject, but it resolved');
    };

    const tracepointsOf = (trace: string[], test: string): string[] => trace.filter((tracepoint) => tracepoint.startsWith(`${test}: `));

    describe('Fixtures reach only the driver their runner\'s configuration sets', () => {
        it('Fixture loaded where no driver is set', async () => {
            const error = await rejectionOf(runTests({
                project: `${fixtures}/no-driver`,
                tests: ['reads-the-driver.spec.ts'],
            }));

            expect(error, 'The runner stopped as the fixture loaded, so runTests rejects with what it said').to.be.instanceOf(Error);
            expect((error as Error).message, 'The cause the runner stated: the entry point the configuration does not load').to.include('Exempla\'s entry point is not loaded in this process');
        });
    });

    describe('Driver suites are the framework\'s own suites', () => {
        it('Suite at the top level', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['suite-top-level.spec.ts'],
            });

            expect(result.evidence, 'Verdicts for a fixture registering a single test').to.have.lengthOf(1);
            expect(result.evidence[0].name, 'The name the fixture registered the test under').to.equal('the test at the top level');
            expect(result.evidence[0].path, 'The suite the test was registered in, and nothing else').to.deep.equal(['Top level suite']);
        });

        it('Suite nested inside another', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['suite-nested.spec.ts'],
            });

            expect(result.evidence.map((verdict) => [verdict.path, verdict.name]), 'Each enclosing suite, outermost first, and nothing else').to.deep.equal([
                [['Outer suite', 'Inner suite'], 'the test in the nested suite'],
            ]);
        });
    });

    describe('A collected suite is handed the file it belongs to', () => {
        it('Suite callback reading its file', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['suite-file.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the file its suite was handed, which is the absolute path of the fixture').to.deep.equal([
                `file: ${path.resolve(defaultProject, 'suite-file.spec.ts')}`,
            ]);
        });
    });

    describe('Driver tests are the framework\'s own tests', () => {
        it('Test whose function completes', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['test-completes.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'State the framework assigned the test whose function ran to completion').to.deep.equal([
                { name: 'the test whose function completes', state: 'passed' },
            ]);
        });

        it('Test whose function throws', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['test-throws.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'State the framework assigned the test whose function threw').to.deep.equal([
                { name: 'the test whose function throws', state: 'failed' },
            ]);
            // A runner may state the error's name before its message.
            expect(result.evidence[0].reason, 'The runner\'s stated reason: the message the fixture threw').to.match(/^(Error: )?the fixture test threw deliberately$/);
        });

        it('Test using its native arguments', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: [`${framework}/native-arguments.spec.ts`],
            });

            const nativeArgumentsOf: Record<string, (test: string) => string> = {
                mocha: (test) => `1 native argument, the context of "${test}"`,
                vitest: (test) => `1 native argument, the context of "${test}"`,
                playwright: (test) => `2 native arguments, the fixture browserName "chromium", the info of "${test}"`,
            };
            const nativeArguments = nativeArgumentsOf[framework];

            expect(result.trace, 'What each function\'s native arguments reported: the driver test\'s read as the native test\'s do, each naming its own test').to.have.members([
                `the native test: ${nativeArguments('the native test')}`,
                `the driver test: ${nativeArguments('the driver test')}`,
            ]);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'Both tests passed').to.have.deep.members([
                { name: 'the native test', state: 'passed' },
                { name: 'the driver test', state: 'passed' },
            ]);
        });
    });

    describe('Argument names are read by the framework\'s own rule', () => {
        it('Function asking for native arguments', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['argument-names.spec.ts'],
            });

            // Playwright reads the destructured names; Mocha and Vitest prepare no native argument on demand.
            const namesRead: Record<string, string[]> = { mocha: [], vitest: [], playwright: ['request', 'browserName'] };

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the names read from a function asking for request and browserName beside the caller\'s own').to.deep.equal([
                `argument names: ${JSON.stringify(namesRead[framework])}`,
            ]);
        });

        describe('Function asking for no native arguments', () => {
            const rows = [
                'a function destructuring only the caller\'s names',
                'a function taking no parameter',
                'a function with an empty destructuring before the per-test context',
            ];

            rows.forEach((row) => {
                it(row, async () => {
                    const result = await runTests({
                        project: defaultProject,
                        tests: ['argument-names-none.spec.ts'],
                    });

                    expect(result.evidence.map((verdict) => verdict.name), 'The fixture names a test after the names read from each function asking for none').to.include(`${row}: []`);
                });
            });
        });

        it('Function asking for native arguments in a form the framework refuses', async function () {
            // Mocha and Vitest read no names, so no form is refused.
            if (framework !== 'playwright') {
                this.skip();
            }

            const result = await runTests({
                project: defaultProject,
                tests: [`${framework}/argument-names-refused.spec.ts`],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the error thrown reading a function whose native arguments are not destructured').to.deep.equal([
                'refused: First argument must use the object destructuring pattern: helpers',
            ]);
        });
    });

    describe('Tests are handed the native arguments their argument names ask for', () => {
        it('Test asking for native arguments its function does not name', async function () {
            // Mocha and Vitest read no names, so a test asks for none.
            if (framework !== 'playwright') {
                this.skip();
            }

            const result = await runTests({
                project: defaultProject,
                tests: [`${framework}/unnamed-native-arguments.spec.ts`],
            });

            const nativeArguments = (test: string) => `the fixture browserName "chromium", the fixture request holding {"cookies":[],"origins":[]}, the info of "${test}"`;

            expect(result.trace, 'What each function\'s native arguments reported: the driver test\'s, asked for by name, read as the native test\'s do').to.have.members([
                `the native test: ${nativeArguments('the native test')}`,
                `the driver test: ${nativeArguments('the driver test')}`,
            ]);
        });
    });

    describe('A function called through the driver is handed the caller\'s helpers among the test\'s native arguments', () => {
        it('Function called with the caller\'s helpers', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: [`${framework}/called-function.spec.ts`],
            });

            // Vitest's expect names the test it was created for, so its own behaviour shows it is the test's.
            const calledWith: Record<string, { parameters: string; nativeArguments: (test: string) => string }> = {
                mocha: { parameters: '1 parameter', nativeArguments: (test) => `the context of "${test}"` },
                vitest: { parameters: '1 parameter', nativeArguments: (test) => `the context of "${test}", expect naming "Called function > ${test}"` },
                playwright: { parameters: '2 parameters', nativeArguments: (test) => `the fixture browserName "chromium", the info of "${test}"` },
            };
            const { parameters, nativeArguments } = calledWith[framework];

            expect(result.trace, 'What the called function reported of its parameters, read against the native test\'s').to.have.members([
                `the native test: ${nativeArguments('the native test')}`,
                `the driver test: the helper "from the caller", ${parameters}, ${nativeArguments('the driver test')}`,
            ]);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'Both tests passed').to.have.deep.members([
                { name: 'the native test', state: 'passed' },
                { name: 'the driver test', state: 'passed' },
            ]);
        });
    });

    describe('Native options govern a test as they govern a native test', () => {
        it('Test registered with a native option', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['native-option.spec.ts'],
            });

            // The harness supplies Vitest a retry and Playwright a skip, and Mocha none, so its test is registered with none.
            const verdictsWithTheOption: Record<string, string> = { mocha: 'failed', vitest: 'passed', playwright: 'skipped' };

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'Each test fails its first attempt: the option governs the verdict as it does a native test\'s, and the test without it fails').to.have.deep.members([
                { name: 'the test registered with the supplied option', state: verdictsWithTheOption[framework] },
                { name: 'the test registered without it', state: 'failed' },
            ]);
        });
    });

    describe('Placeholder tests are never run', () => {
        it('Placeholder test beside a running test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['placeholder-beside-running.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'One verdict per test: the placeholder test the framework never ran, the running test it did').to.deep.equal([
                { name: 'the placeholder test', state: 'skipped' },
                { name: 'the running test', state: 'passed' },
            ]);
            expect(result.trace, 'The before-each hook ran once, for the running test, and never for the placeholder test').to.deep.equal([
                'before each',
            ]);
        });
    });

    describe('Skipped suites are registered but never entered', () => {
        it('Skipped suite beside a running test', async () => {
            const fixture = `${framework}/skipped-suite-beside-running.spec.ts`;
            const result = await runTests({
                project: defaultProject,
                tests: [fixture],
            });

            // A runner may collect a file in more than one process, so the suite callback is claimed to run, not how often.
            const callback = `the skipped suite's callback: ${path.resolve(defaultProject, fixture)}`;

            expect(result.trace, 'The skipped suite\'s callback ran, handed the absolute path of its file, registering its hooks').to.include(callback);
            expect(result.trace.filter((tracepoint) => tracepoint !== callback), 'Neither hook in the skipped suite ran: the running test is the only other tracepoint').to.deep.equal(['the running test']);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'One verdict, for the running test').to.deep.equal([
                { name: 'the running test', state: 'passed' },
            ]);
            expect(result.exitCode, 'The runner ruled the run passed').to.equal(0);
        });
    });

    describe('The test-ended hook runs for each test when the framework is done with its function', () => {
        it('Function that throws', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['test-ended-throws.spec.ts'],
            });

            expect(trace, 'The test-ended hook ran after the function concluded by throwing').to.deep.equal([
                'the function concludes',
                'test-ended',
            ]);
        });

        it('Function the framework cuts short', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${framework}/test-ended-cut-short.spec.ts`],
            });

            const tracepoints = trace;

            expect(tracepoints, 'The test-ended hook ran').to.include('test-ended');
            expect(tracepoints[0], 'Nothing was traced before the test-ended hook: the function had not concluded when the framework ruled').to.equal('test-ended');
        });

        it('Tests in nested suites', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['test-ended-nested.spec.ts'],
            });

            expect(tracepointsOf(trace, 'the outer test'), 'The test-ended hook ran once, after the test in the suite it was registered in').to.deep.equal([
                'the outer test: the test',
                'the outer test: test-ended',
            ]);
            expect(tracepointsOf(trace, 'the inner test'), 'The test-ended hook ran once, after the test in the nested suite').to.deep.equal([
                'the inner test: the test',
                'the inner test: test-ended',
            ]);
            expect(tracepointsOf(trace, 'the doubly nested test'), 'The test-ended hook ran once, after the test in the doubly nested suite').to.deep.equal([
                'the doubly nested test: the test',
                'the doubly nested test: test-ended',
            ]);
            expect(trace, 'Every tracepoint the run recorded: the three tests\' and no other').to.have.lengthOf(6);
        });

        it('Placeholder test beside a test-ended hook', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['test-ended-beside-placeholder.spec.ts'],
            });

            expect(trace, 'The test-ended hook ran once, for the running test, and never for the placeholder test').to.deep.equal([
                'the running test',
                'test-ended',
            ]);
        });
    });

    describe('The test-ended hook runs before later after-each hooks in its suite', () => {
        it('After-each hook registered after the callback', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${framework}/test-ended-completes.spec.ts`],
            });

            expect(trace, 'The test-ended hook ran after the function concluded and before the after-each hook registered after it').to.deep.equal([
                'the function concludes',
                'test-ended',
                'after each',
            ]);
        });

        it('After-each hook in a nested suite', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${framework}/test-ended-nested-after-each.spec.ts`],
            });

            expect(trace, 'The nested suite\'s after-each hook ran before the test-ended hook registered in the outer suite').to.deep.equal([
                'the function concludes',
                'nested after each',
                'test-ended',
            ]);
        });
    });

    describe('The driver reports the failures held against a test since its function started', () => {
        // Mocha's ecosystem offers neither soft assertions nor expected failures, so the scenarios about them are skipped
        // there. The WebdriverIO testrunner offers soft assertions on Mocha, but no expected failures.
        const doesNotApplyTo: Record<string, string[]> = {
            'Function with a failed soft assertion': ['mocha'],
            'Function with several failed soft assertions': ['mocha'],
            'Soft assertion failing on an earlier attempt': ['mocha'],
            'Soft assertion failing in a before-each hook': ['mocha'],
            'Expected failure whose checks all pass': ['mocha', 'wdio'],
        };

        const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): void => {
            if (doesNotApplyTo[scenario]?.includes(driver)) {
                test.skip();
            }
        };

        type Failure = { name: string; message: string; stack: string };

        const readAt = (trace: string[], moment: string): Failure[] => {
            const tracepoint = trace.find((recorded) => recorded.startsWith(`${moment}: `));

            expect(tracepoint, `What the driver reported ${moment}`).to.not.equal(undefined);

            return JSON.parse(tracepoint!.slice(moment.length + 2)) as Failure[];
        };

        const softFailureOf: Record<string, (label: string, expected: number) => Omit<Failure, 'stack'>> = {
            vitest: (label, expected) => ({ name: 'AssertionError', message: `${label}: expected 1 to be ${expected} // Object.is equality` }),
            // Playwright holds no name, only a message prefixed with one (1.63.0).
            playwright: (label, expected) => ({ name: 'Error', message: `${label}\n\nexpect(received).toBe(expected) // Object.is equality\n\nExpected: ${expected}\nReceived: 1` }),
            // expect-webdriverio's expect takes no message, so the fixtures pass the label as the value received (6.1.0).
            wdio: (label, expected) => ({ name: 'Error', message: `expect(received).toBe(expected) // Object.is equality\n\nExpected: ${expected}\nReceived: "${label}"` }),
        };

        it('Function whose checks all pass', async () => {
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['held-failures-passing.spec.ts'],
            });

            expect(readAt(trace, 'as it completes'), 'The failures the driver reported as the function completed').to.deep.equal([]);
        });

        it('Function with a failed soft assertion', async function () {
            skipWhereItDoesNotApply(this, 'Function with a failed soft assertion');

            const fixture = `${driver}/held-failures-soft.spec.ts`;
            // A framework that colours its messages only where the terminal shows colour colours them here.
            const { trace } = await runTests({
                project: defaultProject,
                tests: [fixture],
                env: { FORCE_COLOR: '1' },
            });

            const failures = readAt(trace, 'straight after the assertion');

            expect(failures.map(({ name, message }) => ({ name, message })), 'The failure the driver reported straight after the soft assertion, by name and message').to.deep.equal([
                softFailureOf[driver]('the-soft-assertion', 2),
            ]);
            expect(failures[0].stack, 'The failure\'s stack trace, through the line of the fixture that made the assertion').to.include(path.resolve(defaultProject, fixture));
            expect(failures[0].message, 'The message carries no terminal formatting').to.not.include('\u001b[');
        });

        it('Function with several failed soft assertions', async function () {
            skipWhereItDoesNotApply(this, 'Function with several failed soft assertions');

            const fixture = `${driver}/held-failures-several.spec.ts`;
            const { trace } = await runTests({
                project: defaultProject,
                tests: [fixture],
            });

            const failures = readAt(trace, 'as it completes');

            expect(failures.map(({ name, message }) => ({ name, message })), 'Each failure the driver reported, in the order the assertions failed').to.deep.equal([
                softFailureOf[driver]('the-first-soft-assertion', 2),
                softFailureOf[driver]('the-second-soft-assertion', 3),
            ]);
            failures.forEach(({ stack }, index) => {
                expect(stack, `Failure ${index + 1}'s stack trace, through the fixture that made the assertion`).to.include(path.resolve(defaultProject, fixture));
            });
        });

        it('Soft assertion failing on an earlier attempt', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing on an earlier attempt');

            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${driver}/held-failures-retried.spec.ts`],
            });

            expect(readAt(trace, 'attempt 1').map(({ name, message }) => ({ name, message })), 'The failure the driver reported on the first attempt').to.deep.equal([
                softFailureOf[driver]('the-first-attempt-soft-assertion', 2),
            ]);
            expect(readAt(trace, 'attempt 2'), 'The failures the driver reported on the retry: none, the first attempt\'s left behind').to.deep.equal([]);
        });

        it('Soft assertion failing in a before-each hook', async function () {
            skipWhereItDoesNotApply(this, 'Soft assertion failing in a before-each hook');

            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${driver}/held-failures-before-each.spec.ts`],
            });

            expect(readAt(trace, 'as it completes'), 'The failures the driver reported as the function completed: none, the hook\'s held before the function started').to.deep.equal([]);
        });

        it('Expected failure whose checks all pass', async function () {
            skipWhereItDoesNotApply(this, 'Expected failure whose checks all pass');

            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${driver}/held-failures-expected-failure.spec.ts`],
            });

            expect(readAt(trace, 'as it completes'), 'The failures the driver reported as the function completed: none, whatever the framework expects of the test').to.deep.equal([]);
        });
    });

    describe('A skip stops the current test as not run', () => {
        it('Test skipped partway through its function', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['skip.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The skipped test reported as skipped, never failed, and the running test beside it as passed').to.deep.equal([
                { name: 'the test that skips itself partway through its function', state: 'skipped' },
                { name: 'the running test', state: 'passed' },
            ]);
        });
    });

    describe('The driver reports the skip the framework holds against a test', () => {
        // Mocha's skip takes no reason, so the scenario about a skip with one is skipped there.
        const doesNotApplyTo: Record<string, string[]> = {
            'Skip with a reason': ['mocha', 'wdio'],
        };

        const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): void => {
            if (doesNotApplyTo[scenario]?.includes(driver)) {
                test.skip();
            }
        };

        const reportedFor = (trace: string[], test: string): unknown => {
            const [tracepoint] = tracepointsOf(trace, test);

            expect(tracepoint, `What the driver reported for ${test}`).to.not.equal(undefined);

            return JSON.parse(tracepoint.slice(test.length + 2));
        };

        // Playwright skips a test through fixme as through skip.
        const reasonsGiven: Record<string, Record<string, string>> = {
            vitest: { 'the test that skips itself with a reason': 'the-skip-reason' },
            playwright: {
                'the test that skips itself with a reason': 'the-skip-reason',
                'the test that marks itself fixme with a reason': 'the-fixme-reason',
            },
        };

        it('Skip with a reason', async function () {
            skipWhereItDoesNotApply(this, 'Skip with a reason');

            const { trace } = await runTests({
                project: defaultProject,
                tests: [`${framework}/skip-with-reason.spec.ts`],
            });

            Object.entries(reasonsGiven[framework]).forEach(([test, reason]) => {
                expect(reportedFor(trace, test), `What the driver reported for ${test}: skipped, with the reason`).to.deep.equal({ reason });
            });
        });

        it('Skip without a reason', async () => {
            const test = 'the test that skips itself without a reason';
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['skip-without-reason.spec.ts'],
            });

            expect(reportedFor(trace, test), `What the driver reported for ${test}: skipped, with no reason`).to.deep.equal({});
        });

        it('Throw other than a skip', async () => {
            const test = 'the test whose function throws';
            const { trace } = await runTests({
                project: defaultProject,
                tests: ['non-skip-throw.spec.ts'],
            });

            expect(reportedFor(trace, test), `What the driver reported for ${test}: no skip`).to.equal(null);
        });
    });

    describe('A cancelled skip leaves the test\'s verdict to what its function does next', () => {
        it('Skip cancelled before the function throws', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['skip-cancelled.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'State the framework assigned the test whose skip was cancelled before it threw').to.deep.equal([
                { name: 'the test whose skip is cancelled', state: 'failed' },
            ]);
            // A runner may state the error's name before its message.
            expect(result.evidence[0].reason, 'The runner\'s stated reason: the error thrown after the skip was cancelled').to.match(/^(Error: )?the fixture test threw after cancelling its skip$/);
        });
    });

    describe('Every hook execution resolves to the test it serves', () => {
        it('Hooks resolving their test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: [`${framework}/identity.spec.ts`],
            });

            expect(result.evidence.map((verdict) => [verdict.path, verdict.name, verdict.state]), 'Every test the fixture registered, at its own coordinates, passed, and no verdict beyond them').to.deep.equal([
                [['Outer suite'], 'the outer test', 'passed'],
                [['Outer suite'], 'the test with a shared name', 'passed'],
                [['Outer suite', 'Inner suite'], 'the inner test', 'passed'],
                [['Outer suite', 'Inner suite'], 'the test with a shared name', 'passed'],
                [['Outer suite', 'Inner suite', 'Doubly nested suite'], 'the test with a shared name', 'passed'],
            ]);
            expect(result.exitCode, 'Exit code the runner produced: zero, so no hook threw either').to.equal(0);
        });
    });
});
