import * as fs from 'node:fs';
import { resolve } from 'node:path';

import type { LogLevel } from '../../utils/logger/src/index.ts';
import type { Background, RecordEvent, SpecificationDeclarations, SnapshotFeature, SnapshotRule, SnapshotScenario, Step, ThrownDetail } from './events.ts';
import { RECORD_FORMAT_VERSION } from './events.ts';

/** What the run shows about a claim, at every level of the report. */
export type Status = 'failed' | 'inconclusive' | 'unstable' | 'blocked' | 'passed' | 'skipped' | 'unbound' | 'unimplemented';
/** The status of one execution, derived from its own events. */
export type ExecutionStatus = Extract<Status, 'failed' | 'inconclusive' | 'blocked' | 'passed' | 'skipped'>;

/** One logger call, on the execution or span it was written in. */
export type LogEntry = { level: LogLevel; message: string; detail?: unknown; timestamp: number };

/** One logger call written outside every execution and span. It carries the process and thread that wrote it, so the run's logs can be split by worker. */
export type RunLogEntry = LogEntry & { pid: number; threadId: number };

/**
 * One run of the work handed to a span, on the entry of the scope whose callback
 * handed the span out. Nesting is read from `parentId`.
 */
export type SpanEntry = {
    spanId: string;
    /** The span that handed this one out; null when its scope did. */
    parentId: string | null;
    label: string;
    /** The started event's instant. */
    start: number;
    /** The span-ended event's instant; null when the record stops inside the span. */
    end: number | null;
    error: ThrownDetail | null;
    /** The process and thread that ran the span. */
    pid: number;
    threadId: number;
    /** The log entries written while the span was open. */
    logs: LogEntry[];
};

/** One run of a test. */
export type ExecutionEntry = {
    executionId: string;
    status: ExecutionStatus;
    /** The test-started event's instant. */
    start: number;
    /** The test-ended event's instant; null when the record has none. */
    end: number | null;
    /** The given-met event's instant; null when the test never met its precondition. */
    givenMet: number | null;
    /** The process and thread that ran the test. */
    pid: number;
    threadId: number;
    /** The log entries written in the test outside its spans. */
    logs: LogEntry[];
    /** The spans attached to this execution, in the order they started. */
    spans: SpanEntry[];
    /** A declared unmet precondition's reason. */
    reason?: string;
    /** Present on failed and blocked executions. */
    error?: ThrownDetail;
};

/** One example of a parameterised scenario: its row, derived as a plain scenario entry is. */
export type ExampleEntry = { name: string; cells: string[]; status: Status; executions: ExecutionEntry[] };

/** One Examples section of a parameterised scenario: its Gherkin content, with an example entry per row. It carries no status. */
export type ExamplesSectionEntry = { keyword: string; name: string; tags: string[]; description: string; header: string[]; examples: ExampleEntry[] };

/** A scenario with no Examples table: its Gherkin content, status and every execution. */
export type PlainScenarioEntry = { keyword: string; name: string; tags: string[]; description: string; steps: Step[]; status: Status; executions: ExecutionEntry[] };

/** A scenario with Examples sections. Its examples carry the statuses. The group carries the status they roll up to, and no interval or logs. */
export type ParameterisedScenarioEntry = { keyword: string; name: string; tags: string[]; description: string; steps: Step[]; status: Status; examples: ExamplesSectionEntry[] };

/** A scenario entry; the presence of `examples` tells the two forms apart. */
export type ScenarioEntry = PlainScenarioEntry | ParameterisedScenarioEntry;

/** A rule with its interval, its spans, and its scenarios in feature-file order. */
export type RuleEntry = {
    keyword: string;
    name: string;
    tags: string[];
    description: string;
    background?: Background;
    status: Status;
    /** The earliest start among the executions and spans the rule contains; null when it contains none. */
    start: number | null;
    /** The latest end among them; null when any has none. */
    end: number | null;
    /** The spans attached to the rule, in the order they started. */
    spans: SpanEntry[];
    scenarios: ScenarioEntry[];
};

