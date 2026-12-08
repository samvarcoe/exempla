import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import { runTests } from '../../../src/index.ts';
import type { RunFailure } from '../../../src/index.ts';
import { traceHook } from '../../../src/trace.ts';

describe('Harness', () => {
    const runner = `${process.env.VARIANT_RUNNER}`;

    const fixtures = `adapters/harness/tests/acceptance/fixtures/${runner}`;
    const defaultProject = `${fixtures}/default`;

    const modes: Record<string, string> = {
        mocha: 'serial, parallel',
        vitest: 'serial, parallel, concurrent, non-isolated, threads',
        playwright: 'serial, parallel, fully-parallel',
        wdio: 'serial, parallel',
    };

    const rejectionOf = async (call: Promise<unknown>): Promise<unknown> => {
        try {
            await call;
        }
        catch (error) {
            return error;
        }

        throw new Error('Expected runTests to reject, but it resolved');
    };

    const markerFile = (): string => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'adapters-marker-')), 'marker.txt');

    const tracepointsOf = (trace: string[], test: string): string[] => trace.filter((tracepoint) => tracepoint.startsWith(`${test}: `));

    const entriesOf = (trace: string[]): string[][] => {
        const entries = new Map<string, string[]>();

        for (const marked of trace) {
            const [, entry, tracepoint] = /^\[([\d.]+)\] (.*)$/.exec(marked)!;
            entries.set(entry, [...entries.get(entry) ?? [], tracepoint]);
        }

        return [...entries.values()];
    };

    const expectHooksAtEveryScope = (trace: string[]): void => {
        const entries = entriesOf(trace);
        const tracepoints = entries.flat();

        expect(tracepointsOf(tracepoints, 'the outer test'), 'The per-test hooks around the outer test, in lifecycle order').to.deep.equal([
            'the outer test: outer before each',
            'the outer test: the test',
            'the outer test: outer after each',
        ]);
        expect(tracepointsOf(tracepoints, 'the inner test'), 'The per-test hooks of both scopes around the inner test, in lifecycle order').to.deep.equal([
            'the inner test: outer before each',
            'the inner test: inner before each',
            'the inner test: the test',
            'the inner test: inner after each',
            'the inner test: outer after each',
        ]);

        for (const entry of entries) {
            const inner = tracepointsOf(entry, 'the inner test');

            expect(entry.at(0), 'The first tracepoint of an entry').to.equal('outer before all');
            expect(entry.at(-1), 'The last tracepoint of an entry').to.equal('outer after all');

            if (inner.length > 0) {
                expect(entry.indexOf('inner before all'), 'Where the inner suite\'s before-all hook ran, against the inner test\'s first tracepoint').to.be.below(entry.indexOf(inner[0]));
                expect(entry.indexOf('inner after all'), 'Where the inner suite\'s after-all hook ran, against the inner test\'s last tracepoint').to.be.above(entry.indexOf(inner.at(-1)!));
            }
            else {
                expect(entry.filter((tracepoint) => tracepoint.startsWith('inner ')), 'The inner suite\'s hooks in an entry that ran none of its tests').to.deep.equal([]);
            }

            expect(entry.filter((tracepoint) => !tracepoint.startsWith('the ')).sort(), 'Each scope\'s hooks, once in an entry that ran a test beneath the scope').to.deep.equal(inner.length > 0
                ? ['inner after all', 'inner before all', 'outer after all', 'outer before all']
                : ['outer after all', 'outer before all']);
        }

        expect(tracepoints.filter((tracepoint) => tracepoint.startsWith('the ')).sort(), 'Every per-test tracepoint the fixture registered, each once across the entries, and no other').to.deep.equal([
            'the inner test: inner after each',
            'the inner test: inner before each',
            'the inner test: outer after each',
            'the inner test: outer before each',
            'the inner test: the test',
            'the outer test: outer after each',
            'the outer test: outer before each',
            'the outer test: the test',
        ]);
    };

    describe('The project\'s configuration governs the run', () => {
        it('Configuration selecting the run\'s files', async () => {
            const result = await runTests({
                project: `${fixtures}/selects-its-files`,
            });

            expect(result.evidence.map((verdict) => verdict.name).sort(), 'Every test in the files the configuration selects, and nothing from the file beside them').to.deep.equal([
                'the first selected file\'s test',
                'the second selected file\'s test',
            ]);
        });

        it('Configuration loading a setup file', async () => {
            const result = await runTests({
                project: `${fixtures}/loads-setup`,
                tests: ['observes-setup.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the value the setup file established').to.deep.equal([
                'setup: established by the setup file',
            ]);
        });

        it('Configuration setting a run option', async () => {
            const result = await runTests({
                project: `${fixtures}/sets-a-retry`,
                tests: ['fails-once.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The state the runner assigned the test its configuration gave a retry').to.deep.equal([
                { name: 'the fixture test fails once and then passes', state: 'passed' },
            ]);
        });

        it('Paths relative to the project', async () => {
            const result = await runTests({
                project: `${fixtures}/resolves-paths`,
                tests: ['resolves-marker.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The directory the fixture resolved its relative path against: the project\'s own').to.deep.equal([
                `resolved: ${path.resolve(fixtures, 'resolves-paths', 'marker.txt')}`,
            ]);
        });
    });

    describe('A run executes on the variant the launch\'s environment names', () => {
        it('Variant named by the caller\'s environment', async () => {
            const mode = process.env.VARIANT_MODE;

            const result = await runTests({
                project: defaultProject,
                tests: ['observes-runner-variant.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the mode it ran in and the variant it read from its environment').to.deep.equal([
                `mode: ${mode}, VARIANT_RUNNER: ${runner}, VARIANT_MODE: ${mode}`,
            ]);
        });

        it('Project whose configuration contradicts the execution mode', async () => {
            const mode = process.env.VARIANT_MODE;

            const result = await runTests({
                project: `${fixtures}/contradicts-${mode}`,
                tests: ['observes-mode.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the mode it ran in, whatever its configuration set').to.deep.equal([
                `mode: ${mode}`,
            ]);
        });

        it('Variant named in the environment given to runTests', async () => {
            // Both modes, so one launch always names a variant other than the suite's own.

            const serial = await runTests({
                project: defaultProject,
                tests: ['observes-runner-variant.spec.ts'],
                env: { VARIANT_RUNNER: `${runner}`, VARIANT_MODE: 'serial' },
            });
            const parallel = await runTests({
                project: defaultProject,
                tests: ['observes-runner-variant.spec.ts'],
                env: { VARIANT_RUNNER: `${runner}`, VARIANT_MODE: 'parallel' },
            });

            expect(serial.evidence.map((verdict) => verdict.name), 'The mode the run launched naming serial ran in, and the variant it read').to.deep.equal([
                `mode: serial, VARIANT_RUNNER: ${runner}, VARIANT_MODE: serial`,
            ]);
            expect(parallel.evidence.map((verdict) => verdict.name), 'The mode the run launched naming parallel ran in, and the variant it read').to.deep.equal([
                `mode: parallel, VARIANT_RUNNER: ${runner}, VARIANT_MODE: parallel`,
            ]);
        });
    });

    describe('What the harness is given reaches the run', () => {
        it('Run naming several test files', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['named-files/first.spec.ts', 'named-files/second.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name).sort(), 'Every test in both named files, and no verdict beyond them').to.deep.equal([
                'the first file\'s closing test',
                'the first file\'s opening test',
                'the second file\'s closing test',
                'the second file\'s opening test',
            ]);
        });

        it('Run with environment variables', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['environment.spec.ts'],
                env: { ADAPTERS_FIXTURE_GREETING: 'hello from the spec' },
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the variable it read from the environment').to.deep.equal([
                'greeting: hello from the spec',
            ]);
        });
    });

    describe('A run executes the hooks its test files register', () => {
        it('Hooks at every scope', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['hooks-at-every-scope.spec.ts'],
            });

            expectHooksAtEveryScope(result.trace);
        });
    });

    describe('Hooks registered through the harness are the launched runner\'s own hooks', () => {
        it('Hooks registered through the harness at every scope', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['hooks-through-the-harness.spec.ts'],
            });

            // The fixture names each per-test tracepoint for the test it read off the context its hook was handed.
            expectHooksAtEveryScope(result.trace);
        });
    });

    describe('The harness names the test a test function serves', () => {
        it('Test functions reading their test\'s name', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['reads-test-names.spec.ts'],
            });

            expect(result.evidence.map((verdict) => [verdict.path, verdict.name, verdict.state]), 'Every test the fixture registered passed, each throwing unless the harness named it, and no verdict beyond them').to.deep.equal([
                [['Outer suite'], 'the outer test', 'passed'],
                [['Outer suite', 'Inner suite'], 'the inner test', 'passed'],
                [['Outer suite', 'Inner suite', 'Doubly nested suite'], 'the doubly nested test', 'passed'],
            ]);
        });
    });

    describe('The harness supplies a native option the running framework governs tests by', () => {
        // Vitest's option retries the test and Playwright's skips it. Mocha takes no native options,
        // and the wdio testrunner runs Mocha, so neither supplies one.
        const verdictsWithTheOption: Record<string, string> = { vitest: 'passed', playwright: 'skipped' };

        it('Test registered with the supplied native option', async function () {
            const governed = verdictsWithTheOption[runner];

            if (governed === undefined) {
                this.skip();
            }

            const result = await runTests({
                project: defaultProject,
                tests: ['supplied-native-option.spec.ts'],
            });

            const stateOf = (name: string) => result.evidence.find((verdict) => verdict.name === name)?.state;

            expect(stateOf('the test registered without it'), 'The verdict of a test failing its first attempt, registered without the option').to.equal('failed');
            expect(stateOf('the test registered with the supplied option'), 'The verdict of the same test registered with the supplied option, which the option governed').to.equal(governed);
        });

        it('Runner whose framework takes no native options', async function () {
            if (verdictsWithTheOption[runner] !== undefined) {
                this.skip();
            }

            const result = await runTests({
                project: defaultProject,
                tests: ['supplies-no-native-option.spec.ts'],
            });

            expect(result.evidence.map((verdict) => [verdict.name, verdict.state]), 'The verdict of a test throwing if the harness supplied a native option').to.deep.equal([
                ['the test reading the native option', 'passed'],
            ]);
        });
    });

    describe('runTests returns what the run produced', () => {
        it('Run whose tests all pass', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['all-pass.spec.ts'],
            });

            expect(result.exitCode, 'Exit code the runner produced for a run whose tests all passed').to.equal(0);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The state the runner assigned each of the fixture\'s two tests').to.deep.equal([
                { name: 'the fixture\'s first passing test', state: 'passed' },
                { name: 'the fixture\'s second passing test', state: 'passed' },
            ]);
            expect(result.trace, 'Tracepoints runTests returns for a run whose fixtures recorded none').to.deep.equal([]);
        });

        it('Run containing a failing test', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['contains-failure.spec.ts'],
            });

            expect(result.exitCode, 'Exit code the runner produced for a run holding a failing test').to.not.equal(0);
            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The failing test reported as failed, and the test beside it as passed').to.deep.equal([
                { name: 'the fixture test passes', state: 'passed' },
                { name: 'the fixture test fails', state: 'failed' },
            ]);
        });

        it('Test files recording tracepoints', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['records-tracepoints/first.spec.ts', 'records-tracepoints/second.spec.ts'],
            });

            expect(tracepointsOf(result.trace, 'first file, opening test'), 'The first file\'s opening test\'s tracepoints, in the order they were recorded').to.deep.equal([
                'first file, opening test: before each',
                'first file, opening test: the test',
                'first file, opening test: after each',
            ]);
            expect(tracepointsOf(result.trace, 'first file, closing test'), 'The first file\'s closing test\'s tracepoints, in the order they were recorded').to.deep.equal([
                'first file, closing test: before each',
                'first file, closing test: the test',
                'first file, closing test: after each',
            ]);
            expect(tracepointsOf(result.trace, 'second file, opening test'), 'The second file\'s opening test\'s tracepoints, in the order they were recorded').to.deep.equal([
                'second file, opening test: before each',
                'second file, opening test: the test',
                'second file, opening test: after each',
            ]);
            expect(tracepointsOf(result.trace, 'second file, closing test'), 'The second file\'s closing test\'s tracepoints, in the order they were recorded').to.deep.equal([
                'second file, closing test: before each',
                'second file, closing test: the test',
                'second file, closing test: after each',
            ]);
            expect([...result.trace].sort(), 'Every tracepoint runTests returns: both files\' and no other').to.deep.equal([
                'first file, closing test: after each',
                'first file, closing test: before each',
                'first file, closing test: the test',
                'first file, opening test: after each',
                'first file, opening test: before each',
                'first file, opening test: the test',
                'second file, closing test: after each',
                'second file, closing test: before each',
                'second file, closing test: the test',
                'second file, opening test: after each',
                'second file, opening test: before each',
                'second file, opening test: the test',
            ]);
        });
    });

    describe('A tracepoint is recorded only in a run the harness launched', () => {
        it('Tracepoint recorded outside a launched run', () => {
            expect(() => traceHook('before all'), 'Recording a tracepoint in the spec\'s own process').to.throw('Tracepoint recorded outside a run the harness launched: before all');
        });
    });

    describe('runTests throws if the run fails outside its tests', () => {
        describe('Environment naming no variant', () => {
            // `env` can name a variable but not remove one, so the unset rows delete the suite's own.
            // The process guard restores it.
            it('no runner', async () => {
                const marker = markerFile();
                delete process.env.VARIANT_RUNNER;

                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['writes-marker.spec.ts'],
                    env: { ADAPTERS_FIXTURE_MARKER: marker },
                }));

                expect((error as Error).message, 'The refusal names the variable left unset and the runners it could name').to.equal('VARIANT_RUNNER is not set (runners: mocha, vitest, playwright, wdio)');
                expect(fs.existsSync(marker), 'Whether the fixture\'s test ran and left its mark').to.equal(false);
            });

            it('no execution mode', async () => {
                const marker = markerFile();
                delete process.env.VARIANT_MODE;

                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['writes-marker.spec.ts'],
                    env: { ADAPTERS_FIXTURE_MARKER: marker },
                }));

                expect((error as Error).message, 'The refusal names the variable left unset and the modes its runner offers').to.equal(`VARIANT_MODE is not set (available modes for ${runner}: ${modes[runner]})`);
                expect(fs.existsSync(marker), 'Whether the fixture\'s test ran and left its mark').to.equal(false);
            });

            it('a runner matching none', async () => {
                const marker = markerFile();

                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['writes-marker.spec.ts'],
                    env: { ADAPTERS_FIXTURE_MARKER: marker, VARIANT_RUNNER: 'nonesuch' },
                }));

                expect((error as Error).message, 'The refusal names the variable, the name it held, and the runners it could name').to.equal('VARIANT_RUNNER names no runner: "nonesuch" (runners: mocha, vitest, playwright, wdio)');
                expect(fs.existsSync(marker), 'Whether the fixture\'s test ran and left its mark').to.equal(false);
            });

            it('an execution mode the runner does not offer', async () => {
                // A mode another runner offers, so a call validating against every runner's modes fails here too.
                const marker = markerFile();

                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['writes-marker.spec.ts'],
                    env: { ADAPTERS_FIXTURE_MARKER: marker, VARIANT_RUNNER: 'mocha', VARIANT_MODE: 'threads' },
                }));

                expect((error as Error).message, 'The refusal names the value, the runner, and the modes it offers').to.equal('"threads" is not a valid mode for mocha (available modes: serial, parallel)');
                expect(fs.existsSync(marker), 'Whether the fixture\'s test ran and left its mark').to.equal(false);
            });
        });

        it('Project that does not exist', async () => {
            const error = await rejectionOf(runTests({
                project: `${fixtures}/no-such-project`,
            }));

            expect((error as Error).message, 'The failure names the project that was missing, as it was given, the same wording on every runner').to.equal(`Project does not exist: ${fixtures}/no-such-project`);
        });

        describe('Project without configuration in the form a consumer writes', () => {
            it('no configuration at all', async () => {
                const error = await rejectionOf(runTests({
                    project: `${fixtures}/no-configuration`,
                }));

                expect((error as Error).message, 'The failure names the runner whose convention was applied and the project it was applied to').to.equal(`No ${runner} configuration found in project: ${fixtures}/no-configuration`);
            });

            it('configuration only in another form its runner accepts', async () => {
                const error = await rejectionOf(runTests({
                    project: `${fixtures}/other-form-only`,
                }));

                expect((error as Error).message, 'The failure names the runner whose convention was applied and the project it was applied to').to.equal(`No ${runner} configuration found in project: ${fixtures}/other-form-only`);
            });
        });

        it('Test file that does not exist', async () => {
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['no-such-file.spec.ts'],
            }));

            expect((error as Error).message, 'The failure names the test file that was missing, as it was given, the same wording on every runner').to.equal('Test file does not exist: no-such-file.spec.ts');
        });

        describe('Test file that throws as it loads', () => {
            it('at the top level', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['throws-at-top-level.spec.ts'],
                }));

                expect(error, 'What runTests rejected with').to.be.instanceOf(Error);
                expect((error as Error).message, 'The file\'s own error, in what runTests rejected with').to.include('the fixture refuses to load');
            });

            it('in a suite callback as it registers', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['throws-in-suite-callback.spec.ts'],
                }));

                expect(error, 'What runTests rejected with').to.be.instanceOf(Error);
                expect((error as Error).message, 'The suite callback\'s own error, in what runTests rejected with').to.include('the suite refuses to register');
            });
        });

        it('Test file that throws a value with no message as it loads', async () => {
            // Each runner words such a value differently, so the message is not claimed.
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['throws-messageless-value.spec.ts'],
            }));

            expect(error, 'What runTests rejected with').to.be.instanceOf(Error);
        });

        it('Run with no test files', async () => {
            const error = await rejectionOf(runTests({
                project: `${fixtures}/no-test-files`,
            }));

            expect((error as Error).message, 'The failure states there was nothing to run, in Mocha\'s own words on every runner').to.include('No test files found');
        });

        it('Runner process killed by a signal', async () => {
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['killed-by-signal.spec.ts'],
            }));

            expect((error as Error).message, 'The failure names the signal that killed the runner, the same wording on every runner').to.equal('Run killed by signal: SIGKILL');
        });

        describe('Tracepoints recorded before the run failed', () => {
            // A runner may load a file more than once, so the claim is the tracepoint, not its count.
            it('throws as it loads', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['fails-after-recording/throws-as-it-loads.spec.ts'],
                })) as RunFailure;

                expect(error, 'What runTests rejected with').to.be.instanceOf(Error);
                expect(error.message, 'The file\'s own error, in what runTests rejected with').to.include('the fixture refuses to load after recording');
                expect(error.trace, 'The tracepoint the file recorded before it threw').to.include('recorded as the file loads');
                expect(error.trace.filter((tracepoint) => tracepoint !== 'recorded as the file loads'), 'No tracepoint the file did not record').to.deep.equal([]);
            });

            it('kills its own process with a signal', async () => {
                const error = await rejectionOf(runTests({
                    project: defaultProject,
                    tests: ['fails-after-recording/kills-its-process.spec.ts'],
                })) as RunFailure;

                expect(error, 'What runTests rejected with').to.be.instanceOf(Error);
                expect(error.message, 'The failure names the signal that killed the process').to.equal('Run killed by signal: SIGKILL');
                expect(error.trace, 'The tracepoint the test recorded before its process died, and no other').to.deep.equal([
                    'recorded before the process died',
                ]);
            });
        });
    });

    describe('One run cannot affect the result of another', () => {
        it('Run following one launched with environment variables', async () => {
            // The caller's own value; the process guard restores it.
            process.env.ADAPTERS_FIXTURE_GREETING = 'the caller\'s own value';

            await runTests({
                project: defaultProject,
                tests: ['env-isolation/earlier-run.spec.ts'],
                env: { ADAPTERS_FIXTURE_GREETING: 'overridden by the earlier run', ADAPTERS_FIXTURE_FURTHER: 'set by the earlier run' },
            });

            const result = await runTests({
                project: defaultProject,
                tests: ['env-isolation/further-run.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after the two variables the further run found: the caller\'s own value, and nothing for the one the earlier run set').to.deep.equal([
                'greeting: the caller\'s own value, further: unset',
            ]);
        });

        it('Run following a completed run', async () => {
            await runTests({
                project: defaultProject,
                tests: ['result-isolation/earlier-run.spec.ts'],
            });

            const result = await runTests({
                project: defaultProject,
                tests: ['result-isolation/further-run.spec.ts'],
            });

            expect(result.evidence.map((verdict) => ({ name: verdict.name, state: verdict.state })), 'The further run\'s own two tests, and none of the earlier run\'s verdicts').to.deep.equal([
                { name: 'the further run\'s first test', state: 'passed' },
                { name: 'the further run\'s second test', state: 'passed' },
            ]);
            // A runner may enter the suite once per worker, so the before-all tracepoint can repeat.
            expect([...new Set(result.trace)].sort(), 'The further run\'s own tracepoints, and none the earlier run recorded').to.deep.equal([
                'further run: before all',
                'further run: the first test',
                'further run: the second test',
            ]);
            expect(result.trace.filter((tracepoint) => tracepoint !== 'further run: before all').sort(), 'Each of the further run\'s tests, once').to.deep.equal([
                'further run: the first test',
                'further run: the second test',
            ]);
            expect(result.exitCode, 'Exit code of a run whose tests all passed, whatever the earlier run\'s was').to.equal(0);
        });
    });
});
