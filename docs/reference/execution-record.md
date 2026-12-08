# Execution Record

The contract of the JSON Lines file a run writes when [`executionRecordFile`](./configuration.md#options) is set: the file's lifecycle, the events it holds and their shapes, and what a consumer may rely on. The behavioural claims are specified in [core/requirements/execution-record/](../../core/requirements/execution-record/).

The file is written as a stream. Each fact of a run is appended as its own line, by the code that observed it, at the moment it became true.

No event states a status. The record holds facts, and whether a scenario passed is a reading of those facts. The [acceptance report](./acceptance-report.md) is that reading, in one call over the file.

## Lifecycle

- When the entry point loads, the launching process empties the file and writes the `run` event, before any worker exists. Every process of the run then only appends, so a run that dies leaves everything up to the moment it died.
- Every line is one event and parses on its own. Under parallel execution, lines from different workers interleave, so events are addressed by their coordinates and `executionId`, never by line position.
- No event marks the end of the run. The last line is the last event observed. Whether the run is over is for the reader to supply, from the test runner's exit.
- Not supported: two concurrent runs sharing an execution record, and any process other than a test run, such as a listing, watch mode or an editor discovering tests. Such a process can empty the file although no test runs, or append several runs to it ([unsupported processes](./configuration.md#unsupported-processes)).

Lifecycle claims are specified in [portable-record.feature](../../core/requirements/execution-record/portable-record.feature), and emptying the file as a run opens in [run-scoped-configuration.feature](../../core/requirements/configuration/run-scoped-configuration.feature).

## The envelope

Every event carries the same fields, the envelope, stamped from wherever the writing code ran:

```typescript
type Coordinates = {
    feature: string | null;        // all four null: the run as a whole
    rule: string | null;
    scenario: string | null;
    example: string | null;
};

type Envelope = Coordinates & {
    kind: string;
    executionId: string | null;    // set on every event inside an execution; unique across the run
    spanId: string | null;         // set on every event written inside a span, the span's own events included; unique across the run
    pid: number;                   // the emitting process and thread: diagnostic only
    threadId: number;
    timestamp: number;             // epoch milliseconds at emission: diagnostic only
};
```

- **Coordinates** are names, starting from the feature name, which the [requirements set](./configuration.md#requirements-set) makes unique. An example is addressed by its row name, unique within its scenario. The snapshot's order is the specification's order, and the acceptance report's entries follow it.
- **`executionId`** groups the events of one execution. It is unique across the run, so it pairs an execution's events on its own.
- **`spanId`** names the [span](./test-api.md#spans) an event was written in. A span's own events carry it, and so does every event written while the span was open. A span's events carry the coordinates of the feature, rule or execution whose callback handed it out, and an `executionId` only when that was an execution.
- **Process, thread and timestamp** identify the writer and the instant. Nothing joins on them. The process and thread split the run's events by worker. Timestamps give intervals, but decide no status and no order.

## The events

A run of the [example project](../../examples/), one feature, serial, with the second scenario's precondition failing:

```jsonl
{"kind":"run","feature":null,"rule":null,"scenario":null,"example":null,"executionId":null,"spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200000,"runId":"3f8b…","version":1,"specification":{"requirements":"requirements/**/*.feature","tests":"tests/**/*.spec.ts"},"tagExpression":"","metadata":{"environment":"local","runType":"example"},"snapshot":[...]}
{"kind":"binding","feature":"User Registration","rule":null,"scenario":null,"example":null,"executionId":null,"spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200040,"bound":[...],"unimplemented":[],"failure":null}
{"kind":"test-started","feature":"User Registration","rule":null,"scenario":"New user registers with valid details","example":null,"executionId":"7c2e…","spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200051}
{"kind":"given-met","feature":"User Registration","rule":null,"scenario":"New user registers with valid details","example":null,"executionId":"7c2e…","spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200053}
{"kind":"log","feature":"User Registration","rule":null,"scenario":"New user registers with valid details","example":null,"executionId":"7c2e…","spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200053,"level":"debug","message":"Scenario precondition met, continuing with test"}
{"kind":"test-function-ended","feature":"User Registration","rule":null,"scenario":"New user registers with valid details","example":null,"executionId":"7c2e…","spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200061,"ended":"returned"}
{"kind":"test-ended","feature":"User Registration","rule":null,"scenario":"New user registers with valid details","example":null,"executionId":"7c2e…","spanId":null,"pid":4021,"threadId":0,"timestamp":1776247200062,"abandoned":false}
{"kind":"test-started","feature":"User Registration","rule":"Invalid registrations create no account","scenario":"Email address already registered","example":null,"executionId":"9a10…","spanId":null,...}
{"kind":"test-function-ended",...,"executionId":"9a10…","spanId":null,"ended":"threw","phase":"given","error":{"name":"AssertionError","message":"the email address should be registered: expected false to equal true","stack":"..."}}
{"kind":"test-ended",...,"executionId":"9a10…","spanId":null,"abandoned":false}
```

| Kind | Written | Payload beyond the envelope |
|---|---|---|
| `run` | Once, first, when the run opens | `runId`: a UUID, unique to the run. `version`: the format version, currently 1, bumped once per release whose promised shape changed. `specification`: the `requirements` and `tests` [declarations](./configuration.md#specification) as configured. `tagExpression`: as configured, empty string when none. `metadata`: as [declared](./configuration.md#metadata), `{}` when none. `snapshot`: the [tag-filtered requirements set](#the-snapshot) |
| `binding` | Once per test file in each process that loads it, when the framework has collected its tests, after [binding validation](./test-api.md#binding-validation) | `bound`, `unimplemented`: the scenarios the test file binds a test to and the scenarios it has no test for, each `{ rule, scenario, example }` relative to the feature; an example is the unit. `failure`: the validation error as [thrown detail](#shapes), with both sets empty, or `null` |
| `test-started` | Immediately before the test function runs | nothing |
| `given-met`, `given-unmet` | At the [`given.met()` or `given.unmet()`](./test-api.md#preconditions-and-givenmet) call, or the framework's skip before `given.met()` | `reason` on `given-unmet` |
| `test-function-ended` | When the test function ends, however it ended | `ended`: `returned`, `given-unmet` (a declared unmet precondition), or `threw` with `phase` (`given` before the marker, `behaviour` after it) and `error` as thrown detail |
| `test-ended` | Once per execution whose test started: when the framework has finished with the test, before every after hook that runs for it | `abandoned`: `true` exactly when the framework finished with the test while its test function was still running, as on a timeout |
| `span-started`, `span-ended` | Around the work of each [span](./test-api.md#spans), carrying its `spanId` | `label` and `parentId` on `span-started`: the `spanId` of the span that handed this one out, or `null` when a callback or test function did. `ended` on `span-ended`: `returned`, `given-unmet`, or `threw` with `error` as thrown detail |
| `log` | At every [logger](./logger.md) call | `level`, `message`, and `detail` when the call carried one |

Field notes:

- The `binding` event is addressed by the feature at the test file's [mirrored path](./configuration.md#the-mirror), even when a failed binding names another, and it names no file. A test file outside the [test set](./configuration.md#test-set) leaves no event. So does a test file that throws as it loads, or never calls `feature()`. Under parallel execution, a file loaded in more than one worker writes one `binding` event per load, each stating identical facts. Claims: [bindings-on-the-record.feature](../../core/requirements/execution-record/bindings-on-the-record.feature).
- A span the framework cuts short, as on a timeout, may never end. Its `span-ended` event lands only if its work eventually ends.
- Thrown values serialise to `ThrownDetail`. An `Error` is recorded as an [`Error` in log detail](./logger.md#errors-in-detail) is: its `name`, `message` and `stack`, its `cause` when it has one, an `AggregateError`'s `errors`, and its own enumerable properties. Any other value is named by its type and carries no stack. Its `message` is its own `message` property when that is a string, and its string form otherwise. Claims: [thrown-values.feature](../../utils/serialiser/requirements/thrown-values.feature).
- A log call inside a test belongs to that execution. A call outside every execution and span, such as one in a hook's work outside a span, belongs to the run, with every coordinate and the `executionId` `null`. A call while a span is open carries the span's `spanId`, coordinates and `executionId`. Claims: [every-fact-in-its-scope.feature](../../core/requirements/execution-record/every-fact-in-its-scope.feature).
- A scenario the [tag expression](./configuration.md#tag-filtering) excludes appears in no event of any kind.

### Work in hooks

The record carries the test function, and any work run in a [span](./test-api.md#spans). A hook's work is on the record when it runs in a feature's or rule's span: its interval, its logs and its failure. [Where setup belongs](./test-api.md#where-setup-belongs) says what goes in a hook.

- A setup hook that fails stops the framework running the scenarios beneath it, so they have no execution. The cause is on the record when the failing work ran in a span, and in the runner's own output either way.
- A teardown hook that fails leaves standing every execution that ran before it. Which scenarios run after it is up to the framework.

Claims: [every-fact-in-its-scope.feature](../../core/requirements/execution-record/every-fact-in-its-scope.feature).

A rule's span around a `before` hook's work, which logged and threw. It comes from the [example project](../../examples/)'s broken run:

```jsonl
{"kind":"span-started","feature":"User Sign-In","rule":"Account owners recover locked accounts by email","scenario":null,"example":null,"executionId":null,"spanId":"480e…","label":"Start the mail catcher","parentId":null,...}
{"kind":"log","feature":"User Sign-In","rule":"Account owners recover locked accounts by email","scenario":null,"example":null,"executionId":null,"spanId":"480e…","level":"info","message":"Starting the mail catcher",...}
{"kind":"span-ended","feature":"User Sign-In","rule":"Account owners recover locked accounts by email","scenario":null,"example":null,"executionId":null,"spanId":"480e…","ended":"threw","error":{"name":"Error","message":"The mail catcher failed to start","stack":"...","cause":{"name":"RangeError","message":"options.port should be >= 0 and < 65536. Received type number (65536).","stack":"..."}},...}
```

The hook rethrows, so the framework stops running the rule as it would without the span. The cause is on the record.

### The snapshot

The `run` event carries the requirements the run was checked against, as parsed: every feature the tag expression selects, in file-path order, with its Gherkin content as written. A feature with no test file is on the record from the run's first line. Binding it adds a `binding` event and executions.

```typescript
type SnapshotFeature = {
    keyword: string;
    name: string;                  // the coordinate, unique across the requirements set
    mirroredPath: string;          // the path its feature file and test file share below their roots, less their suffixes
    hasTestFile: boolean;          // whether the test set holds a file at the mirrored path, whichever files the run loads
    tags: string[];
    description: string;
    background?: Background;
    scenarios: SnapshotScenario[];
    rules: SnapshotRule[];
};

type SnapshotRule = { keyword: string; name: string; tags: string[]; description: string; background?: Background; scenarios: SnapshotScenario[] };
type SnapshotScenario = { keyword: string; name: string; tags: string[]; description: string; steps: Step[]; examples?: ExamplesSection[] };
type Background = { keyword: string; name: string; description: string; steps: Step[] };
type ExamplesSection = { keyword: string; name: string; tags: string[]; description: string; header: string[]; rows: ExampleRow[] };
type ExampleRow = { name: string; cells: string[] };      // name is cells[0], the example's coordinate
type Step = { keyword: string; text: string; docString?: DocString; dataTable?: string[][] };
type DocString = { mediaType: string | null; content: string };
```

The snapshot of the [example project](../../examples/)'s parameterised scenario, its steps shortened:

```jsonc
{
    "keyword": "Scenario", "name": "Invalid email address format", "tags": [], "description": "",
    "steps": [
        { "keyword": "When", "text": "the user registers with <an invalid email address>" },
        { "keyword": "Then", "text": "no account is created" },
        /* … */
    ],
    "examples": [
        {
            "keyword": "Examples", "name": "", "tags": [], "description": "", "header": ["an invalid email address"],
            "rows": [ { "name": "an empty string", "cells": ["an empty string"] }, { "name": "an address missing the @ symbol", "cells": ["an address missing the @ symbol"] }, /* … */ ]
        }
    ]
}
```

- Content is as written, comments and line numbers aside. Every keyword is as written, so `Scenario Outline` and `Example` stay themselves, and a file in another `# language:` keeps its own words.
- Whitespace is normalised. Keywords carry no trailing space. Descriptions lose their common leading indentation, and a doc string loses the indentation of its opening delimiter. Cells are their values as parsed: trimmed, with escapes such as `\|` resolved.
- `And` and `But` keywords are never normalised, and `<placeholder>` text is never expanded, in step text, data tables or doc strings.
- Tags sit on the feature, rule, scenario or Examples section that declares them. Readers work out the [tag cascade](./configuration.md#tag-filtering) themselves. An Examples section's tags never decide what runs.
- A Background sits once, on the feature or rule that declares it. A reader rendering a scenario prepends its feature's Background, then its rule's.
- A parameterised scenario carries its Examples sections in file order, each with its header and rows. A row's `cells` align with the header and include its name. A plain scenario carries no `examples` field.
- A data table is its rows of cells, with no row marked as a header. A doc string carries its content and media type, `null` when it has none. A step with neither carries neither field.
- A scenario the tag expression excludes is absent. A rule or feature whose scenarios are all excluded is absent entirely.
- A feature names no file. Either file is its root, then its `mirroredPath`, then its suffix, from the `run` event's `specification`: `checkout/payment` with `requirements/**/*.feature` is `requirements/checkout/payment.feature`.

Claims: [requirements-snapshot.feature](../../core/requirements/execution-record/requirements-snapshot.feature).

## Shapes

The event types are exported from the package root, so a TypeScript reader can be built against the versioned contract without copying it: `RecordEvent` (the envelope stamped onto the payload of each kind), `EventPayload`, `Envelope`, `Coordinates`, `ScenarioCoordinates`, `ThrownDetail`, `SnapshotFeature`, `SnapshotRule`, `SnapshotScenario`, `SpecificationDeclarations`, `Background`, `ExamplesSection`, `ExampleRow`, `Step` and `DocString`, plus the `RECORD_FORMAT_VERSION` constant.

```typescript
type ScenarioCoordinates = { rule: string | null; scenario: string; example: string | null };
type ThrownDetail = { name: string; message: string; stack?: string; cause?: unknown; [property: string]: unknown };
type SpecificationDeclarations = { requirements: string; tests: string };

type EventPayload =
    | { kind: 'run'; version: number; specification: SpecificationDeclarations; tagExpression: string; metadata: Record<string, unknown>; snapshot: SnapshotFeature[] }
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

type RecordEvent = Envelope & EventPayload;
```

Event kinds and optional fields are additive. A reader that does not know a kind or a field can ignore it without loss. Only a field changed or removed since the last release bumps the format version.

## Reading the record

An execution is framed by its `test-started` and `test-ended` events, and every event of it carries its `executionId`. A span is framed by its `span-started` and `span-ended` events, under one `spanId`. How the test function ended is stated on the events, never inferred from their order.

The [acceptance report](./acceptance-report.md) states what each pattern of events means. Its [status table](./acceptance-report.md#statuses) is the reading of the record, one row per pattern.

A reader of its own must hold to what the report holds to:

- Parse each line on its own, and tolerate a malformed last line: a process dying mid-append can leave one. Refuse a file with no `run` event, rather than read it as a run with no results.
- Address events by coordinates, `executionId` and `spanId`, and place them by the snapshot.
- Order events by line. Each process writes its events in the order they happen, and events from different processes are in the order they reached the file. Under parallel execution that interleaving varies between runs. Timestamps are unfit for order: many events share a millisecond, and the system clock can step back.
- Expect a `binding` event per load of a file. Identical ones collapse by coordinates.
- Derive any status, duration or total from the facts. No event states a conclusion, and no summary line is written.