/** A feature with its interval, its spans, and its scenarios and rules in feature-file order. */
export type FeatureEntry = {
    keyword: string;
    name: string;
    /** The path the feature file and its test file share below their roots, as the snapshot carries it. */
    mirroredPath: string;
    /** Whether the test set holds a file at the mirrored path, as the snapshot carries it. */
    hasTestFile: boolean;
    tags: string[];
    description: string;
    background?: Background;
    status: Status;
    /** The earliest start among the executions and spans the feature contains, its rules' included; null when it contains none. */
    start: number | null;
    /** The latest end among them; null when any has none. */
    end: number | null;
    /** The binding validation failure, when the binding event carries one. */
    failure: ThrownDetail | null;
    /** The spans attached to the feature, in the order they started. */
    spans: SpanEntry[];
    scenarios: ScenarioEntry[];
    rules: RuleEntry[];
};

/** The reading of one execution record: the run in the shape of its snapshot, one entry per feature it holds. */
export type AcceptanceReport = {
    /** The run id the run event carried. */
    runId: string;
    /** The record format version the run event carried. */
    version: number;
    /** The run event's instant. */
    start: number;
    /** The specification's declarations the run event recorded. */
    specification: SpecificationDeclarations;
    tagExpression: string;
    metadata: Record<string, unknown>;
    status: Status;
    /** The log entries written outside every execution and span. */
    logs: RunLogEntry[];
    features: FeatureEntry[];
};

// Never sort events: every list keeps the record's line order, since timestamps tie and can step back.
// Coordinates match by key equality. A compound coordinate predicate leaves branches no real record reaches, whose mutants survive.

// Unknown kinds are dropped on read, so one carrying an execution id of its own opens no execution.
const KNOWN_KINDS = new Set<RecordEvent['kind']>(['run', 'binding', 'test-started', 'given-met', 'given-unmet', 'test-function-ended', 'test-ended', 'span-started', 'span-ended', 'log']);

// Most severe first. Unimplemented, the least severe, is the fallback, so a node with no children reads it too.
const SEVERITY: Status[] = ['failed', 'inconclusive', 'unstable', 'blocked', 'passed', 'skipped', 'unbound'];

const mostSevere = (children: { status: Status }[]): Status =>
    SEVERITY.find((status) => children.some((child) => child.status === status)) ?? 'unimplemented';

const readRecord = (file: string): RecordEvent[] => {
    const resolved = resolve(file);

    if (!fs.existsSync(resolved)) {
        throw new Error(`Execution record "${file}" not found`);
    }

    const lines = fs.readFileSync(resolved, 'utf8').split('\n').filter((line) => line !== '');

    if (lines.length === 0) {
        throw new Error(`Execution record "${file}" is empty`);
    }

    const events: RecordEvent[] = [];

    lines.forEach((line, index) => {
        try {
            events.push(JSON.parse(line) as RecordEvent);
        }
        catch (cause) {
            if (index !== lines.length - 1) {
                throw new Error(`Execution record "${file}" line ${index + 1} could not be parsed`, { cause });
            }
        }
    });

    const [run] = events;

    // A record whose only line is torn holds no event at all.
    if (run?.kind !== 'run') {
        throw new Error(`Execution record "${file}" does not open with a run event`);
    }

    if (run.version > RECORD_FORMAT_VERSION) {
        throw new Error(`Execution record "${file}" was written at format version ${run.version}, newer than this reader's ${RECORD_FORMAT_VERSION}`);
    }

    return events.filter((event) => KNOWN_KINDS.has(event.kind));
};

// A scope is keyed by feature and rule, a leaf by all four coordinates: keys of different lengths never collide.
const keyOf = (...coordinates: (string | null)[]): string => JSON.stringify(coordinates);

const scopeOf = (event: RecordEvent): string => keyOf(event.feature, event.rule);

const leafOf = (event: RecordEvent): string => keyOf(event.feature, event.rule, event.scenario, event.example);

const logEntryOf = (event: Extract<RecordEvent, { kind: 'log' }>): LogEntry => ({
    level: event.level,
    message: event.message,
    ...('detail' in event ? { detail: event.detail } : {}),
    timestamp: event.timestamp,
});

const logEventsOf = (events: RecordEvent[], spanId: string | null): Extract<RecordEvent, { kind: 'log' }>[] =>
    events.filter((event): event is Extract<RecordEvent, { kind: 'log' }> => event.kind === 'log' && event.spanId === spanId);

const logsOf = (events: RecordEvent[], spanId: string | null = null): LogEntry[] => logEventsOf(events, spanId).map(logEntryOf);

const runLogsOf = (events: RecordEvent[]): RunLogEntry[] => logEventsOf(events, null).map((event) => ({ ...logEntryOf(event), pid: event.pid, threadId: event.threadId }));

