import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { rejectionOf, verdictFor } from '../../support/common.ts';
import { eventsAt, ofKind, readStream, runEventIn } from '../../support/stream.ts';

describe('Run-Scoped Configuration', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/configuration/default';

    const configurationsDir = 'configurations';

    const validatedFixture = 'tests/validated.spec.ts';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    describe('A run executes under exactly one configuration', () => {
        it('Configuration file evaluated once per run', async () => {
            // Two test files make the parallel runner variant launch two workers, where a second evaluation would show.
            const traceFile = path.join(outputDir, 'evaluations.txt');

            await runTests({
                project: defaultProject,
                tests: [
                    'tests/evaluated-once-first.spec.ts',
                    'tests/evaluated-once-second.spec.ts',
                ],
                env: { EXEMPLA_CONFIG: `${configurationsDir}/evaluation-traced.ts`, CONFIGURATION_TRACE_FILE: traceFile },
            });

            const evaluations = fs.readFileSync(traceFile, 'utf8').trim().split('\n');

            expect(evaluations, 'The configuration file should evaluate exactly once, in the launching process, and never again in a worker')
                .to.deep.equal(['evaluated']);
        });
    });

    describe('Configuration is validated when the entry point loads', () => {
        it('Invalid option value', async () => {
            // The tag expression is the invalid option; tag-filtering.feature owns the wording.
            const previousRun = '{"kind":"run","feature":null,"rule":null,"scenario":null,"example":null,"executionId":null,"pid":1,"threadId":0,"timestamp":0,"version":1,"tagExpression":"@previous","metadata":{},"snapshot":[]}\n';
            fs.writeFileSync(reportFile, previousRun);

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { TAG_EXPRESSION: '£@ (', EXECUTION_RECORD_FILE: reportFile },
            }));

            expect(error, 'A configuration with an invalid option value should fail the run when the entry point loads')
                .to.have.property('message').to.include('could not be parsed');
            expect(fs.readFileSync(reportFile, 'utf8'), 'A configuration that fails validation should open no run, leaving the previous run\'s events untouched')
                .to.equal(previousRun);
        });

        it('Execution record location that cannot be written', async () => {
            // A regular file where the path expects a directory: writes beneath it fail on every platform.
            const blocker = path.join(outputDir, 'blocker');
            fs.writeFileSync(blocker, '');

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: ['tests/report-location.spec.ts'],
                env: { EXECUTION_RECORD_FILE: path.join(blocker, 'report.jsonl') },
            }));

            expect(error, 'A configuration with an unwritable execution record file location should fail the run when the entry point loads')
                .to.have.property('message').to.include('blocker');
        });

        it('Tag expression that is not a string', async () => {
            const configurationFile = `${configurationsDir}/tag-expression-number.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A non-string tag expression should fail the run when the entry point loads, naming the configuration file')
                .to.have.property('message').to.include(`Configuration option "tagExpression" must be a string [${configurationFile}]`);
        });

        it('Execution record option that is not a string', async () => {
            const configurationFile = `${configurationsDir}/execution-record-file-array.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A non-string execution record option should fail the run when the entry point loads, naming the configuration file')
                .to.have.property('message').to.include(`Configuration option "executionRecordFile" must be a string [${configurationFile}]`);
        });

        it('Empty execution record path', async () => {
            const configurationFile = `${configurationsDir}/execution-record-file-empty.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'An empty execution record path should fail the run rather than silently disable reporting')
                .to.have.property('message').to.include(`Configuration option "executionRecordFile" must not be empty [${configurationFile}]`);
        });

        it('Requirements declaration that is not a string', async () => {
            const configurationFile = `${configurationsDir}/requirements-number.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A non-string requirements declaration should fail the run when the entry point loads, naming the nested option and the configuration file')
                .to.have.property('message').to.include(`Configuration option "specification.requirements" must be a string [${configurationFile}]`);
        });

        it('Test declaration that is not a string', async () => {
            const configurationFile = `${configurationsDir}/tests-number.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'A non-string test declaration should fail the run when the entry point loads, naming the nested option and the configuration file')
                .to.have.property('message').to.include(`Configuration option "specification.tests" must be a string [${configurationFile}]`);
        });

        it('Unknown declaration in the specification', async () => {
            const configurationFile = `${configurationsDir}/specification-unknown.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'An unrecognised declaration should fail the run naming it under the specification option, listing the valid declarations and naming the configuration file')
                .to.have.property('message').to.include(`Configuration option "specification.features" is not recognised: valid options are "requirements" and "tests" [${configurationFile}]`);
        });

        it('Metadata containing an unsupported value', async () => {
            const configurationFile = `${configurationsDir}/metadata-bigint.ts`;
            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'Unsupported metadata should fail the run when the entry point loads, naming the offending key, its kind and the configuration file')
                .to.have.property('message').to.include(`Configuration option "metadata" must be JSON-serialisable: "count" is a BigInt [${configurationFile}]`);
        });

        it('Metadata containing a circular structure', async () => {
            const configurationFile = `${configurationsDir}/metadata-circular.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'Circular metadata should fail the run when the entry point loads, naming the configuration file')
                .to.have.property('message').to.include('Configuration option "metadata" must be JSON-serialisable');
            expect(error, 'The error should carry the reason the structure cannot serialise')
                .to.have.property('message').to.include('circular');
            expect(error, 'The error should trail the configuration file')
                .to.have.property('message').to.include(`[${configurationFile}]`);
        });

        it('Unknown option', async () => {
            const configurationFile = `${configurationsDir}/unknown-option.ts`;

            const error = await rejectionOf(runTests({
                project: defaultProject,
                tests: [validatedFixture],
                env: { EXEMPLA_CONFIG: configurationFile },
            }));

            expect(error, 'An unrecognised option should fail the run naming it, listing the valid options and naming the configuration file')
                .to.have.property('message').to.include(`Configuration option "reportFile" is not recognised: valid options are "executionRecordFile", "metadata", "specification" and "tagExpression" [${configurationFile}]`);
        });

        describe('Specification that is not an object', () => {
            const rows: Array<{ name: string; configurationFile: string }> = [
                { name: 'a string', configurationFile: `${configurationsDir}/specification-string.ts` },
                { name: 'an array', configurationFile: `${configurationsDir}/specification-array.ts` },
                { name: 'a null value', configurationFile: `${configurationsDir}/specification-null.ts` },
            ];

            rows.forEach(({ name, configurationFile }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [validatedFixture],
                        env: { EXEMPLA_CONFIG: configurationFile },
                    }));

                    expect(error, 'A specification that is not an object should fail the run when the entry point loads, naming the configuration file')
                        .to.have.property('message').to.include(`Configuration option "specification" must be an object [${configurationFile}]`);
                });
            });
        });

        describe('Metadata that is not an object', () => {
            const rows: Array<{ name: string; configurationFile: string }> = [
                { name: 'a string', configurationFile: `${configurationsDir}/metadata-string.ts` },
                { name: 'an array', configurationFile: `${configurationsDir}/metadata-array.ts` },
                { name: 'a null value', configurationFile: `${configurationsDir}/metadata-null.ts` },
            ];

            rows.forEach(({ name, configurationFile }) => {
                it(name, async () => {
                    const error = await rejectionOf(runTests({
                        project: defaultProject,
                        tests: [validatedFixture],
                        env: { EXEMPLA_CONFIG: configurationFile },
                    }));

                    expect(error, 'Metadata that is not an object should fail the run when the entry point loads, naming the configuration file')
                        .to.have.property('message').to.include(`Configuration option "metadata" must be an object [${configurationFile}]`);
                });
            });
        });
    });

    describe('Each run starts a fresh record', () => {
        it('Pre-existing execution record', async () => {
            const staleRun = { kind: 'run', feature: null, rule: null, scenario: null, example: null, executionId: null, pid: 1, threadId: 0, timestamp: 0, version: 1, tagExpression: '@stale', metadata: { stale: true }, snapshot: [] };
            const staleRegistration = { kind: 'binding', feature: 'Stale Feature', rule: null, scenario: null, example: null, executionId: null, pid: 1, threadId: 0, timestamp: 1, bound: [], unimplemented: [], failure: null };
            fs.writeFileSync(reportFile, `${JSON.stringify(staleRun)}\n${JSON.stringify(staleRegistration)}\n`);

            await runTests({
                project: 'core/tests/acceptance/fixtures/execution-record/default',
                tests: ['tests/fresh-run.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const events = readStream(reportFile);

            expect(ofKind(events, 'run').length, 'The execution record should hold a single run event after the truncation when the run opens').to.equal(1);
            expect(runEventIn(events).tagExpression, 'The run event should be the current run\'s, not the previous run\'s').to.equal('');
            expect(eventsAt(events, { feature: 'Stale Feature' }), 'The previous run\'s events should not survive the truncation').to.deep.equal([]);
            expect([...new Set(ofKind(events, 'binding').map((event) => event.feature))], 'The execution record should hold the current run\'s registration').to.deep.equal(['Reporting Fresh Run']);
        });
    });

    describe('A finished run is never joined', () => {
        it('Environment inherited from a finished run', async () => {
            const finishedRunFixture = 'tests/finished-run.spec.ts';
            const captureFile = path.join(outputDir, 'finished-run-variables.json');

            await runTests({
                project: defaultProject,
                tests: [finishedRunFixture],
                env: { TAG_EXPRESSION: '@finished', EXECUTION_RECORD_FILE: reportFile, RUN_VARIABLES_CAPTURE_FILE: captureFile },
            });

            const finishedRun = JSON.parse(fs.readFileSync(captureFile, 'utf8')) as Record<string, string>;

            expect(fs.readFileSync(reportFile, 'utf8'), 'The finished run should have written its execution record').to.not.equal('');

            // Removed, so any touch shows, even opening the path without writing.
            fs.rmSync(reportFile);

            const result = await runTests({
                project: defaultProject,
                tests: [finishedRunFixture],
                env: finishedRun,
            });

            expect(verdictFor(result, 'Scenario the finished run filtered out')?.state, 'The run should execute under the configuration file\'s options, which set no tag expression, not under the finished run\'s')
                .to.equal('passed');
            expect(fs.existsSync(reportFile), 'The finished run\'s execution record should be untouched by a run whose configuration file names no record')
                .to.equal(false);
        });
    });
});
