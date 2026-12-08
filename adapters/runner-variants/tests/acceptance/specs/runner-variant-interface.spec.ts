import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import { runTests } from '../../../../harness/src/index.ts';
import type { RunFailure } from '../../../../harness/src/index.ts';

describe('Runner-Variant Interface', () => {
    // The interface is a Mocha interface, so its runs launch on Mocha whatever variant the suite runs on.
    const defaultProject = 'adapters/runner-variants/tests/acceptance/fixtures/default';
    const launchedOn = { VARIANT_RUNNER: 'mocha', VARIANT_MODE: 'serial' };

    const rejectionOf = async (call: Promise<unknown>): Promise<RunFailure> => {
        try {
            await call;
        }
        catch (error) {
            return error as RunFailure;
        }

        throw new Error('Expected runTests to reject, but it resolved');
    };

    describe('The variant list selects which variants run', () => {
        it('No variant list', async () => {
            delete process.env.VARIANTS;

            const result = await runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: launchedOn });

            expect(result.evidence.map((verdict) => verdict.path), 'The variants\' suites the run registered, in the order they ran').to.deep.equal([
                ['[mocha:serial]', 'Suite'],
                ['[wdio:parallel]', 'Suite'],
                ['[vitest:concurrent]', 'Suite'],
                ['[playwright:fully-parallel]', 'Suite'],
                ['[mocha:parallel]', 'Suite'],
                ['[wdio:serial]', 'Suite'],
                ['[vitest:serial]', 'Suite'],
                ['[vitest:parallel]', 'Suite'],
                ['[vitest:non-isolated]', 'Suite'],
                ['[vitest:threads]', 'Suite'],
                ['[playwright:serial]', 'Suite'],
                ['[playwright:parallel]', 'Suite'],
            ]);
        });

        it('Variant list naming a variant', async () => {
            const result = await runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: 'vitest:threads' } });

            expect(result.evidence.map((verdict) => verdict.path), 'The variants\' suites the run registered for "vitest:threads"').to.deep.equal([
                ['[vitest:threads]', 'Suite'],
            ]);
        });

        it('Variant list naming a runner', async () => {
            const result = await runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: 'playwright' } });

            expect(result.evidence.map((verdict) => verdict.path), 'The variants\' suites the run registered for "playwright", in the order they ran').to.deep.equal([
                ['[playwright:fully-parallel]', 'Suite'],
                ['[playwright:serial]', 'Suite'],
                ['[playwright:parallel]', 'Suite'],
            ]);
        });

        it('Variant list out of the variant matrix\'s order', async () => {
            const result = await runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: 'wdio:parallel,vitest,mocha:serial,wdio:serial' } });

            expect(result.evidence.map((verdict) => verdict.path), 'The variants\' suites the run registered for "wdio:parallel,vitest,mocha:serial,wdio:serial", in the order they ran').to.deep.equal([
                ['[mocha:serial]', 'Suite'],
                ['[wdio:parallel]', 'Suite'],
                ['[vitest:concurrent]', 'Suite'],
                ['[wdio:serial]', 'Suite'],
                ['[vitest:serial]', 'Suite'],
                ['[vitest:parallel]', 'Suite'],
                ['[vitest:non-isolated]', 'Suite'],
                ['[vitest:threads]', 'Suite'],
            ]);
        });

        // This and the next scenario cannot catch a variant registered twice. Its second import
        // returns the cached module, which registers nothing and so leaves no verdict.
        it('Variant list naming a variant twice', async () => {
            const result = await runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: 'vitest:threads,vitest:threads' } });

            expect(result.evidence.map((verdict) => verdict.path), 'The variants\' suites the run registered for "vitest:threads,vitest:threads"').to.deep.equal([
                ['[vitest:threads]', 'Suite'],
            ]);
        });

        it('Variant list naming a runner beside one of its own variants', async () => {
            const result = await runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: 'mocha:parallel,mocha' } });

            expect(result.evidence.map((verdict) => verdict.path), 'The variants\' suites the run registered for "mocha:parallel,mocha", in the order they ran').to.deep.equal([
                ['[mocha:serial]', 'Suite'],
                ['[mocha:parallel]', 'Suite'],
            ]);
        });
    });

    describe('Each variant runs the whole suite in isolation', () => {
        it('Several spec files run on several variants', async () => {
            // No runner or mode shared with the launch or each other, so a file reading another variant's fails.
            const variants = ['wdio:parallel', 'vitest:threads'];

            const result = await runTests({
                project: defaultProject,
                tests: ['loads-afresh/first.spec.ts', 'loads-afresh/second.spec.ts'],
                env: { ...launchedOn, VARIANTS: 'wdio:parallel,vitest:threads' },
            });

            expect(result.evidence.map((verdict) => ({ path: verdict.path, name: verdict.name, state: verdict.state })), 'Each file\'s tests beneath each variant\'s suite, named for the variant the file read at module scope and in its suite callback').to.deep.equal(variants.flatMap((variant) => [
                { path: [`[${variant}]`], name: `first: outside any suite, loaded on ${variant}`, state: 'passed' },
                { path: [`[${variant}]`], name: `second: outside any suite, loaded on ${variant}`, state: 'passed' },
                { path: [`[${variant}]`, 'First suite'], name: `first: in a suite, registered on ${variant}`, state: 'passed' },
                { path: [`[${variant}]`, 'Second suite'], name: `second: in a suite, registered on ${variant}`, state: 'passed' },
            ]));
            expect(result.trace, 'The tracepoints each file recorded beneath each variant\'s suite: its hooks, then each test\'s spec file and its module\'s count, each with the variant it ran on').to.deep.equal(variants.flatMap((variant) => [
                `first: before all, outside any suite, runs on ${variant}`,
                `second: before all, outside any suite, runs on ${variant}`,
                `first: outside any suite, runs on ${variant}, filed under loads-afresh/first.spec.ts, tests run in the file: 1`,
                `second: outside any suite, runs on ${variant}, filed under loads-afresh/second.spec.ts, tests run in the file: 1`,
                `first: before all, in a suite, runs on ${variant}`,
                `first: in a suite, runs on ${variant}, filed under loads-afresh/first.spec.ts, tests run in the file: 2`,
                `second: before all, in a suite, runs on ${variant}`,
                `second: in a suite, runs on ${variant}, filed under loads-afresh/second.spec.ts, tests run in the file: 2`,
            ]));
        });
    });

    describe('Spec files are queued once per variant in a parallel run', () => {
        it('Several spec files in a parallel run', async () => {
            // The fixtures' barrier makes the first two loads recorded the first two items queued.
            // A file queued once for every variant would load twice before its worker's first test.
            const loads = fs.mkdtempSync(path.join(os.tmpdir(), 'runner-variants-loads-'));

            const result = await runTests({
                project: 'adapters/runner-variants/tests/acceptance/fixtures/two-workers',
                tests: ['first.spec.ts', 'second.spec.ts'],
                env: { VARIANT_RUNNER: 'mocha', VARIANT_MODE: 'parallel', VARIANTS: 'wdio:parallel,vitest:threads', LOADS_DIRECTORY: loads },
            });
            const loadsRecorded = result.trace.filter((tracepoint) => tracepoint.includes(': loaded on '));

            expect(loadsRecorded.slice(0, 2), 'The loads of the first two items queued, which the two workers took first').to.have.members([
                'first: loaded on wdio:parallel',
                'second: loaded on wdio:parallel',
            ]);
            expect(loadsRecorded.slice(2), 'The loads of the items queued after the first two').to.have.members([
                'first: loaded on vitest:threads',
                'second: loaded on vitest:threads',
            ]);
            expect(result.trace.filter((tracepoint) => tracepoint.includes(': ran on ')), 'Each test, with the files its worker loaded since the worker\'s last test').to.have.members([
                'first: ran on vitest:threads, files loaded in its worker since its last test: 1',
                'second: ran on vitest:threads, files loaded in its worker since its last test: 1',
                'first: ran on wdio:parallel, files loaded in its worker since its last test: 1',
                'second: ran on wdio:parallel, files loaded in its worker since its last test: 1',
            ]);
            // A parallel run reports each item's verdicts as its worker finishes, in no set order.
            expect(result.evidence.map((verdict) => ({ path: verdict.path, name: verdict.name, state: verdict.state })), 'Each queued file\'s test beneath its variant\'s suite, named for the variant the file read at module scope and in its suite callback').to.have.deep.members([
                { path: ['[vitest:threads]', 'First suite'], name: 'first: loaded on vitest:threads, registered on vitest:threads', state: 'passed' },
                { path: ['[vitest:threads]', 'Second suite'], name: 'second: loaded on vitest:threads, registered on vitest:threads', state: 'passed' },
                { path: ['[wdio:parallel]', 'First suite'], name: 'first: loaded on wdio:parallel, registered on wdio:parallel', state: 'passed' },
                { path: ['[wdio:parallel]', 'Second suite'], name: 'second: loaded on wdio:parallel, registered on wdio:parallel', state: 'passed' },
            ]);
        });
    });

    describe('Unknown variant list entries fail the run', () => {
        describe('Variant list with an entry naming nothing', () => {
            // The file's one test records that it ran, so an empty trace shows the run failed before any test.
            const validNames = '(runners: mocha, wdio, vitest, playwright; variants: mocha:serial, wdio:parallel, vitest:concurrent, playwright:fully-parallel, mocha:parallel, wdio:serial, vitest:serial, vitest:parallel, vitest:non-isolated, vitest:threads, playwright:serial, playwright:parallel)';

            it('an empty variant list', async () => {
                const error = await rejectionOf(runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: '' } }));

                expect(error.message, 'The runner\'s report of why the run failed').to.include(`VARIANTS names no runner or runner variant: "" ${validNames}`);
                expect(error.trace, 'The tracepoints recorded before the run failed').to.deep.equal([]);
            });

            it('a variant list with an entry matching no runner or variant', async () => {
                // The valid entry beside it shows one bad entry fails the whole run.
                const error = await rejectionOf(runTests({ project: defaultProject, tests: ['one-test.spec.ts'], env: { ...launchedOn, VARIANTS: 'mocha:serial,mocha:paralel' } }));

                expect(error.message, 'The runner\'s report of why the run failed').to.include(`VARIANTS names no runner or runner variant: "mocha:paralel" ${validNames}`);
                expect(error.trace, 'The tracepoints recorded before the run failed').to.deep.equal([]);
            });
        });
    });
});