const spanEntriesOf = (events: RecordEvent[]): SpanEntry[] => {
    const conclusions = new Map(events
        .filter((event): event is Extract<RecordEvent, { kind: 'span-ended' }> => event.kind === 'span-ended')
        .map((event) => [event.spanId, event]));

    return events
        .filter((event): event is Extract<RecordEvent, { kind: 'span-started' }> => event.kind === 'span-started')
        .map((event) => {
            const spanId = event.spanId as string;
            const conclusion = conclusions.get(spanId);

            return {
                spanId,
                parentId: event.parentId,
                label: event.label,
                start: event.timestamp,
                end: conclusion?.timestamp ?? null,
                error: conclusion?.ended === 'threw' ? conclusion.error : null,
                pid: event.pid,
                threadId: event.threadId,
                logs: logsOf(events, spanId),
            };
        });
};

const executionEntryOf = (executionId: string, events: RecordEvent[]): ExecutionEntry => {
    const started = events.find((event) => event.kind === 'test-started') as RecordEvent;
    // Duplicate test-ended events state identical facts; the first is the fact.
    const testEnded = events.find((event): event is Extract<RecordEvent, { kind: 'test-ended' }> => event.kind === 'test-ended');
    const unmet = events.find((event): event is Extract<RecordEvent, { kind: 'given-unmet' }> => event.kind === 'given-unmet');
    const met = events.find((event) => event.kind === 'given-met');
    const entry: ExecutionEntry = {
        executionId,
        status: 'inconclusive',
        start: started.timestamp,
        end: testEnded?.timestamp ?? null,
        givenMet: met?.timestamp ?? null,
        pid: started.pid,
        threadId: started.threadId,
        logs: logsOf(events),
        spans: spanEntriesOf(events),
    };

    if (unmet) {
        entry.reason = unmet.reason;
    }

    if (testEnded === undefined || testEnded.abandoned) {
        return entry;
    }

    // A test-ended event that did not abandon the test function means the test function ended.
    const functionEnded = events.find((event): event is Extract<RecordEvent, { kind: 'test-function-ended' }> => event.kind === 'test-function-ended') as Extract<RecordEvent, { kind: 'test-function-ended' }>;

    if (functionEnded.ended === 'given-unmet') {
        return { ...entry, status: 'skipped' };
    }

    if (functionEnded.ended === 'threw') {
        return { ...entry, status: functionEnded.phase === 'given' ? 'blocked' : 'failed', error: functionEnded.error };
    }

    return { ...entry, status: 'passed' };
};

const examplesOf = (scenario: ParameterisedScenarioEntry): ExampleEntry[] => scenario.examples.flatMap((section) => section.examples);

const executionsOf = (scenarios: ScenarioEntry[]): ExecutionEntry[] =>
    scenarios.flatMap((scenario) => ('examples' in scenario ? examplesOf(scenario).flatMap((example) => example.executions) : scenario.executions));

// A span inside an execution counts too: one the record stops in leaves its scope with no end.
const intervalOf = (executions: ExecutionEntry[], spans: SpanEntry[]): { start: number | null; end: number | null } => {
    const contained = [...executions, ...executions.flatMap((execution) => execution.spans), ...spans];

    if (contained.length === 0) {
        return { start: null, end: null };
    }

    const ends = contained.map((interval) => interval.end);

    return { start: Math.min(...contained.map((interval) => interval.start)), end: ends.includes(null) ? null : Math.max(...(ends as number[])) };
};

const statusOfExecutions = (executions: ExecutionEntry[]): Status => {
    const deciding = executions.map((execution) => execution.status).filter((status) => status !== 'skipped');

    if (deciding.length === 0) {
        return 'skipped';
    }

    return deciding.every((status) => status === deciding[0]) ? deciding[0] : 'unstable';
};

class Reading {
    // Repeated loads restate identical facts, so the last binding event read is the fact.
    private readonly bindings: Map<string, Extract<RecordEvent, { kind: 'binding' }>>;
    private readonly executionsByLeaf: Map<string, [executionId: string, events: RecordEvent[]][]>;
    private readonly unattributed: RecordEvent[];
    private readonly unattributedByScope: Map<string, RecordEvent[]>;

