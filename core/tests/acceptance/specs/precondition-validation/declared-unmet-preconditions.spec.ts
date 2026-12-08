import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { executionAt, ofKind, readStream } from '../../support/stream.ts';
import { softFailure, statedReason, verdictFor } from '../../support/common.ts';
import type { Address } from '../../support/stream.ts';
import type { LogLevel } from '../../../../src/index.ts';

describe('Precondition Validation - Declared Unmet Preconditions', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/precondition-validation/default';

    const BLOCKED_MESSAGE = 'Test blocked before the test precondition was met:';
    const DECLARED_UNMET_MESSAGE = 'Test skipped because the test precondition was declared unmet:';

    // Mocha's ecosystem offers no soft assertions, and Mocha's skip takes no reason.
    const doesNotApplyTo: Record<string, string[]> = {
        'Framework skip with a reason': ['mocha', 'wdio'],
        'Soft assertion failing before the precondition is declared unmet': ['mocha'],
        'Soft assertion failing before a framework skip': ['mocha'],
    };

    const skipWhereItDoesNotApply = (test: Mocha.Context, scenario: string): string => {
        const runner = `${process.env.VARIANT_RUNNER}`;

        if (doesNotApplyTo[scenario]?.includes(runner)) {
            test.skip();
        }

        return runner;
    };

    const logEventsAt = (address: Address, level: LogLevel) =>
        ofKind(executionAt(readStream(reportFile), address), 'log').filter((event) => event.level === level);

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    describe('Declaring a precondition unmet skips the test', () => {
        it('Precondition declared unmet', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/declared-unmet.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const verdict = verdictFor(result, 'Precondition declared unmet');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A test that declares its precondition unmet should be skipped').to.equal('skipped');

            const infoMessages = logEventsAt({ feature: 'Precondition Validation Declared Unmet', scenario: 'Precondition declared unmet' }, 'info').map((event) => event.message);
            expect(infoMessages, 'Code after the declaration should not run').to.not.include('post-declaration-breadcrumb');

            const warnEvents = logEventsAt({ feature: 'Precondition Validation Declared Unmet', scenario: 'Precondition declared unmet' }, 'warn');
            expect(warnEvents.length, 'A warn log event should record the declared skip').to.equal(1);
            expect(warnEvents[0].message, 'The warn log event should open with the skip reason').to.match(new RegExp(`^${DECLARED_UNMET_MESSAGE}`));
            expect(warnEvents[0].message, 'The warn log event should include the stated reason').to.include('declared-unmet-reason-breadcrumb');
        });

        it('Framework skip with a reason', async function () {
            const runner = skipWhereItDoesNotApply(this, 'Framework skip with a reason');

            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/precondition-validation/runner-dependent',
                tests: [`tests/${runner}/skip-with-reason.spec.ts`],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const address = { feature: 'Precondition Validation Skip With Reason', scenario: 'Framework skip with a reason' };
            const verdict = verdictFor(result, 'Framework skip with a reason');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A test that skips itself through the framework before the marker should be skipped').to.equal('skipped');
            expect(verdict?.reason, 'The runner should state the reason the skip was given').to.equal('framework-skip-reason-breadcrumb');

            const infoMessages = logEventsAt(address, 'info').map((event) => event.message);
            expect(infoMessages, 'Code after the skip should not run').to.not.include('post-skip-breadcrumb');

            const warnEvents = logEventsAt(address, 'warn');
            expect(warnEvents.map((event) => event.message), 'A warn log event should record the skip, with the reason the framework was given').to.deep.equal([
                `${DECLARED_UNMET_MESSAGE} framework-skip-reason-breadcrumb`,
            ]);
        });

        it('Framework skip without a reason', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/skip-without-reason.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const address = { feature: 'Precondition Validation Skip Without Reason', scenario: 'Framework skip without a reason' };
            const verdict = verdictFor(result, 'Framework skip without a reason');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A test that skips itself through the framework before the marker should be skipped').to.equal('skipped');

            const infoMessages = logEventsAt(address, 'info').map((event) => event.message);
            expect(infoMessages, 'Code after the skip should not run').to.not.include('post-skip-breadcrumb');

            const warnEvents = logEventsAt(address, 'warn');
            expect(warnEvents.map((event) => event.message), 'A warn log event should record the skip, with the reason for a skip given none').to.deep.equal([
                `${DECLARED_UNMET_MESSAGE} native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests`,
            ]);
        });
    });

    describe('Every scenario resolves its precondition exactly once', () => {
        it('Declaring unmet after the marker', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/unmet-after-met.spec.ts'],
            });

            const verdict = verdictFor(result, 'Declaring unmet after the marker');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'Declaring unmet after given.met() should fail the test as a framework error').to.equal('failed');
            expect(verdict?.reason, 'The failure message should indicate unmet may not follow met').to.match(statedReason('given.unmet() may not be called after given.met()'));
        });

        it('Framework skip after the marker', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/skip-after-met.spec.ts'],
            });

            const verdict = verdictFor(result, 'Framework skip after the marker');
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A framework skip after given.met() should fail the test as a framework error').to.equal('failed');
            expect(verdict?.reason, 'The failure message should indicate a native skip may not follow met').to.match(statedReason('A native skip may not be called after given.met()'));
        });
    });

    describe('Setup errors block the test', () => {
        it('Soft assertion failing before the precondition is declared unmet', async function () {
            const runner = skipWhereItDoesNotApply(this, 'Soft assertion failing before the precondition is declared unmet');

            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/precondition-validation/runner-dependent',
                tests: [`tests/${runner}/soft-before-unmet.spec.ts`],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const scenario = 'Soft assertion failing before the precondition is declared unmet';
            const verdict = verdictFor(result, scenario);
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A declaration after a failed soft assertion should fail the test on the runner, not skip it').to.equal('failed');
            expect(verdict?.reason, 'The failure message should be the soft assertion\'s own').to.match(statedReason(softFailure('precondition-soft-failure-breadcrumb', 2).message));
            expect(result.exitCode, 'A blocked test should fail the run').to.not.equal(0);

            const infoMessages = logEventsAt({ feature: 'Precondition Validation Soft Before Unmet', scenario }, 'info').map((event) => event.message);
            expect(infoMessages, 'Code after the declaration should not run').to.not.include('post-declaration-breadcrumb');

            const errorEvents = logEventsAt({ feature: 'Precondition Validation Soft Before Unmet', scenario }, 'error');
            expect(errorEvents.length, 'An error log event should record why the test is blocked').to.equal(1);
            expect(errorEvents[0].message, 'The error log event should open with the reason the test was blocked').to.match(new RegExp(`^${BLOCKED_MESSAGE}`));
            expect(errorEvents[0].message, 'The error log event should include the failure').to.include('precondition-soft-failure-breadcrumb');

            const warnEvents = logEventsAt({ feature: 'Precondition Validation Soft Before Unmet', scenario }, 'warn').filter((event) => event.message.startsWith(DECLARED_UNMET_MESSAGE));
            expect(warnEvents.length, 'No log event should record the test as skipped').to.equal(0);
        });

        it('Soft assertion failing before a framework skip', async function () {
            const runner = skipWhereItDoesNotApply(this, 'Soft assertion failing before a framework skip');

            const result = await runTests({
                project: 'core/tests/acceptance/fixtures/precondition-validation/runner-dependent',
                tests: [`tests/${runner}/soft-before-skip.spec.ts`],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const scenario = 'Soft assertion failing before a framework skip';
            const verdict = verdictFor(result, scenario);
            expect(verdict, 'The fixture test should have run').to.not.equal(undefined);
            expect(verdict?.state, 'A framework skip after a failed soft assertion should fail the test on the runner, not skip it').to.equal('failed');
            expect(verdict?.reason, 'The failure message should be the soft assertion\'s own').to.match(statedReason(softFailure('precondition-soft-failure-breadcrumb', 2).message));
            expect(result.exitCode, 'A blocked test should fail the run').to.not.equal(0);

            const infoMessages = logEventsAt({ feature: 'Precondition Validation Soft Before Skip', scenario }, 'info').map((event) => event.message);
            expect(infoMessages, 'Code after the skip should not run').to.not.include('post-skip-breadcrumb');

            const errorEvents = logEventsAt({ feature: 'Precondition Validation Soft Before Skip', scenario }, 'error');
            expect(errorEvents.length, 'An error log event should record why the test is blocked').to.equal(1);
            expect(errorEvents[0].message, 'The error log event should open with the reason the test was blocked').to.match(new RegExp(`^${BLOCKED_MESSAGE}`));
            expect(errorEvents[0].message, 'The error log event should include the failure').to.include('precondition-soft-failure-breadcrumb');

            const warnEvents = logEventsAt({ feature: 'Precondition Validation Soft Before Skip', scenario }, 'warn').filter((event) => event.message.startsWith(DECLARED_UNMET_MESSAGE));
            expect(warnEvents.length, 'No log event should record the test as skipped').to.equal(0);
        });
    });

    describe('Examples resolve their preconditions independently', () => {
        it('Precondition declared unmet in some examples', async () => {
            const result = await runTests({
                project: defaultProject,
                tests: ['tests/examples-declared-unmet.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const declaringResult = verdictFor(result, 'declaring example');
            expect(declaringResult?.state, 'Only the example with the declaration should be skipped').to.equal('skipped');

            const passingA = verdictFor(result, 'passing example a');
            expect(passingA?.state, 'An example without the declaration should not be skipped').to.equal('passed');

            const passingB = verdictFor(result, 'passing example b');
            expect(passingB?.state, 'An example without the declaration should not be skipped').to.equal('passed');

            const examples = ['declaring example', 'passing example a', 'passing example b'];
            const warnEvents = examples.flatMap((example) => logEventsAt({ feature: 'Precondition Validation Examples Declared Unmet', scenario: 'Precondition declared unmet in some examples', example }, 'warn').map((event) => ({ example, message: event.message })));
            expect(warnEvents.map((event) => event.example), 'Only the declaring example should produce a warn log event').to.deep.equal(['declaring example']);
            expect(warnEvents[0].message, 'The warn log event should include the stated reason').to.include('templated-declared-unmet-reason');
        });
    });
});
