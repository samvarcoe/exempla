import { spawn, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import { expect } from 'chai';

describe('Mutation Gate', () => {
    const FIXTURES = 'adapters/mutation-gate/tests/acceptance/fixtures';

    const VARIANTS = 'mocha:serial,mocha:parallel';

    const configurationOf = (fixture: string): string => `${FIXTURES}/${fixture}/stryker.config.json`;
    const testListOf = (fixture: string): string => `${FIXTURES}/${fixture}/mutation-tests.txt`;
    const reportOf = (fixture: string): string => `output/mutation-gate/${fixture}.html`;
    const jsonReportOf = (fixture: string): string => `output/mutation-gate/${fixture}.json`;

    const testListText = (lines: string[]): string => `${lines.join('\n')}\n`;

    const prepare = (fixture: string, testList: string[] | null): void => {
        fs.rmSync(reportOf(fixture), { force: true });
        fs.rmSync(jsonReportOf(fixture), { force: true });

        if (testList === null) {
            fs.rmSync(testListOf(fixture), { force: true });
        }
        else {
            fs.writeFileSync(testListOf(fixture), testListText(testList));
        }
    };

    type GateRun = { exitCode: number | null; output: string };

    // The gate's stdout and stderr are read as one stream, as a contributor reads them in a terminal.
    const runGate = (fixture: string): Promise<GateRun> => new Promise((resolve, reject) => {
        const gate = spawn('node', ['adapters/mutation-gate/src/gate.ts', configurationOf(fixture)], {
            env: { ...process.env, VARIANTS },
        });
        let output = '';

        gate.stdout.on('data', (chunk) => {
            output += chunk;
        });
        gate.stderr.on('data', (chunk) => {
            output += chunk;
        });
        gate.on('error', reject);
        gate.on('close', (exitCode) => resolve({ exitCode, output }));
    });

    const linesOf = (run: GateRun): string[] => run.output.split(/\r?\n|\r/).map((line) => stripVTControlCharacters(line).trimEnd());

    // The gate pads a round line's columns to align them, so two or more spaces separate them.
    const roundsIn = (run: GateRun): string[][] => linesOf(run)
        .filter((line) => /^round \d+ {2}/.test(line))
        .map((line) => line.split(/ {2,}/));

    const readTestList = (fixture: string, run: GateRun): string => {
        expect(fs.existsSync(testListOf(fixture)), `The test list at ${testListOf(fixture)} after a run whose output was:\n${run.output}`).to.equal(true);

        return fs.readFileSync(testListOf(fixture), 'utf8');
    };

    // A slice of the mutation testing report schema, which Stryker's API does not export as a type.
    interface MutantResult {
        replacement?: string;
        status: string;
        killedBy?: string[];
        coveredBy?: string[];
    }

    interface MutationTestResult {
        files: Record<string, { mutants: MutantResult[] }>;
        testFiles?: Record<string, { tests: { id: string; name: string }[] }>;
    }

    const readReport = (fixture: string, run: GateRun): MutationTestResult => {
        expect(fs.existsSync(jsonReportOf(fixture)), `The report at ${jsonReportOf(fixture)} after a run whose output was:\n${run.output}`).to.equal(true);

        return JSON.parse(fs.readFileSync(jsonReportOf(fixture), 'utf8')) as MutationTestResult;
    };

    const titlesIn = (report: MutationTestResult) => {
        const tests = Object.values(report.testFiles ?? {}).flatMap((file) => file.tests);

        return (ids: string[] | undefined): string[] => (ids ?? []).map((id) => tests.find((test) => test.id === id)?.name ?? id).sort();
    };

    const mutantsIn = (report: MutationTestResult): MutantResult[] => Object.values(report.files).flatMap((file) => file.mutants);

    const statusOf = (status: string): string => {
        if (status === 'Killed') {
            return 'killed';
        }

        return ['Survived', 'NoCoverage'].includes(status) ? 'undetected' : status;
    };

    const statusesIn = (report: MutationTestResult) => {
        const titles = titlesIn(report);

        return mutantsIn(report).map((mutant) => ({ replacement: mutant.replacement, status: statusOf(mutant.status), killedBy: titles(mutant.killedBy) }));
    };

    const coverageIn = (report: MutationTestResult) => {
        const titles = titlesIn(report);

        return mutantsIn(report).map((mutant) => ({ replacement: mutant.replacement, coveredBy: titles(mutant.coveredBy) }));
    };

    describe('Mutants are killed if a test on any variant detects them', () => {
        it('Mutant only the last variant detects', async () => {
            const fixture = 'last-runner-variant-detects';
            prepare(fixture, null);

            const run = await runGate(fixture);

            expect(statusesIn(readReport(fixture, run)), 'Each mutant\'s status and the tests that detected it').to.deep.equal([
                { replacement: 'left / right', status: 'killed', killedBy: ['[mocha:parallel] Subject multiplies'] },
            ]);
        });

        describe('Mutant no test detects', () => {
            const theReportShowsTheMutantAsUndetected = async (fixture: string, replacement: string): Promise<void> => {
                prepare(fixture, null);

                const run = await runGate(fixture);

                expect(statusesIn(readReport(fixture, run)), 'Each mutant\'s status and the tests that detected it').to.deep.include(
                    { replacement, status: 'undetected', killedBy: [] },
                );
            };

            it('a mutant some tests cover but none detects', async () => {
                await theReportShowsTheMutantAsUndetected('covered-not-detected', 'value / 2');
            });

            it('a mutant no test covers', async () => {
                await theReportShowsTheMutantAsUndetected('no-coverage', '0 + value');
            });
        });
    });

    describe('Listed killers and new tests run first', () => {
        it('New tests', async () => {
            const fixture = 'new-tests';
            prepare(fixture, [
                '[mocha:parallel] Subject adds | -',
                '[mocha:serial] Subject adds | killer',
            ]);

            const run = await runGate(fixture);
            const rounds = roundsIn(run);

            expect(rounds[0], 'The columns of the first round line the run reported').to.deep.equal(
                ['round 1', 'test list: 1 killer on 1 runner variant, 4 new tests on 2 runner variants, 3 mutants', '0 compile errors', '3 detected', '0 remain'],
            );
            expect(rounds.map((round) => round[0]), 'The rounds the run reported').to.deep.equal(['round 1']);
        });

        it('Test list holding a test both as a killer and not', async () => {
            const fixture = 'killer-listed-twice';
            prepare(fixture, [
                '[mocha:parallel] Subject adds | -',
                '[mocha:serial] Subject adds | -',
                '[mocha:serial] Subject adds | killer',
            ]);

            const run = await runGate(fixture);

            expect(roundsIn(run)[0], 'The columns of the first round line the run reported').to.deep.equal(
                ['round 1', 'test list: 1 killer on 1 runner variant, 1 mutant', '0 compile errors', '1 detected', '0 remain'],
            );
        });
    });

    describe('Later rounds run only the mutants still undetected', () => {
        it('Mutants each round leaves to the next variant', async () => {
            const fixture = 'round-per-runner-variant';
            prepare(fixture, [
                '[mocha:parallel] Subject adds | -',
                '[mocha:parallel] Subject multiplies | -',
                '[mocha:parallel] Subject subtracts | -',
                '[mocha:serial] Subject adds | killer',
                '[mocha:serial] Subject multiplies | -',
                '[mocha:serial] Subject subtracts | -',
            ]);

            const run = await runGate(fixture);

            expect(roundsIn(run), 'The columns of each round line the run reported').to.deep.equal([
                ['round 1', 'test list: 1 killer on 1 runner variant, 3 mutants', '0 compile errors', '1 detected', '2 remain'],
                ['round 2', 'mocha:serial: 3 tests, 2 mutants', '1 detected', '1 remains'],
                ['round 3', 'mocha:parallel: 3 tests, 1 mutant', '1 detected', '0 remain'],
            ]);
            const countEnds = linesOf(run)
                .filter((line) => /^round \d+ {2}/.test(line))
                .map((line) => [line.indexOf(' detected'), line.search(/ remains?$/)]);
            expect(countEnds, 'Where the detected and remaining counts end on each round line').to.deep.equal(countEnds.map(() => countEnds[0]));
            expect(coverageIn(readReport(fixture, run)), 'The tests covering each mutant, from the rounds that tested it').to.have.deep.members([
                { replacement: 'left - right', coveredBy: ['[mocha:serial] Subject adds'] },
                { replacement: 'left + right', coveredBy: ['[mocha:serial] Subject subtracts'] },
                { replacement: 'left / right', coveredBy: ['[mocha:parallel] Subject multiplies', '[mocha:serial] Subject multiplies'] },
            ]);
        });

        describe('Round leaving no mutant', () => {
            const fixture = 'round-leaving-no-mutant';

            it('the first round', async () => {
                prepare(fixture, [
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:parallel] Subject subtracts | -',
                    '[mocha:serial] Subject adds | killer',
                    '[mocha:serial] Subject subtracts | killer',
                ]);

                const run = await runGate(fixture);
                const rounds = roundsIn(run);

                expect(rounds[0], 'The columns of the first round line the run reported').to.deep.equal(
                    ['round 1', 'test list: 2 killers on 1 runner variant, 2 mutants', '0 compile errors', '2 detected', '0 remain'],
                );
                expect(rounds.map((round) => round[0]), 'The rounds the run reported').to.deep.equal(['round 1']);
            });

            it('a variant\'s round before the last\'s', async () => {
                prepare(fixture, [
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:parallel] Subject subtracts | -',
                    '[mocha:serial] Subject adds | killer',
                    '[mocha:serial] Subject subtracts | -',
                ]);

                const run = await runGate(fixture);
                const rounds = roundsIn(run);

                expect(rounds[1], 'The columns of mocha:serial\'s round line the run reported').to.deep.equal(
                    ['round 2', 'mocha:serial: 2 tests, 1 mutant', '1 detected', '0 remain'],
                );
                expect(rounds.map((round) => round[0]), 'The rounds the run reported').to.deep.equal(['round 1', 'round 2']);
            });
        });
    });

    describe('Without a usable test list, the run starts on the first variant', () => {
        describe('Unusable test list', () => {
            const fixture = 'unusable-test-list';

            const theRunStartsFromTheFirstVariant = async (testList: string[] | null): Promise<void> => {
                prepare(fixture, testList);

                const run = await runGate(fixture);

                expect(roundsIn(run)[0], 'The columns of the first round line the run reported').to.deep.equal(
                    ['round 1', 'mocha:serial: 3 tests, 4 mutants', '0 compile errors', '1 detected', '3 remain'],
                );
                expect(statusesIn(readReport(fixture, run)), 'Each mutant\'s status and the tests that detected it').to.have.deep.members([
                    { replacement: 'left - right', status: 'killed', killedBy: ['[mocha:serial] Subject adds'] },
                    { replacement: 'left / right', status: 'killed', killedBy: ['[mocha:parallel] Subject multiplies'] },
                    { replacement: 'value / 2', status: 'undetected', killedBy: [] },
                    { replacement: '0 + value', status: 'undetected', killedBy: [] },
                ]);
            };

            it('no test list', async () => {
                await theRunStartsFromTheFirstVariant(null);
            });

            it('a test list naming no test that exists', async () => {
                await theRunStartsFromTheFirstVariant(['[mocha:serial] Subject divides | killer']);
            });

            it('a test list holding every test and no killer', async () => {
                await theRunStartsFromTheFirstVariant([
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:parallel] Subject doubles zero | -',
                    '[mocha:parallel] Subject multiplies | -',
                    '[mocha:serial] Subject adds | -',
                    '[mocha:serial] Subject doubles zero | -',
                    '[mocha:serial] Subject multiplies | -',
                ]);
            });
        });
    });

    describe('One report covers every mutant', () => {
        it('Run over several rounds', async () => {
            const fixture = 'several-rounds';
            prepare(fixture, [
                '[mocha:parallel] Subject adds | -',
                '[mocha:parallel] Subject adds zero | -',
                '[mocha:parallel] Subject multiplies | -',
                '[mocha:parallel] Subject subtracts | -',
                '[mocha:serial] Subject adds | killer',
                '[mocha:serial] Subject adds zero | -',
                '[mocha:serial] Subject multiplies | -',
                '[mocha:serial] Subject subtracts | -',
            ]);

            const run = await runGate(fixture);

            expect(linesOf(run), 'The lines the run reported').to.include('report: output/mutation-gate/several-rounds.html');

            const report = readReport(fixture, run);

            expect(statusesIn(report), 'Each mutant\'s status and the tests that detected it').to.have.deep.members([
                { replacement: 'left - right', status: 'killed', killedBy: ['[mocha:serial] Subject adds'] },
                { replacement: 'left + right', status: 'killed', killedBy: ['[mocha:serial] Subject subtracts'] },
                { replacement: 'left / right', status: 'killed', killedBy: ['[mocha:parallel] Subject multiplies'] },
            ]);
            // Adds zero covers add, but add's only round ran just the listed killer.
            expect(coverageIn(report), 'The tests covering each mutant').to.have.deep.members([
                { replacement: 'left - right', coveredBy: ['[mocha:serial] Subject adds'] },
                { replacement: 'left + right', coveredBy: ['[mocha:serial] Subject subtracts'] },
                { replacement: 'left / right', coveredBy: ['[mocha:parallel] Subject multiplies', '[mocha:serial] Subject multiplies'] },
            ]);
            // The configuration names Stryker's clear-text reporter, which a round must not print for itself.
            expect(linesOf(run).filter((line) => /^(All tests|All files)\b/.test(line.trim())), 'Lines of a clear-text report in the run\'s output').to.deep.equal([]);
            expect(run.exitCode, `The gate's exit code, after a run whose output was:\n${run.output}`).to.equal(0);
        });
    });

    describe('Scores below the module\'s break threshold fail the run', () => {
        it('Score below the break threshold', async () => {
            const fixture = 'below-threshold';
            prepare(fixture, null);

            const run = await runGate(fixture);

            expect(run.exitCode, `The gate's exit code, after a run whose output was:\n${run.output}`).to.not.equal(0);
            expect(linesOf(run), 'The lines the run reported').to.include('mutation score 50.00% (1 of 2 detected)');
            expect(linesOf(run), 'The lines the run reported').to.include(`undetected: ${FIXTURES}/below-threshold/src/subject.ts:7:5 ArithmeticOperator`);
        });

        it('Undetected mutant with the score at the break threshold', async () => {
            const fixture = 'undetected-at-threshold';
            prepare(fixture, null);

            const run = await runGate(fixture);

            expect(run.exitCode, `The gate's exit code, after a run whose output was:\n${run.output}`).to.equal(0);
            expect(linesOf(run), 'The lines the run reported').to.include(`undetected: ${FIXTURES}/undetected-at-threshold/src/subject.ts:7:5 ArithmeticOperator`);
        });
    });

    describe('A completed run updates the test list to match its result', () => {
        it('Listed killer that no longer kills', async () => {
            const fixture = 'listed-killer-no-longer-kills';
            prepare(fixture, [
                '[mocha:parallel] Subject adds | -',
                '[mocha:parallel] Subject adds zero | -',
                '[mocha:serial] Subject adds | -',
                '[mocha:serial] Subject adds zero | killer',
            ]);

            const run = await runGate(fixture);

            expect(statusesIn(readReport(fixture, run)).flatMap((mutant) => mutant.killedBy), 'The tests the report shows as a mutant\'s killer').to.not.include('[mocha:serial] Subject adds zero');
            expect(readTestList(fixture, run).split('\n'), 'The lines of the test list after the run').to.include('[mocha:serial] Subject adds zero | -');
        });

        it('Test list matching the run', async () => {
            const fixture = 'test-list-matches';
            const testList = [
                '[mocha:parallel] Subject adds | -',
                '[mocha:parallel] Subject subtracts | -',
                '[mocha:serial] Subject adds | killer',
                '[mocha:serial] Subject subtracts | killer',
            ];
            prepare(fixture, testList);

            const run = await runGate(fixture);

            expect(readTestList(fixture, run), 'The test list after the run').to.equal(testListText(testList));
            expect(linesOf(run), 'The lines the run reported').to.include('test list unchanged');
        });

        it('Run with an undetected mutant', async () => {
            const fixture = 'run-with-undetected-mutant';
            prepare(fixture, [
                '[mocha:parallel] Subject adds | -',
                '[mocha:serial] Subject adds | killer',
                '[mocha:serial] Subject doubles zero | -',
            ]);

            const run = await runGate(fixture);

            expect(run.exitCode, `The gate's exit code, after a run whose output was:\n${run.output}`).to.not.equal(0);
            expect(readTestList(fixture, run), 'The test list after the run').to.equal(testListText([
                '[mocha:parallel] Subject adds | -',
                '[mocha:parallel] Subject doubles zero | -',
                '[mocha:serial] Subject adds | killer',
                '[mocha:serial] Subject doubles zero | -',
            ]));
        });

        describe('Test list differing from the run', () => {
            const fixture = 'test-list-differs';

            const theRunRewritesTheTestList = async (testList: string[] | null, change: string): Promise<void> => {
                prepare(fixture, testList);

                const run = await runGate(fixture);
                const testListAfter = readTestList(fixture, run);

                expect(testListAfter, 'The test list after the run').to.equal(testListText([
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:parallel] Subject subtracts | -',
                    '[mocha:serial] Subject adds | killer',
                    '[mocha:serial] Subject subtracts | killer',
                ]));

                const markedAsKillers = testListAfter.split('\n').filter((line) => line.endsWith(' | killer')).map((line) => line.slice(0, -' | killer'.length));

                expect(markedAsKillers, 'The tests the list marks as killers, against the tests the report shows as a mutant\'s killer').to.have.members([
                    ...new Set(statusesIn(readReport(fixture, run)).flatMap((mutant) => mutant.killedBy)),
                ]);
                expect(linesOf(run), 'The lines the run reported').to.include(change);
            };

            it('no test list', async () => {
                await theRunRewritesTheTestList(null, 'test list changed: 4 tests added, 0 tests removed, 2 killers added, 0 killers removed');
            });

            it('a test list lacking a test the run finds', async () => {
                await theRunRewritesTheTestList([
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:serial] Subject adds | killer',
                    '[mocha:serial] Subject subtracts | killer',
                ], 'test list changed: 1 test added, 0 tests removed, 0 killers added, 0 killers removed');
            });

            it('a test list lacking a killer the run finds', async () => {
                await theRunRewritesTheTestList([
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:parallel] Subject subtracts | -',
                    '[mocha:serial] Subject adds | -',
                    '[mocha:serial] Subject subtracts | killer',
                ], 'test list changed: 0 tests added, 0 tests removed, 1 killer added, 0 killers removed');
            });

            it('a test list holding a test the run does not find', async () => {
                await theRunRewritesTheTestList([
                    '[mocha:parallel] Subject adds | -',
                    '[mocha:parallel] Subject subtracts | -',
                    '[mocha:serial] Subject adds | killer',
                    '[mocha:serial] Subject divides | -',
                    '[mocha:serial] Subject subtracts | killer',
                ], 'test list changed: 0 tests added, 1 test removed, 0 killers added, 0 killers removed');
            });
        });
    });

    describe('Two branches\' test lists merge without conflict', () => {
        describe('Test lists rewritten on two branches', () => {
            // A git hook runs this suite with GIT_DIR and GIT_INDEX_FILE naming the repository being committed to, so
            // git inherits no GIT_ variable. Nor does it read any configuration but the scratch repository's own, so
            // only .gitattributes decides the merge.
            const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

            const git = (repository: string, ...args: string[]) => spawnSync('git', args, {
                cwd: repository,
                encoding: 'utf8',
                env: {
                    ...inherited,
                    GIT_CONFIG_GLOBAL: path.join(repository, '.git', 'no-global-config'),
                    GIT_CONFIG_NOSYSTEM: '1',
                    GIT_AUTHOR_NAME: 'Contributor',
                    GIT_AUTHOR_EMAIL: 'contributor@example.com',
                    GIT_COMMITTER_NAME: 'Contributor',
                    GIT_COMMITTER_EMAIL: 'contributor@example.com',
                },
            });

            const commit = (repository: string, testList: string, lines: string[]): void => {
                fs.writeFileSync(path.join(repository, testList), testListText(lines));

                for (const args of [['add', '--all'], ['commit', '--quiet', '--message', 'Rewrite the test list']]) {
                    const result = git(repository, ...args);

                    if (result.status !== 0) {
                        throw new Error(`git ${args.join(' ')} failed in the scratch repository: ${result.stderr}`);
                    }
                }
            };

            const checkout = (repository: string, ...args: string[]): void => {
                const result = git(repository, 'checkout', '--quiet', ...args);

                if (result.status !== 0) {
                    throw new Error(`git checkout ${args.join(' ')} failed in the scratch repository: ${result.stderr}`);
                }
            };

            const theListsMergeWithoutConflict = (testList: string): void => {
                const repository = fs.mkdtempSync(path.join(os.tmpdir(), 'mutation-gate-merge-'));

                try {
                    git(repository, 'init', '--quiet', '--initial-branch', 'main');
                    fs.copyFileSync('.gitattributes', path.join(repository, '.gitattributes'));
                    fs.mkdirSync(path.join(repository, path.dirname(testList)), { recursive: true });
                    commit(repository, testList, [
                        '[mocha:parallel] Acceptance Report - Run with every scenario passing | -',
                        '[mocha:serial] Acceptance Report - Run with a failing scenario | -',
                        '[mocha:serial] Acceptance Report - Run with every scenario passing | killer',
                    ]);

                    // Each branch flips a status and adds a test beside the other's change, so their hunks overlap.
                    const one = [
                        '[mocha:parallel] Acceptance Report - Run with every scenario passing | -',
                        '[mocha:serial] Acceptance Report - Run with a failing scenario | killer',
                        '[mocha:serial] Acceptance Report - Run with a skipped scenario | -',
                        '[mocha:serial] Acceptance Report - Run with every scenario passing | killer',
                    ];
                    const two = [
                        '[mocha:parallel] Acceptance Report - Run with a failing scenario | -',
                        '[mocha:parallel] Acceptance Report - Run with every scenario passing | -',
                        '[mocha:serial] Acceptance Report - Run with a failing scenario | -',
                        '[mocha:serial] Acceptance Report - Run with every scenario passing | -',
                    ];

                    checkout(repository, '-b', 'one');
                    commit(repository, testList, one);
                    checkout(repository, 'main');
                    checkout(repository, '-b', 'two');
                    commit(repository, testList, two);

                    const merge = git(repository, 'merge', '--no-edit', 'one');

                    expect(merge.status, `The merge's exit status, with its output:\n${merge.stdout}${merge.stderr}`).to.equal(0);
                    expect(fs.readFileSync(path.join(repository, testList), 'utf8').split('\n'), 'The lines of the merged test list').to.include.members([...one, ...two]);
                }
                finally {
                    fs.rmSync(repository, { recursive: true, force: true });
                }
            };

            it('core', () => {
                theListsMergeWithoutConflict('core/mutation-tests.txt');
            });

            it('the adapters module', () => {
                theListsMergeWithoutConflict('adapters/mutation-tests.txt');
            });
        });
    });

    describe('A failed round leaves the report and test list unchanged', () => {
        it('Round failing on a later variant', async () => {
            // The list lacks multiplies on mocha:serial, so a run that wrote it would change it.
            const fixture = 'round-failing-later';
            const testList = [
                '[mocha:parallel] Subject adds | -',
                '[mocha:parallel] Subject fails on the last runner variant | -',
                '[mocha:parallel] Subject multiplies | -',
                '[mocha:serial] Subject adds | killer',
                '[mocha:serial] Subject fails on the last runner variant | -',
            ];
            const earlierReport = '<html>the earlier run\'s report</html>\n';
            const earlierJsonReport = '{ "earlier": true }\n';
            prepare(fixture, testList);
            fs.mkdirSync(path.dirname(reportOf(fixture)), { recursive: true });
            fs.writeFileSync(reportOf(fixture), earlierReport);
            fs.writeFileSync(jsonReportOf(fixture), earlierJsonReport);

            const run = await runGate(fixture);

            expect(run.exitCode, `The gate's exit code, after a run whose output was:\n${run.output}`).to.not.equal(0);
            expect(linesOf(run), 'The lines the run reported').to.include('round 3 (mocha:parallel) failed: There were failed tests in the initial test run.');
            expect(fs.readFileSync(reportOf(fixture), 'utf8'), 'The report after the run').to.equal(earlierReport);
            expect(fs.readFileSync(jsonReportOf(fixture), 'utf8'), 'The JSON report after the run').to.equal(earlierJsonReport);
            expect(readTestList(fixture, run), 'The test list after the run').to.equal(testListText(testList));
        });
    });
});