    constructor(events: RecordEvent[]) {
        const bindings = events.filter((event): event is Extract<RecordEvent, { kind: 'binding' }> => event.kind === 'binding');
        const executions = Map.groupBy(events, (event) => event.executionId);

        this.bindings = new Map(bindings.map((event) => [event.feature as string, event]));
        this.unattributed = executions.get(null) ?? [];
        this.unattributedByScope = Map.groupBy(this.unattributed, scopeOf);
        executions.delete(null);
        this.executionsByLeaf = Map.groupBy(executions as Map<string, RecordEvent[]>, ([, own]) => leafOf(own[0]));
    }

    runLogs(): RunLogEntry[] {
        return runLogsOf(this.unattributed);
    }

    spansAt(scope: string): SpanEntry[] {
        return spanEntriesOf(this.unattributedByScope.get(scope) ?? []);
    }

    statusOf(feature: SnapshotFeature, leaf: string, executions: ExecutionEntry[]): Status {
        if (executions.length > 0) {
            return statusOfExecutions(executions);
        }

        if (!feature.hasTestFile) {
            return 'unimplemented';
        }

        const binding = this.bindings.get(feature.name);

        if (binding === undefined) {
            return 'unbound';
        }

        const unimplemented = new Set(binding.unimplemented.map((entry) => keyOf(feature.name, entry.rule, entry.scenario, entry.example)));

        return unimplemented.has(leaf) ? 'unimplemented' : 'inconclusive';
    }

    leafEntryOf(feature: SnapshotFeature, leaf: string): { status: Status; executions: ExecutionEntry[] } {
        const executions = (this.executionsByLeaf.get(leaf) ?? []).map(([executionId, own]) => executionEntryOf(executionId, own));

        return { status: this.statusOf(feature, leaf, executions), executions };
    }

    scenarioEntryOf(feature: SnapshotFeature, rule: string | null, scenario: SnapshotScenario): ScenarioEntry {
        const { examples, ...content } = scenario;

        if (examples === undefined) {
            return { ...content, ...this.leafEntryOf(feature, keyOf(feature.name, rule, scenario.name, null)) };
        }

        const sections = examples.map(({ rows, ...section }) => ({
            ...section,
            examples: rows.map((row) => ({ ...row, ...this.leafEntryOf(feature, keyOf(feature.name, rule, scenario.name, row.name)) })),
        }));

        return { ...content, status: mostSevere(sections.flatMap((section) => section.examples)), examples: sections };
    }

    ruleEntryOf(feature: SnapshotFeature, rule: SnapshotRule): RuleEntry {
        const scenarios = rule.scenarios.map((scenario) => this.scenarioEntryOf(feature, rule.name, scenario));
        const spans = this.spansAt(keyOf(feature.name, rule.name));

        return { ...rule, status: mostSevere(scenarios), ...intervalOf(executionsOf(scenarios), spans), spans, scenarios };
    }

    featureEntryOf(feature: SnapshotFeature): FeatureEntry {
        const binding = this.bindings.get(feature.name);
        const scenarios = feature.scenarios.map((scenario) => this.scenarioEntryOf(feature, null, scenario));
        const rules = feature.rules.map((rule) => this.ruleEntryOf(feature, rule));
        const spans = this.spansAt(keyOf(feature.name, null));
        const contained = [{ scenarios, spans }, ...rules];

        return {
            ...feature,
            status: mostSevere([...scenarios, ...rules]),
            ...intervalOf(contained.flatMap((scope) => executionsOf(scope.scenarios)), contained.flatMap((scope) => scope.spans)),
            failure: binding?.failure ?? null,
            spans,
            scenarios,
            rules,
        };
    }
}

/**
 * Reads the execution record at `path`, resolved against the working
 * directory, and returns the acceptance report of the run it holds. Call it
 * after the test runner exits: a run still in flight reads as whatever it has
 * recorded so far. Throws on a missing or empty file, or an unparseable line
 * other than the last. Also throws when the first line is not the run event,
 * or carries a newer format version.
 */
export const acceptanceReport = (path: string): AcceptanceReport => {
    // The run event is the record's structural basis, not one more fact of the run.
    const [run, ...rest] = readRecord(path) as [Extract<RecordEvent, { kind: 'run' }>, ...RecordEvent[]];
    const reading = new Reading(rest);
    const features = run.snapshot.map((feature) => reading.featureEntryOf(feature));

    return {
        runId: run.runId,
        version: run.version,
        start: run.timestamp,
        specification: run.specification,
        tagExpression: run.tagExpression,
        metadata: run.metadata,
        status: mostSevere(features),
        logs: reading.runLogs(),
        features,
    };
};
