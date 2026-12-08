# Acceptance Report

The contract for reading an [execution record](./execution-record.md). One call over the record file returns the run in the shape of the requirements. The run and every entry in it get one status, derived from the facts on the record. The report is a return value, never a file the run writes. The behavioural claims are specified in [core/requirements/acceptance-report/](../../core/requirements/acceptance-report/).

## The operation

```typescript
import { acceptanceReport } from 'exempla';

const report = acceptanceReport('output/acceptance.jsonl');
```

```typescript
declare function acceptanceReport(path: string): AcceptanceReport;
```

- The path resolves from the working directory, as [`executionRecordFile`](./configuration.md#options) does. The call is synchronous and reads the file once.
- Call it after the test runner exits. The record has no end marker, so the call itself says the run is over. A run still in progress reads as whatever had been recorded by then.
- The call throws, naming the path and the cause, on a record it cannot read as a run: no file, an empty file, a first line that is not the `run` event, or a format version newer than the package's.
- It also throws on a line that does not parse, unless that line is the last. A process dying mid-append can leave one broken last line, and that line alone is dropped.
- A line of a kind the reader does not know is ignored, so a record written by a newer package with additive kinds still reads.

Claims: the operation and what it tolerates in [requirements-view.feature](../../core/requirements/acceptance-report/requirements-view.feature), and the refusals in [every-scenario-accounted-for.feature](../../core/requirements/acceptance-report/every-scenario-accounted-for.feature).

## The shape

One object per run: the record's [snapshot](./execution-record.md#the-snapshot), with its executions and spans filled in. A feature entry locates its files as the snapshot does, by its `mirroredPath` below each root the `specification` declares. Entries appear in the snapshot's order, and within a feature in feature-file order, whatever order the run executed or wrote them. The types are exported from the package root beside the event types.

```typescript
type AcceptanceReport = {
    runId: string;                     // the run id the `run` event carried
    version: number;                   // the record format version the `run` event carried
    start: number;                     // the `run` event's instant
    specification: SpecificationDeclarations;   // the declarations the `run` event carried
    tagExpression: string;
    metadata: Record<string, unknown>;
    status: Status;                  // the run's: the most severe among its features
    logs: RunLogEntry[];               // written outside every execution and span
    features: FeatureEntry[];
};

type FeatureEntry = {
    keyword: string;
    name: string;
    mirroredPath: string;              // as the snapshot carries it
    hasTestFile: boolean;              // as the snapshot carries it
    tags: string[];
    description: string;
    background?: Background;
    status: Status;
    start: number | null;              // the earliest start among the executions and spans it contains, its rules' included; null when it contains none
    end: number | null;                // the latest end among them; null when any has none
    failure: ThrownDetail | null;      // the binding validation failure, when the `binding` event carries one
    spans: SpanEntry[];                // the spans attached to the feature
    scenarios: ScenarioEntry[];
    rules: RuleEntry[];
};

type RuleEntry = { keyword: string; name: string; tags: string[]; description: string; background?: Background; status: Status; start: number | null; end: number | null; spans: SpanEntry[]; scenarios: ScenarioEntry[] };

type ScenarioEntry = PlainScenarioEntry | ParameterisedScenarioEntry;
type PlainScenarioEntry = { keyword: string; name: string; tags: string[]; description: string; steps: Step[]; status: Status; executions: ExecutionEntry[] };
type ParameterisedScenarioEntry = { keyword: string; name: string; tags: string[]; description: string; steps: Step[]; status: Status; examples: ExamplesSectionEntry[] };
type ExamplesSectionEntry = { keyword: string; name: string; tags: string[]; description: string; header: string[]; examples: ExampleEntry[] };   // an Examples section, an example entry per row
type ExampleEntry = { name: string; cells: string[]; status: Status; executions: ExecutionEntry[] };

type ExecutionEntry = {
    executionId: string;
    status: ExecutionStatus;
    start: number;                     // the test-started event's instant
    end: number | null;                // the test-ended event's instant; null when the record has none
    givenMet: number | null;           // the given-met event's instant; null when the test never met its precondition
    pid: number;                       // the process and thread that ran the test
    threadId: number;
    logs: LogEntry[];                  // written in the test outside its spans
    spans: SpanEntry[];                // the spans attached to the execution
    reason?: string;                   // a declared unmet precondition's reason
    error?: ThrownDetail;              // present on failed and blocked executions
};

type SpanEntry = {
    spanId: string;
    parentId: string | null;           // the span that handed this one out; null when a callback or test function did
    label: string;
    start: number;                     // the span-started event's instant
    end: number | null;                // the span-ended event's instant; null when the record has no span-ended event for it
    error: ThrownDetail | null;
    pid: number;                       // the process and thread that ran the span
    threadId: number;
    logs: LogEntry[];                  // the entries written while the span was open
};

type LogEntry = { level: LogLevel; message: string; detail?: unknown; timestamp: number };
type RunLogEntry = LogEntry & { pid: number; threadId: number };   // the process and thread that wrote it

type Status = 'failed' | 'inconclusive' | 'unstable' | 'blocked' | 'passed' | 'skipped' | 'unbound' | 'unimplemented';
type ExecutionStatus = 'failed' | 'inconclusive' | 'blocked' | 'passed' | 'skipped';
```

The report of the [example project](../../examples/)'s run in the [execution record reference](./execution-record.md#the-events), one feature, serial, with the second scenario's precondition failing:

```jsonc
{
    "runId": "3f8b…", "version": 1, "start": 1776247200000, "specification": { "requirements": "requirements/**/*.feature", "tests": "tests/**/*.spec.ts" }, "tagExpression": "", "metadata": { "environment": "local", "runType": "example" }, "status": "blocked", "logs": [],
    "features": [
        {
            "keyword": "Feature", "name": "User Registration", "mirroredPath": "user-registration", "hasTestFile": true,
            "tags": [], "description": "", "status": "blocked", "start": 1776247200051, "end": 1776247200088, "failure": null, "spans": [],
            "scenarios": [
                {
                    "keyword": "Scenario", "name": "New user registers with valid details", "tags": [], "description": "", "steps": [ /* lifted from the snapshot */ ],
                    "status": "passed",
                    "executions": [ { "executionId": "7c2e…", "status": "passed", "start": 1776247200051, "end": 1776247200062, "givenMet": 1776247200053, "pid": 4021, "threadId": 0, "logs": [ { "level": "debug", "message": "Scenario precondition met, continuing with test", "timestamp": 1776247200053 } ], "spans": [] } ]
                }
            ],
            "rules": [
                {
                    "keyword": "Rule", "name": "Invalid registrations create no account", "tags": [], "description": "", "status": "blocked", "start": 1776247200070, "end": 1776247200088, "spans": [],
                    "scenarios": [
                        {
                            "keyword": "Scenario", "name": "Email address already registered", "tags": [], "description": "", "steps": [ /* … */ ],
                            "status": "blocked",
                            "executions": [
                                { "executionId": "9a10…", "status": "blocked", "start": 1776247200070, "end": 1776247200088, "givenMet": null, "pid": 4021, "threadId": 0, "logs": [], "spans": [],
                                  "error": { "name": "AssertionError", "message": "the email address should be registered: expected false to equal true", "stack": "…" } }
                            ]
                        }
                    ]
                }
            ]
        }
    ]
}
```

- A scenario entry carries the Gherkin content as the snapshot does, one `status`, and every execution beneath it. It never repeats a single execution's interval, logs or error, and no entry carries a count. Pass rates, durations and totals are for the reader to compute from the arrays.
- A parameterised scenario is a group, and its examples hold the executions. The group carries the Gherkin content once, and the status its examples roll up to, but no interval or logs of its own. A consumer tells the two kinds of scenario apart by the presence of `examples`, as on the snapshot.
- A parameterised scenario's `examples` holds its Examples sections, as the snapshot does, with an example entry in place of each row. A section carries content and its example entries, and no status. Its scenario rolls up over every example in every section.
- Every [span](./test-api.md#spans) is a span entry in the entry it attaches to: the feature's, a rule's or the execution's. Each list is flat, with one entry per span whatever its label, and nesting is read from `parentId`. A span's error is on its entry and decides no status.
- A log entry lands in exactly one place, the first of these that applies:
  1. the span open when it was written
  2. the execution that logged it
  3. the run, where a hook's entries outside a span land. Each run log entry carries the process and thread that wrote it, so the run's logs split by worker.
- An execution's logs hold Exempla's own log events beside the test's, such as the one naming a block or a skip.
- A fact restated on the record counts once, however many times it appears.

Claims: [every-diagnostic-in-its-entry.feature](../../core/requirements/acceptance-report/every-diagnostic-in-its-entry.feature).

## Order

- Feature, rule, scenario and example entries follow the snapshot.
- Executions, span entries and log entries follow the record's line order, which is the order the run wrote them. So a span is listed before any span it hands out.
- Each process writes its events in the order they happen. Events from different processes are in the order they reached the record.
- No order reads a timestamp. Events written in one millisecond, or after the system clock stepped back, keep the order they were written in.

Claims: [read-in-the-order-written.feature](../../core/requirements/acceptance-report/read-in-the-order-written.feature).

## Statuses

One set of statuses serves every level. Each says what the run shows about a claim, whether the claim is one execution, a scenario, a feature or the whole run. Each status is a distinct pattern of facts on the record, and no writer ever states one. No status other than `passed` reads as passing.

Most severe first:

| Status | The claim | Carried by |
|---|---|---|
| `failed` | was shown broken | every entry |
| `inconclusive` | has no answer: a test began and did not conclude, never ran, or its file's binding failed | every entry |
| `unstable` | held in some executions and not others | every entry above the execution |
| `blocked` | could not be exercised: setup threw before the precondition was met | every entry |
| `passed` | was demonstrated | every entry |
| `skipped` | was declined by the test: a declared unmet precondition | every entry |
| `unbound` | has a test file the run bound nothing from | every entry above the execution |
| `unimplemented` | has no test | every entry above the execution |

### An execution

Each execution's status derives from its own events alone:

| Status | On the record |
|---|---|
| `passed` | `test-function-ended` with `returned`; `test-ended` with `abandoned: false` |
| `failed` | `test-function-ended` with `threw` in the `behaviour` phase, carrying the error |
| `blocked` | `test-function-ended` with `threw` in the `given` phase, carrying the error |
| `skipped` | `test-function-ended` with `given-unmet`; the entry carries the `reason` |
| `inconclusive` | `test-ended` with `abandoned: true`, as on a timeout; or no `test-ended` event, where the record stops |

The report never says why an execution is inconclusive. The entry shows where the answer was lost: its `end` is `null` where the record has no `test-ended` event.

### A scenario or example

- **With executions:** executions that agree give their status, and any disagreement gives `unstable`. A `skipped` execution is left out of the agreement, so a scenario with one execution skipped and another failed reads `failed`. Every execution skipped gives `skipped`.
- **With none:**
  - `unimplemented` where no test exists for it: its feature's `hasTestFile` is `false`, or the scenario is in the `binding` event's `unimplemented` set.
  - `unbound` where its test file exists and the run bound nothing from it: `hasTestFile` is `true`, and the feature has no `binding` event.
  - `inconclusive` otherwise: the feature has a `binding` event but the test never began. A failing setup hook can stop the framework running it, or the file's binding can fail validation, which the feature entry's `failure` carries.

A scenario executes more than once when the framework retries it. The report never says why, and every execution stays visible under the scenario's status. Each example entry derives its status as a scenario entry does.

### Every entry above

The report, each feature, each rule and each parameterised scenario reads the most severe status among its children:

| Entry | Its children |
|---|---|
| The report | its features |
| A feature | its rules, and the scenarios outside any rule |
| A rule | its scenarios |
| A parameterised scenario | its examples |

So `skipped`, `unbound` and `unimplemented` never stop a pass beside a demonstrated claim, and an entry that demonstrated nothing never reads `passed`. Take a run that demonstrated its whole specification except one scenario, whose Given could not reach the database. The run reads `blocked`, and so do that scenario's feature and rule.

Where nothing beneath was demonstrated, the entry reads the status nearest a demonstration: `skipped`, then `unbound`, then `unimplemented`.

### Reading coverage

`unimplemented` reads the same in every run, whichever test files the run loaded. So every report names each claim with no test, a narrowed run's included.

`unbound` names a test file the run did not reach. Three causes leave it, and the report does not tell them apart:

- the run did not select the file, as when the runner is given one spec file
- the file threw as it loaded, which the runner's output shows
- the file never calls [`feature()`](./test-api.md#feature)

A run narrowed inside a test file it loads, by a title filter, `.only`, `--bail` or a shard that splits the file, leaves the scenarios it passed over bound and unanswered. They read `inconclusive`. Narrow a run whose report you read by test file or with the [tag expression](./configuration.md#tag-filtering).

Claims: [one-answer-per-scenario.feature](../../core/requirements/acceptance-report/one-answer-per-scenario.feature), [every-scenario-accounted-for.feature](../../core/requirements/acceptance-report/every-scenario-accounted-for.feature) and [one-answer-for-the-specification.feature](../../core/requirements/acceptance-report/one-answer-for-the-specification.feature).

## Where a failure lands

What a scenario reads, by what failed, and where the report puts the cause. This is the same on every runner. What the runner itself shows is in each [runner's guide](../guides/).

| What fails | The scenario reads | The cause |
|---|---|---|
| Binding validation, as the file loads | `inconclusive`, no execution | the feature entry's `failure` |
| A before-all or before-each hook | `inconclusive`, no execution | the span entry on the feature or rule, when the work that threw was in a [span](./test-api.md#spans); otherwise the runner's own output |
| The framework's skip, in a before-all or before-each hook | `inconclusive`, no execution, though the runner prints the scenario skipped | the runner's own output |
| The Given phase, before `given.met()` | `blocked` | the execution's `error` |
| The behaviour phase, after `given.met()` | `failed` | the execution's `error` |
| `given.unmet(reason)`, or the framework's skip before `given.met()` | `skipped` | the execution's `reason` |
| The test function outlasting its timeout | `inconclusive` | the runner's own output |
| An after-each hook, after a passing test function | `passed` | the span entry on the feature or rule, when the work that threw was in a span; otherwise the runner's own output |
| The process dying during the scenario | `inconclusive`, with a `null` end | the runner's own output and exit code |

Claims: [one-answer-per-scenario.feature](../../core/requirements/acceptance-report/one-answer-per-scenario.feature) and [every-scenario-accounted-for.feature](../../core/requirements/acceptance-report/every-scenario-accounted-for.feature).

## The status and the exit code

The runner's exit code is the run's verdict. Exempla changes a run only by refusing what it cannot honour, such as a configuration it cannot run, a test file that does not match its feature file, or a framework's skip after `given.met()`. It never re-judges a result.

The report is the account of the run, from the specification's side. It names the claim that broke, and tells a broken Given (`blocked`) from a broken behaviour (`failed`). It also shows what the run covered, and whether retries agreed.

The two differ in these cases:

| The runner | The report | When |
|---|---|---|
| passes | `unstable` | a retry passed a test that had failed |
| passes | `skipped`, `unbound` or `unimplemented` | the run demonstrated no claim |
| passes | `inconclusive` | the framework's skip in a before-all or before-each hook stopped a test |
| passes | `inconclusive` | a title filter or `.only` passed a scenario over ([reading coverage](#reading-coverage)) |
| fails | `passed` | a check failed outside the test function, such as one in an after-each hook or an assertion count |

### Acting on the status

A rule stricter than the runner's is a script over the report, run after the runner exits:

```typescript
import { acceptanceReport } from 'exempla';

const { status } = acceptanceReport('output/acceptance.jsonl');
if (status === 'unstable') process.exit(1);
```

Routing by feature reads the same field one level down:

```typescript
for (const feature of acceptanceReport('output/acceptance.jsonl').features) {
    if (feature.status === 'failed') notify(owners[feature.name], `${feature.name} failed`);
    if (feature.status === 'blocked') notify('#environments', `${feature.name} could not be exercised`);
}
```

- **Chain the script on the runner's exit code**, as `npm test && node gate.ts` does. A run refused before it opens leaves the previous run's record in place. A script that runs whatever the exit code, as a CI step with `if: always()` does, reads the previous run's status.
- **A script needs a record.** With no `executionRecordFile` configured, `acceptanceReport` throws on the missing file.
- **Narrow a run you act on by test file or with the tag expression.** A title filter or `.only` leaves the scenarios it passed over `inconclusive`.
- **Read deeper for finer rules.** A rule that fails on any `skipped` scenario walks the entries and reads their statuses.

## Intervals

- An execution runs from its `test-started` event to its `test-ended` event. A `test-function-ended` event written after the `test-ended` event never extends it. Its `end` is `null` when the record has no `test-ended` event for it.
- A span entry runs from its `span-started` event to its `span-ended` event, with a `null` end when none was written. An execution holding a span entry with no end keeps the end its `test-ended` event gives it.
- A feature or rule runs from the earliest start to the latest end among what it contains: its executions and their spans, its own spans, and for a feature its rules' too. So a span in a `before` hook starts the feature's or rule's interval. Its `end` is `null` when any of them has no end.
- A feature or rule with no execution or span is `null` at both ends. Examples are a feature with no test file, or a feature whose failing setup hook ran outside a span and stopped every scenario running.
- An execution's `givenMet` splits its interval into the Given and the behaviour under test. It is `null` when the test never called `given.met()`.
- Timestamps give intervals, and decide no status and no order. An entry with a `null` end can never be mistaken for a finished one. Why the record stopped is for the runner's output and exit code to say.
- A test that fakes `Date`, as `vi.useFakeTimers()` or a Sinon clock does, stamps the record with fake instants while the fake is installed. Intervals and any durations derived from them are then wrong. Statuses and order are unaffected.

Claims: [requirements-view.feature](../../core/requirements/acceptance-report/requirements-view.feature).
