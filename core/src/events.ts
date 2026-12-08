import type { ExamplesSection, Step } from '../../utils/gherkin/src/index.ts';
import type { Coordinates, LogLevel } from '../../utils/logger/src/index.ts';
import type { ThrownDetail } from '../../utils/serialiser/src/index.ts';

export type { DocString, ExampleRow, ExamplesSection, Step } from '../../utils/gherkin/src/index.ts';
export type { Coordinates } from '../../utils/logger/src/index.ts';
export type { ThrownDetail } from '../../utils/serialiser/src/index.ts';

/** The record format version the run event carries. Bumps once per release whose promised event shapes changed. */
export const RECORD_FORMAT_VERSION = 1;

/** A scope's Background declaration on the snapshot, carried once per declaring scope. */
export type Background = {
    keyword: string;
    name: string;
    description: string;
    steps: Step[];
};

/**
 * The fields every event carries. All four coordinates `null` together is the
 * run scope. `pid`, `threadId` and `timestamp` record the emitting process and
 * instant, for diagnostics only.
 */
export type Envelope = Coordinates & {
    kind: string;
    /** Set on every event of an execution and unique across the run; `null` outside one. */
    executionId: string | null;
    /** The span the event was written in, a span's own events included; `null` outside one. */
    spanId: string | null;
    pid: number;
    threadId: number;
    /** Epoch milliseconds at emission. */
    timestamp: number;
};

/** A scenario's coordinates relative to its feature, as the binding event's bound and unimplemented sets list them. */
export type ScenarioCoordinates = { rule: string | null; scenario: string; example: string | null };

/** A scenario's Gherkin content on the snapshot; `examples` holds its Examples sections, and is present only for a parameterised scenario. */
export type SnapshotScenario = { keyword: string; name: string; tags: string[]; description: string; steps: Step[]; examples?: ExamplesSection[] };

/** A rule's Gherkin content on the snapshot, with its scenarios in feature-file order. */
export type SnapshotRule = { keyword: string; name: string; tags: string[]; description: string; background?: Background; scenarios: SnapshotScenario[] };

/**
 * A feature's Gherkin content on the snapshot, after tag filtering. The name
 * is the coordinate, unique across the requirements set.
 */
export type SnapshotFeature = {
    keyword: string;
    name: string;
    /** The path the feature file and its test file share below their roots, less their suffixes. */
    mirroredPath: string;
    /** Whether the test set holds a file at the mirrored path, whichever files the run loads. */
    hasTestFile: boolean;
    tags: string[];
    description: string;
    background?: Background;
    scenarios: SnapshotScenario[];
    rules: SnapshotRule[];
};

/** The specification's two declarations, as the configuration states them. */
export type SpecificationDeclarations = { requirements: string; tests: string };

/** The payload of each event kind. */
export type EventPayload
    = | { kind: 'run'; runId: string; version: number; specification: SpecificationDeclarations; tagExpression: string; metadata: Record<string, unknown>; snapshot: SnapshotFeature[] }
      | { kind: 'binding'; bound: ScenarioCoordinates[]; unimplemented: ScenarioCoordinates[]; failure: ThrownDetail | null }
      | { kind: 'test-started' }
      | { kind: 'given-met' }
      | { kind: 'given-unmet'; reason: string }
      | { kind: 'test-function-ended'; ended: 'returned' | 'given-unmet' }
      | { kind: 'test-function-ended'; ended: 'threw'; phase: 'given' | 'behaviour'; error: ThrownDetail }
      | { kind: 'test-ended'; abandoned: boolean }
      | { kind: 'span-started'; label: string; parentId: string | null }
      | { kind: 'span-ended'; ended: 'returned' | 'given-unmet' }
      | { kind: 'span-ended'; ended: 'threw'; error: ThrownDetail }
      | { kind: 'log'; level: LogLevel; message: string; detail?: unknown };

/** One line of the execution record: the envelope plus the payload of its kind. */
export type RecordEvent = Envelope & EventPayload;
