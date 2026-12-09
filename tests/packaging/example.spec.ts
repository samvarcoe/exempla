import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { expect } from 'chai';
import { modeArguments } from '../../adapters/harness/src/index.ts';
import { examplesOf, featureNamed, leavesOf, parameterisedNamed, ruleNamed, scenarioNamed, soleExecution } from '../../core/tests/acceptance/support/report.ts';
import { ensureInstalled, installDirectory, runnerNamed } from './install.ts';
import type { AcceptanceReport, FeatureEntry, Status, SpanEntry } from '../../core/src/index.ts';

const runner = runnerNamed(process.env.VARIANT_RUNNER);
const project = installDirectory(runner);
const mode = modeArguments(process.env);

// On Windows, npm is a .cmd shim that Node will only spawn through a shell. Every argument is a script name or a mode's flag.
const shell = process.platform === 'win32';

const npmRun = (script: string, args: string[], env: Record<string, string>): Promise<number | null> =>
    new Promise((resolve, reject) => {
        const child = spawn('npm', ['run', '--silent', script, ...(args.length > 0 ? ['--', ...args] : [])], {
            cwd: project, env: { ...process.env, ...env }, shell, stdio: 'ignore',
        });
        child.on('error', reject);
        child.on('close', resolve);
    });

// Each run truncates the record, so every test makes its own run.
describe('Running the example specification', () => {
    before(function () {
        this.timeout(300_000);
        ensureInstalled(runner);
    });

    const recordPath = path.join(project, 'output/acceptance.jsonl');

    let installed: typeof import('../../core/src/index.ts');

    before(async () => {
        const entry = createRequire(path.join(project, 'index.js')).resolve('exempla');
        expect(path.relative(project, entry).split(path.sep).join('/'), 'the runtime entry, resolved from the consumer\'s installation')
            .to.equal('node_modules/exempla/dist/core/src/index.js');
        installed = await import(pathToFileURL(entry).href);
    });

    const runExample = async (script: 'test' | 'test:broken', { env = {} }: { env?: Record<string, string> } = {}): Promise<{ status: number | null; report: AcceptanceReport }> => {
        const status = await npmRun(script, mode, env);

        return { status, report: installed.acceptanceReport(recordPath) };
    };

    // A pinned status names the scenario that strayed, never why, and the record does not outlive a CI job.
    afterEach(function () {
        if (this.currentTest?.state === 'failed' && fs.existsSync(recordPath)) {
            const thrown = installed.acceptanceReport(recordPath).features.flatMap(leavesOf)
                .flatMap((leaf) => leaf.executions.flatMap((execution) => (execution.error ? [`${leaf.name} (${leaf.status}): ${execution.error.stack ?? execution.error.message}`] : [])));
            console.log(['Errors thrown in the example\'s run:', ...thrown].map(stripVTControlCharacters).join('\n\n'));
        }
    });

    const pagePath = path.join(project, 'output/acceptance.html');

    // The project's own script renders the page, so the subpath resolves from the consumer's installation.
    const rendersThePage = async (status: Status): Promise<void> => {
        fs.rmSync(pagePath, { force: true });
        expect(await npmRun('report', [], {}), 'exit status of the report script').to.equal(0);

        const page = fs.readFileSync(pagePath, 'utf8');
        expect(page, 'the page\'s title, naming the run\'s status').to.include(`<title>Acceptance Report · ${status} · `);
        [registration, signIn].forEach((name) => {
            expect(page, `the page, holding the feature "${name}"`).to.include(`<h2>${name}</h2>`);
        });
    };

    const registration = 'User Registration';
    const invalidRegistrations = 'Invalid registrations create no account';
    const signIn = 'User Sign-In';
    const lockout = 'Three failed sign-in attempts lock the account';
    const recovery = 'Account owners recover locked accounts by email';

    const statusesOf = (report: AcceptanceReport, feature: string): Record<string, Status> =>
        Object.fromEntries(leavesOf(featureNamed(report, feature)).map((leaf) => [leaf.name, leaf.status]));

    const entryStatusesOf = (report: AcceptanceReport): Record<string, Status> => ({
        run: report.status,
        ...Object.fromEntries(report.features.flatMap((feature) => [feature, ...feature.rules]).map((entry) => [entry.name, entry.status])),
    });

    const registrationStatuses: Record<string, Status> = {
        'New user registers with valid details': 'passed',
        'Email address already registered': 'passed',
        'an empty string': 'passed',
        'an address missing the @ symbol': 'passed',
        'whitespace only': 'passed',
    };

    const recoveryStatuses: Record<string, Status> = {
        'Requesting a reset link': 'passed',
        'Resetting the password through the emailed link': 'passed',
        'Signing in with a stale password': 'passed',
        'Reusing a reset link': 'unimplemented',
    };

    const signInStatuses: Record<string, Status> = {
        'Registered user signs in with correct credentials': 'passed',
        'User signs in through their organisation\'s identity provider': 'skipped',
        'User returns with an active session': 'passed',
        'an incorrect password': 'passed',
        'an unregistered email address': 'passed',
        'an empty password': 'passed',
        'Failed attempts below the threshold': 'passed',
        'Failure at the lockout threshold': 'passed',
        'Sign-in to a locked account': 'passed',
        ...recoveryStatuses,
    };

    // A nested span reads as its ancestors' labels and its own, joined by ' › '.
    const spanPathsOf = (spans: SpanEntry[]): string[] => {
        const byId = new Map(spans.map((span) => [span.spanId, span]));

        const pathOf = (span: SpanEntry): string => {
            const parent = span.parentId === null ? undefined : byId.get(span.parentId);

            return parent === undefined ? span.label : `${pathOf(parent)} › ${span.label}`;
        };

        return spans.map(pathOf);
    };

    // Sorted: this suite checks which spans each execution holds, and core's suite specifies their order.
    const executionSpansOf = (feature: FeatureEntry): Record<string, string[]> =>
        Object.fromEntries(leavesOf(feature).filter((leaf) => leaf.executions.length > 0).map((leaf) => [leaf.name, spanPathsOf(soleExecution(leaf).spans).sort()]));

    const spanCountsOf = (spans: SpanEntry[]): Record<string, number> =>
        Object.fromEntries([...Map.groupBy(spans, (span) => span.label)].map(([label, runs]) => [label, runs.length]));

    const background = 'Register an account';
    const lock = 'Lock the account';
    const receive = 'Receive a reset link';
    const reset = 'Reset the password';

    const signInExecutionSpans: Record<string, string[]> = {
        'Registered user signs in with correct credentials': [background],
        'User signs in through their organisation\'s identity provider': [],
        'User returns with an active session': [background],
        'an incorrect password': [background],
        'an unregistered email address': [background],
        'an empty password': [background],
        'Failed attempts below the threshold': [background],
        'Failure at the lockout threshold': [background],
        'Sign-in to a locked account': [background, lock],
        'Requesting a reset link': [background, lock],
        'Resetting the password through the emailed link': [background, receive, `${receive} › ${lock}`],
        'Signing in with a stale password': [background, reset, `${reset} › ${receive}`, `${reset} › ${receive} › ${lock}`],
    };

    const hasPinnedContent = (report: AcceptanceReport): void => {
        expect(report.version, 'the record format version the run event carried').to.equal(installed.RECORD_FORMAT_VERSION);
        expect(report.metadata, 'metadata recorded as declared in the configuration file').to.deep.equal({ environment: 'local', runType: 'example' });
        expect(report.features.map((feature) => feature.name), 'both features in the requirements set, in the snapshot\'s order').to.deep.equal([registration, signIn]);

        const registered = featureNamed(report, registration);
        expect(registered.mirroredPath, 'mirrored path as bound by feature()').to.equal('user-registration');
        expect(registered.hasTestFile, 'a test file at the mirrored path').to.equal(true);
        expect(registered.failure, 'the registration file validated').to.equal(null);

        const signInFeature = featureNamed(report, signIn);
        expect(signInFeature.mirroredPath, 'mirrored path as bound by feature()').to.equal('user-sign-in');
        expect(signInFeature.hasTestFile, 'a test file at the mirrored path').to.equal(true);
        expect(signInFeature.failure, 'the sign-in file validated').to.equal(null);
        expect(signInFeature.tags, 'feature tag').to.deep.equal(['@sign-in']);
        expect(signInFeature.background?.steps.map((step) => step.text), 'the feature\'s Background').to.deep.equal(['the user has a registered account']);
        expect(scenarioNamed(signInFeature, 'User signs in through their organisation\'s identity provider').executions.map((execution) => execution.reason), 'the declared skip reason on the execution')
            .to.deep.equal(['no identity provider is configured for this test environment']);
        expect(examplesOf(parameterisedNamed(signInFeature, 'User signs in with invalid credentials')).map((example) => example.name), 'one example per row, in row order')
            .to.deep.equal(['an incorrect password', 'an unregistered email address', 'an empty password']);
    };

    const hasRecoveryContent = (report: AcceptanceReport): void => {
        const recoveryRule = ruleNamed(featureNamed(report, signIn), recovery);
        expect(recoveryRule.tags, 'rule tag').to.deep.equal(['@email']);
        expect(scenarioNamed(recoveryRule, 'Reusing a reset link').tags, 'scenario tag').to.deep.equal(['@wip']);
    };

    const hasPinnedSpansAndLogs = (report: AcceptanceReport): void => {
        const registered = featureNamed(report, registration);
        const signInFeature = featureNamed(report, signIn);
        const lockoutRule = ruleNamed(signInFeature, lockout);
        const recoveryRule = ruleNamed(signInFeature, recovery);

        expect(registered.spans, 'no hook spans on the registration feature').to.deep.equal([]);
        expect(executionSpansOf(registered), 'no spans in the registration tests').to.deep.equal(Object.fromEntries(Object.keys(registrationStatuses).map((name) => [name, []])));
        expect(signInFeature.spans, 'no hook spans on the sign-in feature').to.deep.equal([]);
        expect(lockoutRule.spans, 'no hook spans on the lockout rule').to.deep.equal([]);
        expect(executionSpansOf(signInFeature), 'each sign-in test\'s spans, nested as its Given nests them').to.deep.equal(Object.fromEntries(Object.entries(signInExecutionSpans).map(([name, paths]) => [name, [...paths].sort()])));

        // A rule's before-all and after-all hooks run once in each process that enters it, so once per entry.
        const recoveryEntries = spanCountsOf(recoveryRule.spans)['Start the mail catcher'] ?? 0;
        expect(recoveryEntries, 'the email rule\'s before-all hook\'s span, once per entry of the rule').to.be.at.least(1);
        expect(spanCountsOf(recoveryRule.spans), 'the email rule\'s spans around its hooks\' work, once per entry').to.deep.equal({
            'Start the mail catcher': recoveryEntries,
            'Stop the mail catcher': recoveryEntries,
        });

        const spans = [...recoveryRule.spans, ...leavesOf(signInFeature).flatMap((leaf) => leaf.executions.flatMap((execution) => execution.spans))];
        expect(spans.filter((span) => span.error !== null), 'every span concluded without an error').to.deep.equal([]);
        expect(recoveryRule.spans.filter((span) => span.parentId !== null), 'every hook span handed out by its rule').to.deep.equal([]);

        expect(recoveryRule.spans.filter((span) => span.label === 'Start the mail catcher').flatMap((span) => span.logs.map((entry) => entry.message)), 'the log written in the hook\'s span attributed to the span')
            .to.deep.equal(Array(recoveryEntries).fill('Starting the mail catcher'));
        // Exempla logs at debug level as the precondition is met. The example logs at info.
        expect(soleExecution(scenarioNamed(recoveryRule, 'Requesting a reset link')).logs.filter((entry) => entry.level === 'info').map((entry) => entry.message), 'the log written in the test outside its spans attributed to the execution')
            .to.deep.equal(['Reset email received']);
        expect(report.logs.map((entry) => entry.message), 'the span\'s and the execution\'s logs on their own entries alone').to.not.include.members(['Starting the mail catcher', 'Reset email received']);
    };

    it('passes every executed scenario on the default run and reads back as the pinned report', async () => {
        const { status, report } = await runExample('test');

        expect(status, 'exit status of the default run').to.equal(0);
        expect(report.tagExpression, 'no tag expression on the default run').to.equal('');
        expect(statusesOf(report, registration), 'User Registration statuses').to.deep.equal(registrationStatuses);
        expect(statusesOf(report, signIn), 'User Sign-In statuses').to.deep.equal(signInStatuses);
        expect(entryStatusesOf(report), 'the statuses of the run, each feature and each rule').to.deep.equal({
            run: 'passed', [registration]: 'passed', [invalidRegistrations]: 'passed', [signIn]: 'passed', [lockout]: 'passed', [recovery]: 'passed',
        });
        hasPinnedContent(report);
        hasRecoveryContent(report);
        hasPinnedSpansAndLogs(report);
        await rendersThePage('passed');
    });

    it('reads back every broken status when the broken version is swapped in', async () => {
        const { status, report } = await runExample('test:broken');

        expect(status, 'exit status of the broken run').to.not.equal(0);

        expect(statusesOf(report, registration), 'User Registration is untouched by either fault').to.deep.equal(registrationStatuses);
        expect(statusesOf(report, signIn), 'User Sign-In statuses on the broken version').to.deep.equal({
            ...signInStatuses,
            'Failure at the lockout threshold': 'failed',
            'Sign-in to a locked account': 'blocked',
            'Requesting a reset link': 'inconclusive',
            'Resetting the password through the emailed link': 'inconclusive',
            'Signing in with a stale password': 'inconclusive',
        });
        expect(entryStatusesOf(report), 'the statuses of the run, each feature and each rule').to.deep.equal({
            run: 'failed', [registration]: 'passed', [invalidRegistrations]: 'passed', [signIn]: 'failed', [lockout]: 'failed', [recovery]: 'inconclusive',
        });
        hasPinnedContent(report);

        // Each assertion library formats its failure its own way. Every one carries the stated expectation and both texts,
        // though Playwright's colours may split a text where its diff highlights.
        const lockoutRule = ruleNamed(featureNamed(report, signIn), lockout);
        ['Failure at the lockout threshold', 'Sign-in to a locked account'].forEach((name) => {
            const message = stripVTControlCharacters(soleExecution(scenarioNamed(lockoutRule, name)).error?.message ?? '');
            ['the third failed attempt should lock the account', 'Account locked', 'Sign-in failed'].forEach((part) => {
                expect(message, `the error of "${name}", carrying the off-by-one lockout`).to.include(part);
            });
        });

        const recoveryRule = ruleNamed(featureNamed(report, signIn), recovery);
        expect(recoveryRule.scenarios.flatMap((scenario) => ('executions' in scenario ? scenario.executions : [])), 'the email rule\'s scenarios never run').to.deep.equal([]);

        // Only the start span is pinned: whether an after-all hook runs once its before-all has failed differs by runner.
        const starts = recoveryRule.spans.filter((span) => span.label === 'Start the mail catcher');
        expect(starts.length, 'the email rule\'s before-all hook\'s span, once per entry of the rule').to.be.at.least(1);
        expect(starts.map((span) => span.error?.message), 'the hook failure, the cause of the rule\'s scenarios never running, carried on the rule\'s entry')
            .to.deep.equal(Array(starts.length).fill('The mail catcher failed to start'));
        await rendersThePage('failed');
    });

    it('scopes the run to the tag expression set through the TAGS wiring', async () => {
        const { status, report } = await runExample('test', { env: { TAGS: 'not @email' } });

        expect(status, 'exit status of the tag-filtered run').to.equal(0);
        expect(report.tagExpression, 'the expression on the report').to.equal('not @email');

        const retained = Object.fromEntries(Object.entries(signInStatuses).filter(([name]) => !(name in recoveryStatuses)));
        expect(featureNamed(report, signIn).rules.map((rule) => rule.name), 'the excluded rule leaves no entry').to.deep.equal([lockout]);
        expect(statusesOf(report, signIn), 'User Sign-In statuses with the email rule excluded').to.deep.equal(retained);
        expect(statusesOf(report, registration), 'User Registration statuses with the email rule excluded').to.deep.equal(registrationStatuses);
        expect(entryStatusesOf(report), 'the statuses of the run, each feature and each rule').to.deep.equal({
            run: 'passed', [registration]: 'passed', [invalidRegistrations]: 'passed', [signIn]: 'passed', [lockout]: 'passed',
        });
        hasPinnedContent(report);
    });
});
