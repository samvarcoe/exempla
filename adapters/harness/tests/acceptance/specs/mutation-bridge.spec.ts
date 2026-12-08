import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import type { InstrumenterContext } from '@stryker-mutator/api/core';
import { disableMutationBridge, enableMutationBridge, runTests } from '../../../src/index.ts';

describe('Mutation Bridge', () => {
    const fixtures = `adapters/harness/tests/acceptance/fixtures/${process.env.VARIANT_RUNNER}`;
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

    const verdictsByFile = (evidence: { path: string[]; name: string }[]) =>
        evidence
            .map((verdict) => ({ path: verdict.path, name: verdict.name }))
            .sort((first, second) => first.path[0].localeCompare(second.path[0]));

    describe('Every process in a mutant run shares its mutant and hit count', () => {
        it('Mutant run across several test files', async () => {
            const context: InstrumenterContext = { activeMutant: 'the-mutant-being-tested', hitLimit: 250, hitCount: 5 };
            enableMutationBridge(context);

            const result = await runTests({
                project: defaultProject,
                tests: ['mutation/mutant-run/first.spec.ts', 'mutation/mutant-run/second.spec.ts'],
            });

            expect(verdictsByFile(result.evidence), 'Each file names its test after the mutant and the hit limit it found as it loaded').to.deep.equal([
                { path: ['First file'], name: 'mutant: the-mutant-being-tested, limit: 250' },
                { path: ['Second file'], name: 'mutant: the-mutant-being-tested, limit: 250' },
            ]);
            expect(context.hitCount, 'Hits the instrumenter context holds after the run: the five it already held, three counted by the first file and four by the second').to.equal(12);
        });
    });

    describe('Dry-run coverage is gathered from every process', () => {
        it('Dry run across several test files', async () => {
            const context: InstrumenterContext = {
                currentTestId: 'the-test-in-progress',
                mutantCoverage: {
                    static: {},
                    perTest: {
                        'the-test-in-progress': { 'mutant-held-earlier': 2, 'mutant-in-test': 1 },
                        'an-earlier-test': { 'mutant-held-earlier': 1 },
                    },
                },
            };
            enableMutationBridge(context);
            const loads = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'adapters-loads-')), 'loads.txt');

            const result = await runTests({
                project: defaultProject,
                tests: ['mutation/dry-run/first.spec.ts', 'mutation/dry-run/second.spec.ts'],
                env: { ADAPTERS_FIXTURE_LOADS: loads },
            });

            const timesLoaded = fs.readFileSync(loads, 'utf8').split('\n').filter(Boolean).length;
            expect(timesLoaded, 'Times the runner loaded the two files, each at least once').to.be.at.least(2);

            expect(verdictsByFile(result.evidence), 'Each file names its test after the test in progress it found as it loaded').to.deep.equal([
                { path: ['First file'], name: 'test in progress: the-test-in-progress' },
                { path: ['Second file'], name: 'test in progress: the-test-in-progress' },
            ]);
            // Not deep.equal: under a mutation run, the module's instrumented code in the child also records coverage under the test in progress.
            expect(context.mutantCoverage?.perTest['the-test-in-progress'], 'Coverage the instrumenter context holds for the test in progress after the run: what it already held, plus each mutant summed across every process that recorded it (once each time a file loaded; once and twice in the tests, beside the one already held)').to.include({
                'mutant-held-earlier': 2,
                'mutant-at-load': timesLoaded,
                'mutant-in-test': 4,
            });
            expect(context.mutantCoverage?.static, 'Coverage the instrumenter context holds as static after the run: the load-time hits were attributed to the test in progress').to.deep.equal({});
            expect(context.mutantCoverage?.perTest['an-earlier-test'], 'Coverage the instrumenter context already held for another test').to.deep.equal({ 'mutant-held-earlier': 1 });
        });

        it('Dry run the runner did not conclude', async () => {
            // No mutantCoverage: Stryker's namespace holds none until instrumented code records some.
            const context: InstrumenterContext = { currentTestId: 'the-test-in-progress' };
            enableMutationBridge(context);

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['mutation/records-then-throws-on-load.spec.ts'],
            }));

            expect(error, 'What runTests rejected with: the runner concluded nothing').to.be.instanceOf(Error);
            // The mutant, not its count. Runners differ in how often they evaluate a file that throws as it
            // loads: Mocha 11.7.6 retries a failed require as an import.
            expect(context.mutantCoverage?.perTest['the-test-in-progress'], 'Coverage the file recorded as it loaded, before it threw, under the test in progress').to.have.property('mutant-at-load');
            expect(context.mutantCoverage?.static, 'Coverage the instrumenter context holds as static after the run').to.deep.equal({});
        });
    });

    describe('Nothing of the bridge is visible outside a bridged run', () => {
        it('Run outside a mutation run', async () => {
            // Under a mutation run every run is bridged, so this one switches the bridge off; the process guard restores it.
            disableMutationBridge();

            const result = await runTests({
                project: defaultProject,
                tests: ['mutation/unbridged.spec.ts'],
            });

            expect(result.evidence.map((verdict) => verdict.name), 'The fixture names its test after what it found as it loaded: no mutant, no hit limit, no test in progress').to.deep.equal([
                'mutant: unset, limit: unset, test: unset',
            ]);
        });

        it('Caller\'s process after a bridged run', async () => {
            const context: InstrumenterContext = { currentTestId: 'the-test-in-progress' };
            enableMutationBridge(context);
            const environmentBefore = { ...process.env };

            const result = await runTests({
                project: defaultProject,
                tests: ['mutation/observes-coverage-file.spec.ts'],
            });

            expect({ ...process.env }, 'The caller\'s environment after the run, against what it held before runTests was called').to.deep.equal(environmentBefore);

            const coverageFile = result.evidence[0].name.replace('coverage file: ', '');

            expect(coverageFile, 'The file the fixture found the run was told to leave its coverage in').to.not.equal('unset');
            expect(fs.existsSync(coverageFile), `Whether the run's coverage file remains once runTests has returned: ${coverageFile}`).to.equal(false);
        });
    });

    describe('Mutation runs require the runner-variant interface', () => {
        it('Mutation run registered for one variant', async () => {
            const marker = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'adapters-marker-')), 'marker.txt');

            // The fixture calls runTests: unlike this process, it holds Stryker's namespace without the runner-variant interface.
            const result = await runTests({
                project: defaultProject,
                tests: ['mutation/one-runner-variant.spec.ts'],
                env: { ADAPTERS_FIXTURE_MARKER: marker },
            });

            expect(result.trace, 'What the caller\'s runTests call did: rejected, saying why').to.deep.equal([
                'rejected: The runner-variant mocha interface must be used for mutation runs',
            ]);
            expect(fs.existsSync(marker), 'Whether the test the caller launched ran and left its mark').to.equal(false);
        });
    });
});
