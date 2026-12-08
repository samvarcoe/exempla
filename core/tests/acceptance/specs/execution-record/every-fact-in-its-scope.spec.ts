import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { expect } from 'chai';
import { runTests } from '../../../../../adapters/harness/src/index.ts';
import { ofKind, readStream, spansOf, eventsAt, executionAt, messagesOf, restatedFact } from '../../support/stream.ts';
import { RUN_START } from '../../support/common.ts';
import type { Address, EventOfKind, SpanEvents } from '../../support/stream.ts';
import type { RecordEvent } from '../../../../src/index.ts';

describe('Execution Record - Every Fact in Its Scope', () => {
    const defaultProject = 'core/tests/acceptance/fixtures/execution-record/default';

    let outputDir: string;
    let reportFile: string;

    beforeEach(() => {
        outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'exempla-'));
        reportFile = path.join(outputDir, 'report.jsonl');
    });

    afterEach(() => {
        fs.rmSync(outputDir, { recursive: true, force: true });
    });

    const runFixture = async (fixture: string, { clock = false } = {}): Promise<RecordEvent[]> => {
        await runTests({
            project: defaultProject,
            tests: [`tests/${fixture}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: reportFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return readStream(reportFile);
    };

    const functionEndedEventOf = (execution: RecordEvent[]): EventOfKind<'test-function-ended'> => {
        const [concluded, ...more] = ofKind(execution, 'test-function-ended');

        expect(concluded, 'A test-function-ended event in the execution').to.not.equal(undefined);
        expect(more, 'Further test-function-ended events in the execution').to.deep.equal([]);

        return concluded;
    };

    const logEventWith = (events: RecordEvent[], message: string): EventOfKind<'log'> => {
        const matching = ofKind(events, 'log').filter((event) => event.message === message);

        expect(matching, `Log events carrying "${message}"`).to.have.length(1);

        return matching[0];
    };

    const attributionOf = (event: RecordEvent) => ({ feature: event.feature, rule: event.rule, scenario: event.scenario, example: event.example, executionId: event.executionId });

    const runSpanFixture = async (fixture: string, { project = 'core/tests/acceptance/fixtures/spans/default', clock = false } = {}): Promise<RecordEvent[]> => {
        await runTests({
            project,
            tests: [`tests/${fixture}.spec.ts`],
            env: { EXECUTION_RECORD_FILE: reportFile, ...(clock ? { REPORTING_CLOCK_START: String(RUN_START) } : {}) },
        });

        return readStream(reportFile);
    };

    const spanLabelled = (events: RecordEvent[], label: string): SpanEvents => {
        const matching = spansOf(events).filter((run) => run.label === label);

        expect(matching, `Spans labelled "${label}"`).to.have.length(1);

        return matching[0];
    };

    const concludedOf = (run: SpanEvents): EventOfKind<'span-ended'> => {
        expect(run.ended, `A span-ended event for the span "${run.label}"`).to.not.equal(undefined);

        return run.ended!;
    };

    const eventsOf = (run: SpanEvents): RecordEvent[] => [run.started, concludedOf(run)];

    const coordinatesOf = (event: RecordEvent) => ({ feature: event.feature, rule: event.rule, scenario: event.scenario, example: event.example });

    const expectCoordinates = (events: RecordEvent[], address: Address, which: string): void => {
        for (const event of events) {
            expect(coordinatesOf(event), `The ${event.kind} event should carry ${which}'s coordinates`).to.deep.equal({ feature: null, rule: null, scenario: null, example: null, ...address });
        }
    };

    const expectNoExecution = (events: RecordEvent[]): void => {
        expect(events.map((event) => event.executionId), 'No event should carry an execution id').to.deep.equal(events.map(() => null));
    };

    const executionIdAt = (events: RecordEvent[], address: Address): string => ofKind(executionAt(events, address), 'test-started')[0].executionId!;

    describe('Events carry the id of the execution they belong to', () => {
        it('Scenario under a rule', async () => {
            const events = await runFixture('rules-only');
            const execution = executionAt(events, { feature: 'Reporting Rules Only', rule: 'A reporting rule', scenario: 'First rule scenario' });

            expect(execution.map((event) => event.rule), 'Every event of the execution should carry the rule\'s name in its coordinates').to.deep.equal(execution.map(() => 'A reporting rule'));
        });

        it('Parameterised scenario', async () => {
            const events = await runFixture('parameterised', { clock: true });
            const feature = 'Reporting Parameterised';
            const scenario = 'A parameterised scenario';

            const first = executionAt(events, { feature, scenario, example: 'first example' });
            const second = executionAt(events, { feature, scenario, example: 'second example' });

            expect(first.map((event) => event.example), 'Every event of the first example\'s execution should carry the example\'s name').to.deep.equal(first.map(() => 'first example'));
            expect(second.map((event) => event.example), 'Every event of the second example\'s execution should carry the example\'s name').to.deep.equal(second.map(() => 'second example'));
            expect(first[0].executionId, 'The two examples\' executions should carry distinct execution ids').to.not.equal(second[0].executionId);
        });

        it('Same scenario name across features', async () => {
            await runTests({
                project: defaultProject,
                tests: [
                    'tests/same-name-first.spec.ts',
                    'tests/same-name-second.spec.ts',
                ],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const events = readStream(reportFile);
            const scenario = 'Shared scenario name';
            const first = executionAt(events, { feature: 'Reporting Same Name First', scenario });
            const second = executionAt(events, { feature: 'Reporting Same Name Second', scenario });

            expect(first.map((event) => event.feature), 'Every event of the first execution should carry its own feature\'s name').to.deep.equal(first.map(() => 'Reporting Same Name First'));
            expect(second.map((event) => event.feature), 'Every event of the second execution should carry its own feature\'s name').to.deep.equal(second.map(() => 'Reporting Same Name Second'));
            expect(first[0].executionId, 'The two executions should carry distinct execution ids').to.not.equal(second[0].executionId);
        });

        it('Scenario executed again by the framework', async () => {
            await runTests({
                project: 'core/tests/acceptance/fixtures/execution-record/retried',
                tests: ['tests/retried.spec.ts'],
                env: { EXECUTION_RECORD_FILE: reportFile },
            });

            const events = readStream(reportFile);
            const atScenario = eventsAt(events, { feature: 'Retried Status', scenario: 'Retried scenario' });

            const starts = ofKind(atScenario, 'test-started').sort((a, b) => a.timestamp - b.timestamp);
            expect(starts, 'Two executions at the scenario\'s coordinates').to.have.length(2);

            const [first, second] = starts.map((started) => atScenario.filter((event) => event.executionId === started.executionId));
            expect(starts[0].executionId, 'The two executions should carry distinct execution ids').to.not.equal(starts[1].executionId);

            expect(functionEndedEventOf(first).ended, 'The first execution\'s test-function-ended event should record that the test function threw').to.equal('threw');
            expect(functionEndedEventOf(second).ended, 'The second execution\'s test-function-ended event should record that the test function returned').to.equal('returned');

            expect(logEventWith(events, 'first-attempt-breadcrumb').executionId, 'The first attempt\'s log event should carry the first execution\'s identity').to.equal(starts[0].executionId);
            expect(logEventWith(events, 'second-attempt-breadcrumb').executionId, 'The second attempt\'s log event should carry the second execution\'s identity').to.equal(starts[1].executionId);
        });
    });

    describe('Spans attach to the scope whose callback handed them out', () => {
        it('Feature\'s span in a before-all hook', async () => {
            const run = spanLabelled(await runSpanFixture('hook-feature-setup', { clock: true }), 'Start the payment stub');

            expectCoordinates(eventsOf(run), { feature: 'Spans Hook Feature Setup' }, 'the feature');
            expectNoExecution(eventsOf(run));
        });

        it('Rule\'s span in a before-all hook', async () => {
            const run = spanLabelled(await runSpanFixture('hook-rule-setup', { clock: true }), 'Register a saved card');

            expectCoordinates(eventsOf(run), { feature: 'Spans Hook Rule Setup', rule: 'A rule' }, 'the rule');
            expectNoExecution(eventsOf(run));
        });

        it('Feature\'s span in a before-each hook', async () => {
            const runs = spansOf(await runSpanFixture('hook-each-setup')).filter((run) => run.label === 'Reset the basket store');

            expect(runs, 'One span per scenario').to.have.length(2);

            for (const run of runs) {
                expectCoordinates(eventsOf(run), { feature: 'Spans Hook Each Setup' }, 'the feature');
                expectNoExecution(eventsOf(run));
            }
        });

        it('Example\'s span', async () => {
            const events = await runSpanFixture('example-span');
            const runs = spansOf(events);

            for (const example of ['first example', 'second example']) {
                const address = { feature: 'Spans Example', scenario: 'A parameterised scenario', example };
                const executionId = executionIdAt(events, address);
                const ran = runs.filter((run) => run.started.executionId === executionId);

                expect(ran, `One span carrying the execution id of "${example}"`).to.have.length(1);
                expectCoordinates(eventsOf(ran[0]), address, `"${example}"`);
                expect(concludedOf(ran[0]).executionId, 'The span-ended event should carry the example\'s execution id').to.equal(executionId);
            }
        });

        it('Feature\'s span called in a test', async () => {
            const run = spanLabelled(await runSpanFixture('feature-span-in-test'), 'Warm the catalogue cache');

            expectCoordinates(eventsOf(run), { feature: 'Spans Feature Span In Test' }, 'the feature');
            expectNoExecution(eventsOf(run));
        });

        it('Rule\'s span called in a test', async () => {
            const run = spanLabelled(await runSpanFixture('rule-span-in-test'), 'Register a saved card');

            expectCoordinates(eventsOf(run), { feature: 'Spans Rule Span In Test', rule: 'A rule' }, 'the rule');
            expectNoExecution(eventsOf(run));
        });
    });

    describe('A span\'s children are the spans its work is handed', () => {
        it('Nested span', async () => {
            const scenario = { feature: 'Spans Nested', scenario: 'A scenario' };
            const events = await runSpanFixture('nested-span');
            const parent = spanLabelled(events, 'Sign in');
            const child = spanLabelled(events, 'Request a token');

            expect(child.started.parentId, 'The child\'s span-started event should name the parent\'s span id').to.be.a('string').and.equal(parent.started.spanId);
            expectCoordinates(eventsOf(child), scenario, 'the scenario');
            expect(eventsOf(child).map((event) => event.executionId), 'The child\'s events should carry the scenario\'s execution id').to.deep.equal([executionIdAt(events, scenario), executionIdAt(events, scenario)]);
        });

        it('Child of a feature\'s span called in a test', async () => {
            const events = await runSpanFixture('feature-span-child');
            const parent = spanLabelled(events, 'Warm the catalogue cache');
            const child = spanLabelled(events, 'Load the prices');

            expect(child.started.parentId, 'The child\'s span-started event should name the parent\'s span id').to.be.a('string').and.equal(parent.started.spanId);
            expectCoordinates(eventsOf(child), { feature: 'Spans Feature Span Child' }, 'the feature');
            expectNoExecution(eventsOf(child));
        });

        it('Scope\'s span called while another span is open', async () => {
            const ruleSpan = spanLabelled(await runSpanFixture('rule-span-inside-span'), 'Register a saved card');

            expect(ruleSpan.started.parentId, 'The rule\'s span-started event should name no parent span: the span open around it did not hand it out').to.equal(null);
            expectCoordinates(eventsOf(ruleSpan), { feature: 'Spans Rule Span Inside Span', rule: 'A rule' }, 'the rule');
        });
    });

    describe('Hooks are on the record only through their spans', () => {
        describe('Failing setup hook', () => {
            type Row = { name: string; fixture: string; feature: string };

            const rows: Row[] = [
                { name: 'a before-all hook', fixture: 'feature-setup-fail', feature: 'Reporting Feature Setup Fail' },
                { name: 'a before-each hook', fixture: 'feature-setup-each-fail', feature: 'Reporting Feature Setup Each Fail' },
            ];

            rows.forEach(({ name, fixture, feature }) => {
                it(name, async () => {
                    const events = await runFixture(fixture);

                    for (const scenario of ['First scenario beneath the failing hook', 'Second scenario beneath the failing hook']) {
                        const atScenario = eventsAt(events, { feature, scenario });

                        expect(ofKind(atScenario, 'test-started'), `"${scenario}" should have no started event: the failing hook kept it from starting`).to.deep.equal([]);
                        expect(ofKind(atScenario, 'test-ended'), `"${scenario}" should have no test-ended event: a test that never started has nothing to end`).to.deep.equal([]);
                    }

                    expect(JSON.stringify(events), 'No event should record the hook or its failure: its work ran in no span').to.not.include(`${fixture}-breadcrumb`);
                });
            });
        });

        describe('Failing teardown hook', () => {
            type Row = { name: string; fixture: string; feature: string };

            const rows: Row[] = [
                { name: 'an after-all hook', fixture: 'feature-teardown-fail', feature: 'Reporting Feature Teardown Fail' },
                { name: 'an after-each hook', fixture: 'feature-teardown-each-fail', feature: 'Reporting Feature Teardown Each Fail' },
            ];

            rows.forEach(({ name, fixture, feature }) => {
                it(name, async () => {
                    const events = await runFixture(fixture);

                    const execution = executionAt(events, { feature, scenario: 'A passing scenario' });
                    expect(execution.map((event) => event.kind), 'The scenario\'s execution should be on the record in full: it ran before the hook failed')
                        .to.include.members(['test-started', 'given-met', 'log', 'test-function-ended', 'test-ended']);
                    expect(messagesOf(execution), 'The scenario\'s log event should be on the record').to.include(`${fixture}-log-breadcrumb`);
                    expect(JSON.stringify(events), 'No event should record the hook or its failure: its work ran in no span').to.not.include(`${fixture}-breadcrumb`);
                });
            });
        });
    });

    describe('Log calls are attributed to the execution they run in', () => {
        it('Entry logged in a test', async () => {
            const events = await runFixture('log-in-test');
            const address = { feature: 'Execution Record Log In Test', scenario: 'A logging scenario' };
            const [started] = ofKind(executionAt(events, address), 'test-started');
            const event = logEventWith(events, 'log-in-test-breadcrumb');

            expect(event.level, 'The log event should carry the entry\'s level').to.equal('warn');
            expect(attributionOf(event), 'The log event should carry the scenario\'s coordinates and execution id').to.deep.equal({
                feature: 'Execution Record Log In Test',
                rule: null,
                scenario: 'A logging scenario',
                example: null,
                executionId: started.executionId,
            });
        });

        it('Entry logged with structured detail', async () => {
            const events = await runFixture('log-with-detail');

            expect(logEventWith(events, 'log-with-detail-breadcrumb').detail, 'The log event should carry the entry\'s detail as logged').to.deep.equal({ tenant: '3f9a', roles: ['admin', 'auditor'] });
        });

        it('Entry logged in a test under a rule', async () => {
            const events = await runFixture('test-log');

            expect(logEventWith(events, 'rule-scenario-breadcrumb').rule, 'The log event should carry the rule\'s name in its coordinates').to.equal('A rule with a logging scenario');
        });

        it('Entry logged in an example', async () => {
            const events = await runFixture('log-in-example');
            const feature = 'Execution Record Log In Example';
            const scenario = 'A logging parameterised scenario';

            for (const example of ['first example', 'second example']) {
                const [started] = ofKind(executionAt(events, { feature, scenario, example }), 'test-started');
                const event = logEventWith(events, `${example}-breadcrumb`);

                expect(event.example, `The log event of "${example}" should carry the example's name in its coordinates`).to.equal(example);
                expect(event.executionId, `The log event of "${example}" should carry that example's execution id`).to.equal(started.executionId);
            }
        });
    });

    describe('Log calls inside an open span carry the span\'s id', () => {
        it('Entry logged in a test\'s span', async () => {
            const scenario = { feature: 'Spans Log In Span', scenario: 'A scenario' };
            const events = await runSpanFixture('log-in-span');
            const log = logEventWith(events, 'log-in-span-breadcrumb');

            expect(log.spanId, 'The log event should carry the span\'s id').to.be.a('string').and.equal(spanLabelled(events, 'Check out').started.spanId);
            expectCoordinates([log], scenario, 'the scenario');
            expect(log.executionId, 'The log event should carry the scenario\'s execution id').to.equal(executionIdAt(events, scenario));
        });

        it('Entry logged in a feature\'s span', async () => {
            const events = await runSpanFixture('log-in-feature-span');
            const log = logEventWith(events, 'log-in-feature-span-breadcrumb');

            expect(log.spanId, 'The log event should carry the span\'s id').to.be.a('string').and.equal(spanLabelled(events, 'Start the payment stub').started.spanId);
            expectCoordinates([log], { feature: 'Spans Log In Feature Span' }, 'the feature');
            expect(log.executionId, 'The log event should carry no execution id').to.equal(null);
        });

        it('Entry logged in a nested span', async () => {
            const events = await runSpanFixture('nested-span');
            const log = logEventWith(events, 'nested-span-breadcrumb');

            expect(log.spanId, 'The log event should carry the child\'s span id, not its parent\'s').to.be.a('string').and.equal(spanLabelled(events, 'Request a token').started.spanId);
        });

        it('Entry logged after a span concludes', async () => {
            const scenario = { feature: 'Spans Log After Span', scenario: 'A scenario' };
            const events = await runSpanFixture('log-after-span');
            const log = logEventWith(eventsAt(events, scenario), 'log-after-span-breadcrumb');

            expect(log.spanId, 'The log event should carry no span id').to.equal(null);
            expectCoordinates([log], scenario, 'the scenario');
            expect(log.executionId, 'The log event should carry the scenario\'s execution id').to.equal(executionIdAt(events, scenario));
        });
    });

    describe('Log calls outside any execution or span are attributed to the run', () => {
        describe('Entry logged in a hook', () => {
            type Row = { name: string; fixture: string; message: string };

            const rows: Row[] = [
                { name: 'a before-all hook', fixture: 'feature-log', message: 'feature-hook-breadcrumb' },
                { name: 'a before-each hook', fixture: 'before-each-log', message: 'before-each-hook-breadcrumb' },
            ];

            rows.forEach(({ name, fixture, message }) => {
                it(name, async () => {
                    const events = await runFixture(fixture);

                    expect(attributionOf(logEventWith(events, message)), 'An entry logged in a hook\'s work outside a span serves no execution, so its coordinates and execution id should all be null').to.deep.equal({
                        feature: null,
                        rule: null,
                        scenario: null,
                        example: null,
                        executionId: null,
                    });
                });
            });
        });

        it('Entry logged while no feature is executing', async () => {
            const events = await runFixture('orphan-log');

            expect(attributionOf(restatedFact(ofKind(events, 'log').filter((event) => event.message === 'orphan-breadcrumb'), 'a log event carrying "orphan-breadcrumb"')), 'An entry logged as the file loads serves no execution, so its coordinates and execution id should all be null').to.deep.equal({
                feature: null,
                rule: null,
                scenario: null,
                example: null,
                executionId: null,
            });
        });
    });
});
