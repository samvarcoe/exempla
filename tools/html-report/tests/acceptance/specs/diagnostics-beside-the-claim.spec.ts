import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { expect } from 'chai';
import { acceptanceReport } from '#exempla';
import type { AcceptanceReport, ExecutionEntry, FeatureEntry, ScenarioEntry } from '#exempla';
import { htmlReport } from '../../../src/index.ts';
import { RUN_START, launchSituation } from '../support/launch.ts';
import { useEngines } from '../support/engines.ts';
import type { HtmlReportPage } from '../support/ui-model/html-report-page.ts';
import type { Span } from '../support/ui-model/entries.ts';

describe('HTML Report - Diagnostics Beside the Claim', () => {
    const { onEveryEngine } = useEngines();
    const timeoutProject = 'tools/html-report/tests/acceptance/fixtures/timeout';

    let outputDir: string;
    let recordFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        recordFile = path.join(outputDir, 'record.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const rejectionOf = async (call: Promise<unknown>): Promise<unknown> => {
        try {
            await call;
        }
        catch (error) {
            return error;
        }

        throw new Error('Expected the run not to conclude, but it did');
    };

    const featureNamed = (report: AcceptanceReport, name: string): FeatureEntry => report.features.find((feature) => feature.name === name)!;

    const scenarioNamed = (feature: FeatureEntry, name: string): ScenarioEntry =>
        [...feature.scenarios, ...feature.rules.flatMap((rule) => rule.scenarios)].find((scenario) => scenario.name === name)!;

    const executionsOf = (report: AcceptanceReport, feature: string, scenario: string): ExecutionEntry[] => {
        const entry = scenarioNamed(featureNamed(report, feature), scenario);

        return 'executions' in entry ? entry.executions : [];
    };

    describe('Every field the report carries is on the page', () => {
        it('Run', async () => {
            await launchSituation('run-of-a-specification', recordFile);
            const report = acceptanceReport(recordFile);
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                await page.run.runId.shouldRead(report.runId);
                await page.run.requirements.shouldRead('requirements/run-of-a-specification/**/*.feature');
                await page.run.tests.shouldRead('tests/run-of-a-specification/**/*.spec.ts');
            });
        });

        it('Feature with a test file', async () => {
            await launchSituation('bare-run', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Bare Run');
                await feature.unfold();
                await feature.details.unfold();

                await feature.mirroredPath.shouldRead('bare-run');
                await feature.testFile.shouldRead('exists');
            });
        });

        it('Feature with no test file', async () => {
            await launchSituation('no-test-file', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report No Test File');
                await feature.unfold();
                await feature.details.unfold();

                await feature.mirroredPath.shouldRead('no-test-file');
                await feature.testFile.shouldShowNone();
            });
        });

        it('Execution', async () => {
            await launchSituation('bare-run', recordFile);
            const report = acceptanceReport(recordFile);
            const [execution] = executionsOf(report, 'HTML Report Bare Run', 'A claim');
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Bare Run');
                await feature.unfold();
                const { details } = feature.scenario('A claim');
                await details.unfold();
                const onPage = details.soleExecution;

                await onPage.executionId.shouldRead(execution.executionId);
                await onPage.process.shouldRead(String(execution.pid));
                await onPage.thread.shouldRead(String(execution.threadId));
            });
        });

        it('Span', async () => {
            await launchSituation('span', recordFile);
            const report = acceptanceReport(recordFile);
            const [{ spans: [span] }] = executionsOf(report, 'HTML Report Span', 'Customer signs in');
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const onPage = page.feature('HTML Report Span').scenario('Customer signs in').details.soleExecution.span('Sign in');

                await onPage.label.shouldRead('Sign in');
                await onPage.spanId.shouldRead(span.spanId);
                await onPage.process.shouldRead(String(span.pid));
                await onPage.thread.shouldRead(String(span.threadId));
            });
        });

        it('Log entry with structured detail', async () => {
            await launchSituation('log-with-detail', recordFile, { clock: true });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const entry = page.feature('HTML Report Log With Detail').scenario('A claim logging detail').details.soleExecution.logs.entry('log-with-detail-breadcrumb');

                await entry.level.shouldRead('info');
                await entry.message.shouldRead('log-with-detail-breadcrumb');
                await entry.timestamp.shouldReadInstant(RUN_START + 10);
                await entry.detail.shouldHoldJson({ tenant: '3f9a', roles: ['admin', 'auditor'] });
            });
        });

        it('Error with a cause and further properties', async () => {
            await launchSituation('error-with-cause', recordFile);
            const report = acceptanceReport(recordFile);
            const [{ error }] = executionsOf(report, 'HTML Report Error With Cause', 'Failing with a wrapped error');
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const onPage = page.feature('HTML Report Error With Cause').scenario('Failing with a wrapped error').stopped;

                await onPage.errorName.shouldRead('Error');
                await onPage.message.shouldRead('error-wrapping-breadcrumb');
                await onPage.stackTrace.shouldReadExactly(error!.stack!);
                await onPage.properties.shouldHoldJson({ cause: error!.cause, code: 'E_DECLINED', status: 402 });
            });
        });

        it('Declared unmet precondition', async () => {
            await launchSituation('declared-unmet', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Declared Unmet');
                await feature.unfold();

                await feature.scenario('Customer pays by bank transfer').stopped.reason.shouldRead('bank transfers are disabled in this environment');
            });
        });
    });

    describe('Every diagnostic shows in the entry the report places it in', () => {
        it('Retried scenario', async () => {
            await launchSituation('fails-then-passes', recordFile, { project: 'tools/html-report/tests/acceptance/fixtures/retried' });
            const report = acceptanceReport(recordFile);
            const executions = executionsOf(report, 'HTML Report Fails Then Passes', 'Failing then passing claim');
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Fails Then Passes');
                await feature.unfold();
                const { details } = feature.scenario('Failing then passing claim');
                await details.unfold();

                await details.executionIds.shouldList(executions.map((execution) => execution.executionId));
                await details.executionStatuses.shouldList(['failed', 'passed']);
            });
        });

        it('Example\'s executions', async () => {
            await launchSituation('example-executions', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Example Executions');
                await feature.unfold();
                const { details } = feature.scenario('A logging parameterised claim').example('first example');
                await details.unfold();

                await details.soleExecution.logs.shouldHoldEntry('first example-breadcrumb');
                await details.soleExecution.logs.shouldNotHoldEntry('second example-breadcrumb');
            });
        });

        it('Entry logged in a test', async () => {
            await launchSituation('log-in-test', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();

                await page.feature('HTML Report Log In Test').scenario('A logging claim').details.soleExecution.logs.shouldHoldEntry('log-in-test-breadcrumb');
                await page.shouldShowOnce('log-in-test-breadcrumb');
            });
        });

        it('Entry logged in a test\'s span', async () => {
            await launchSituation('log-in-span', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();

                await page.feature('HTML Report Log In Span').scenario('A claim logging in a span').details.soleExecution.span('Sign in').logs.shouldHoldEntry('log-in-span-breadcrumb');
                await page.shouldShowOnce('log-in-span-breadcrumb');
            });
        });

        it('Entry logged in a hook', async () => {
            await launchSituation('log-in-hook', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();

                await page.runLogs.groupHolding('log-in-hook-breadcrumb').shouldBeShown();
                await page.shouldShowOnce('log-in-hook-breadcrumb');
            });
        });

        describe('Span attached to its entry', () => {
            type Holder = 'feature' | 'rule' | 'execution';

            const spanOn = (page: HtmlReportPage, holder: Holder, label: string): Span => {
                const feature = page.feature('HTML Report Span Attachments');

                return {
                    feature: () => feature.spans.span(label),
                    rule: () => feature.rule('A rule').spans.span(label),
                    execution: () => feature.rule('A rule').scenario('Customer signs in').details.soleExecution.span(label),
                }[holder]();
            };

            const rows: { name: string; label: string; holder: Holder }[] = [
                { name: 'a feature\'s span', label: 'Start the payment stub', holder: 'feature' },
                { name: 'a rule\'s span', label: 'Register a saved card', holder: 'rule' },
                { name: 'a scenario\'s span', label: 'Sign in', holder: 'execution' },
            ];

            rows.forEach(({ name, label, holder }) => {
                it(name, async () => {
                    await launchSituation('span-attachments', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        await page.unfoldEverything();

                        await spanOn(page, holder, label).shouldBeShown();
                        await page.shouldShowOnce(label);
                    });
                });
            });
        });

        describe('Execution that threw', () => {
            const rows: { name: string; scenario: string; message: string }[] = [
                { name: 'a test that throws after its precondition is met', scenario: 'Claim that throws after its precondition is met', message: 'the order is not paid' },
                { name: 'a test that throws before its precondition is met', scenario: 'Claim that throws before its precondition is met', message: 'the payment stub is unreachable' },
            ];

            rows.forEach(({ name, scenario, message }) => {
                it(name, async () => {
                    await launchSituation('threw', recordFile);
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const feature = page.feature('HTML Report Threw');
                        await feature.unfold();
                        const { stopped } = feature.scenario(scenario);

                        await stopped.errorName.shouldRead('Error');
                        await stopped.message.shouldRead(message);
                    });
                });
            });
        });

        it('Span that threw', async () => {
            await launchSituation('span-threw', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const { error } = page.feature('HTML Report Span Threw').scenario('Customer pays with a declined card').details.soleExecution.span('Charge the card');

                await error.errorName.shouldRead('Error');
                await error.message.shouldRead('the card was declined');
            });
        });

        it('Binding failure', async () => {
            await rejectionOf(launchSituation('binding-failure', recordFile));
            const report = acceptanceReport(recordFile);
            const { failure } = featureNamed(report, 'HTML Report Binding Failure');
            const html = htmlReport(report);

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Binding Failure');
                await feature.unfold();

                await feature.failure.errorName.shouldRead(failure!.name);
                await feature.failure.message.shouldRead(failure!.message);
            });
        });
    });

    describe('Spans nest within the span that handed them out', () => {
        it('Nested spans', async () => {
            await launchSituation('nested-spans', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const execution = page.feature('HTML Report Nested Spans').scenario('Customer signs in').details.soleExecution;
                const signIn = execution.span('Sign in');

                await execution.spans.shouldList(['Sign in']);
                await signIn.children.shouldList(['Request a token']);
                await signIn.children.span('Request a token').children.shouldList(['Fetch the nonce']);
            });
        });
    });

    describe('What stopped a claim shows beneath it, with its details still folded', () => {
        it('Scenario\'s error', async () => {
            await launchSituation('threw', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Threw');
                await feature.unfold();
                const scenario = feature.scenario('Claim that throws after its precondition is met');

                await scenario.stopped.errorName.shouldBeShown();
                await scenario.stopped.message.shouldRead('the order is not paid');
                await scenario.details.shouldBeFolded();
            });
        });

        it('Example\'s error', async () => {
            await launchSituation('examples-sections', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Examples Sections');
                await feature.unfold();
                const scenario = feature.scenario('Order is charged in its currency');

                await scenario.example('cent').stopped.errorName.shouldBeShown();
                await scenario.example('cent').details.shouldBeFolded();
                await scenario.example('euro').stopped.shouldBeAbsent();
            });
        });

        it('Retried scenario\'s error', async () => {
            await launchSituation('fails-then-passes', recordFile, { project: 'tools/html-report/tests/acceptance/fixtures/retried' });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Fails Then Passes');
                await feature.unfold();
                const scenario = feature.scenario('Failing then passing claim');

                await scenario.stopped.errorName.shouldBeShown();
                await scenario.stopped.execution.shouldRead('Execution 1 of 2');
                await scenario.details.shouldBeFolded();
            });
        });

        it('Unmet precondition\'s reason', async () => {
            await launchSituation('declared-unmet', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Declared Unmet');
                await feature.unfold();
                const scenario = feature.scenario('Customer pays by bank transfer');

                await scenario.stopped.reason.shouldBeShown();
                await scenario.details.shouldBeFolded();
            });
        });
    });

    describe('Logs, spans and stacks start folded', () => {
        it('Run\'s logs', async () => {
            await launchSituation('log-in-hook', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.runLogs.shouldBeFolded();
            });
        });

        it('Feature\'s and rule\'s spans', async () => {
            await launchSituation('span-attachments', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Span Attachments');
                await feature.unfold();

                await feature.rule('A rule').unfold();

                await feature.details.shouldBeFolded();
                await feature.spans.shouldBeHidden();
                await feature.rule('A rule').details.shouldBeFolded();
                await feature.rule('A rule').spans.shouldBeHidden();
            });
        });

        it('Error\'s stack', async () => {
            await launchSituation('threw', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Threw');
                await feature.unfold();
                const { stopped } = feature.scenario('Claim that throws after its precondition is met');

                await stopped.errorName.shouldBeShown();
                await stopped.message.shouldBeShown();
                await stopped.stack.shouldBeFolded();
            });
        });
    });

    describe('An execution shows its Given and behaviour phases apart', () => {
        it('Precondition met', async () => {
            await launchSituation('phases', recordFile, { clock: true });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Phases');
                await feature.unfold();
                const { details } = feature.scenario('Customer pays with a saved card');
                await details.unfold();
                const { givenPhase, behaviourPhase } = details.soleExecution;

                await givenPhase.duration.shouldReadDuration(15);
                await behaviourPhase.duration.shouldReadDuration(25);
            });
        });

        describe('Precondition never met', () => {
            const rows: { name: string; fixture: string; feature: string; scenario: string }[] = [
                { name: 'a test that throws before its precondition is met', fixture: 'throws-before-met', feature: 'HTML Report Throws Before Met', scenario: 'Claim that throws before its precondition is met' },
                { name: 'a test that declares its precondition unmet', fixture: 'declares-unmet', feature: 'HTML Report Declares Unmet', scenario: 'Claim that declares its precondition unmet' },
            ];

            rows.forEach(({ name, fixture, feature: featureName, scenario }) => {
                it(name, async () => {
                    await launchSituation('never-met', recordFile, { tests: [`tests/never-met/${fixture}.spec.ts`], clock: true });
                    const html = htmlReport(acceptanceReport(recordFile));

                    await onEveryEngine(html, async (page) => {
                        const feature = page.feature(featureName);
                        await feature.unfold();
                        const { details } = feature.scenario(scenario);
                        await details.unfold();
                        const { givenPhase, behaviourPhase } = details.soleExecution;

                        await givenPhase.duration.shouldReadDuration(15);
                        await behaviourPhase.shouldBeAbsent();
                    });
                });
            });
        });
    });

    describe('Ended entries show their start and duration', () => {
        it('Execution, span, rule and feature', async () => {
            await launchSituation('ended-entries', recordFile, { clock: true });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const feature = page.feature('HTML Report Ended Entries');
                const rule = feature.rule('A rule');
                const execution = rule.scenario('Customer signs in').details.soleExecution;
                const span = execution.span('Sign in');

                await execution.start.shouldReadInstant(RUN_START);
                await execution.duration.shouldReadDuration(60);
                await span.start.shouldReadInstant(RUN_START + 10);
                await span.duration.shouldReadDuration(20);
                await rule.start.shouldReadInstant(RUN_START);
                await rule.duration.shouldReadDuration(60);
                await feature.start.shouldReadInstant(RUN_START);
                await feature.duration.shouldReadDuration(60);
            });
        });

        it('Test that times out', async () => {
            await launchSituation('times-out', recordFile, { project: timeoutProject, clock: true });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Times Out');
                await feature.unfold();
                const { details } = feature.scenario('Timing out claim');
                await details.unfold();
                const execution = details.soleExecution;

                await execution.start.shouldReadInstant(RUN_START);
                await execution.duration.shouldReadDuration(40);
                await execution.unfinished.shouldNotBeMarked();
            });
        });
    });

    describe('Entries the record stops in are marked unfinished', () => {
        it('Process dying after the precondition is met', async () => {
            await rejectionOf(launchSituation('process-death', recordFile, { clock: true }));
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const feature = page.feature('HTML Report Process Death');
                const rule = feature.rule('A rule the process dies in');
                const execution = rule.scenario('Dying claim').details.soleExecution;

                for (const entry of [execution, execution.behaviourPhase, rule, feature]) {
                    await entry.unfinished.shouldBeMarked();
                    await entry.duration.shouldBeAbsent();
                }

                await execution.start.shouldReadInstant(RUN_START);
                await rule.start.shouldReadInstant(RUN_START);
                await feature.start.shouldReadInstant(RUN_START);
            });
        });

        it('Span still running when its test times out', async () => {
            await launchSituation('span-outlasts-test', recordFile, { project: timeoutProject, clock: true });
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                await page.unfoldEverything();
                const execution = page.feature('HTML Report Span Outlasts Test').scenario('Customer pays while the card issuer hangs').details.soleExecution;

                await execution.span('Charge the card').unfinished.shouldBeMarked();
                await execution.start.shouldReadInstant(RUN_START);
                await execution.duration.shouldReadDuration(15);
            });
        });
    });

    describe('Features and rules where nothing ran show no interval', () => {
        it('Unimplemented feature', async () => {
            await launchSituation('no-test-file', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report No Test File');
                await feature.unfold();
                await feature.details.unfold();

                await feature.start.shouldBeAbsent();
                await feature.duration.shouldBeAbsent();
                await feature.unfinished.shouldNotBeMarked();
            });
        });
    });

    describe('The run\'s logs are grouped by the process and thread that wrote them', () => {
        // A serial run has one worker, and a non-isolated run puts every file in one, so their hooks cannot log
        // from several processes.
        const doesNotApplyTo = ['serial', 'non-isolated'];

        it('Hooks logging in several processes', async function () {
            if (doesNotApplyTo.includes(process.env.VARIANT_MODE!)) {
                this.skip();
            }

            const arrivals = path.join(outputDir, 'arrivals');
            fs.mkdirSync(arrivals);

            await launchSituation('several-processes', recordFile, { project: 'tools/html-report/tests/acceptance/fixtures/two-workers', env: { ARRIVALS_DIRECTORY: arrivals } });
            const report = acceptanceReport(recordFile);
            const html = htmlReport(report);

            const writerOf = (message: string): string => {
                const { pid, threadId } = report.logs.find((entry) => entry.message === message)!;

                return `${pid}:${threadId}`;
            };
            expect(writerOf('first-file-first-breadcrumb'), 'The hooks should log from several processes').to.not.equal(writerOf('second-file-first-breadcrumb'));

            const written = report.logs.map((entry) => entry.message);
            const [earlier, later] = written.indexOf('first-file-first-breadcrumb') < written.indexOf('second-file-first-breadcrumb')
                ? ['first-file-first-breadcrumb', 'second-file-first-breadcrumb']
                : ['second-file-first-breadcrumb', 'first-file-first-breadcrumb'];

            await onEveryEngine(html, async (page) => {
                await page.runLogs.unfold();

                await page.runLogs.shouldGroupByWriter();
                await page.runLogs.groupHolding('first-file-first-breadcrumb').logs.shouldHoldInOrder(['first-file-first-breadcrumb', 'first-file-second-breadcrumb']);
                await page.runLogs.groupHolding('second-file-first-breadcrumb').logs.shouldHoldInOrder(['second-file-first-breadcrumb', 'second-file-second-breadcrumb']);
                await page.runLogs.shouldListGroupHoldingBefore(earlier, later);
            });
        });
    });

    describe('Every log entry shows, whatever its level', () => {
        it('Entries at every level', async () => {
            await launchSituation('every-level', recordFile);
            const html = htmlReport(acceptanceReport(recordFile));

            await onEveryEngine(html, async (page) => {
                const feature = page.feature('HTML Report Every Level');
                await feature.unfold();
                const { details } = feature.scenario('A claim logging at every level');
                await details.unfold();
                const { logs } = details.soleExecution;

                for (const level of ['debug', 'info', 'warn', 'error']) {
                    await logs.entry(`${level}-breadcrumb`).level.shouldRead(level);
                }
                await logs.entry('Scenario precondition met, continuing with test').level.shouldRead('debug');
            });
        });
    });
});
