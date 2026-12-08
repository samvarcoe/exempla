# Logger

## Motivation

Exempla and the tools test authors build on it (page-object models, API clients, fixture factories) all need to emit diagnostics. `console` is the only built-in option, and it has four problems for test code:

- **No levels.** Everything reaches the terminal.
- **No record.** A report cannot show what was logged during scenario X.
- **Interleaving.** Parallel runs mix the output of concurrent tests.
- **No assertions.** Checking what was logged means patching a global:

```typescript
const original = console.log;
beforeEach(() => { console.log = (...args) => captured.push(args.join(' ')); });
afterEach(() => { console.log = original; });
```

A first-class logger fixes all four with one primitive. It puts every call on the run's record as a structured event, attributed to the execution that made it, and mirrors it to the console by level. However the terminal interleaves, the record reads back per execution, and an assertion on what was logged reads the record.

It only helps if new users find it and it shows the right things unprompted. A logger behind a second import path, or one that must be unmuted before it explains a blocked test, goes unused.

The diagnostic a failing run most needs is the error something caught. The natural call passes it as detail:

```typescript
try {
    await startRegistrationService();
} catch (error) {
    logger.error('Registration service failed to start', error);
    throw error;
}
```

The detail has to carry the error as the record carries a thrown value, wherever in the detail it sits, or the record holds the log message and loses the reason. The [serialiser](../serialiser/design.md) records it in the same error shape wherever it lands.

The record is the [execution record](../../core/design/execution-record.md). Whichever code observes a fact appends it, in whichever process of the run, and the writers never coordinate. Each writer needs one atomic append, and each event needs stamping with what it was serving.

Attribution is the hard part. Runners interleave concurrent executions, so "the scope currently active" has no answer at a log call: by the time a helper deep in an API model logs, another test may have started. Only the call graph reliably connects a diagnostic to the execution it serves.

## Story: Capture

As a test author, I want every diagnostic message put on the record as immutable structured data, so that I can build reports and assertions on what was logged without fighting the console

### Acceptance Criteria

- AC1: Every log call produces a log event on the attached destination, regardless of the console level
- AC2: Recorded messages are immutable point-in-time snapshots, formatted at log time
- AC3: Structured detail passed alongside a message is recorded as a serialised point-in-time snapshot; a log call never throws, whatever the detail carries
- AC4: With no destination attached, a log call mirrors to the console as usual and never throws; nothing is held for a later destination
- AC5: An error in detail, at the top level or nested at any depth, is recorded in the serialiser's error shape

### Specifications

| Requirement | Test |
|---|---|
| [`capture.feature`](requirements/capture.feature) | [`capture.spec.ts`](tests/acceptance/specs/capture.spec.ts) |

## Story: Mirroring

As a test author, I want diagnostic output to mirror to the console by level, so that interactive runs surface relevant information without flooding the terminal with low-level noise

### Acceptance Criteria

- AC1: The console level filters which events reach the console
- AC2: Console level changes take effect for subsequent calls
- AC3: The current console level is queryable and reflects the most recent change
- AC4: Mirroring sends the recorded message to the console method matching the event's level
- AC5: log is an alias for info: recorded at info level and mirrored via console.log
- AC6: The logger satisfies the ConsoleLike interface and can be substituted for Node's Console wherever a ConsoleLike is accepted
- AC7: An event's detail is delivered to the console alongside its message, through the same console method

### Specifications

| Requirement | Test |
|---|---|
| [`mirroring.feature`](requirements/mirroring.feature) | [`mirroring.spec.ts`](tests/acceptance/specs/mirroring.spec.ts) |

## Story: Scopes

As a report consumer, I want each log event to carry the attribution of the execution that caused it, so that per-execution views can be reconstructed from the record without external bookkeeping

### Acceptance Criteria

- AC1: A log call inside a logging scope produces an event attributed to that scope, from anywhere in the execution's call graph and across asynchronous boundaries, with no signature changes to intervening code
- AC2: A log call outside any scope attributes to the run
- AC3: Concurrent scoped executions attribute independently; interleaving never bleeds one execution's attribution into another
- AC4: Every log event carries the instant of the call

### Specifications

| Requirement | Test |
|---|---|
| [`scopes.feature`](requirements/scopes.feature) | [`scopes.spec.ts`](tests/acceptance/specs/scopes.spec.ts) |

## Story: Instances

As a contributor, I want to create isolated logger instances, so that the logger's behaviour and core's wiring can be exercised without touching the shared singleton's state

### Acceptance Criteria

- AC1: The factory provides independent logger instances
- AC2: The factory accepts an initial console level via options

### Specifications

| Requirement | Test |
|---|---|
| [`instances.feature`](requirements/instances.feature) | [`instances.spec.ts`](tests/acceptance/specs/instances.spec.ts) |

## Story: Public Surface

As a test author, I want the logger to expose only the operations intended for use in tests, so that nothing I can call corrupts the execution record and no method name misleads about what it does

### Acceptance Criteria

- AC1: The logger exposes exactly the documented public surface, the five console-style methods and console level control, at runtime as well as in the types
- AC2: The console level methods and their option type are named for the console mirroring they control, not for the record

### Specifications

| Requirement | Test |
|---|---|
| [`public-surface.feature`](requirements/public-surface.feature) | [`public-surface.spec.ts`](tests/acceptance/specs/public-surface.spec.ts) |

## Story: Control Surface

As a contributor, I want each appended event stamped with the logging scope it was written in, and written at once, so that writers that never coordinate still produce one attributed record

### Acceptance Criteria

- AC1: Each appended event is written whole at the moment of the call, one line per event in call order; nothing is buffered, merged, or rewritten
- AC2: The logger stamps the envelope on every appended event from the enclosing logging scope; payloads never carry their own attribution, and a payload field cannot displace a stamped one
- AC3: An append inside a scope attributes to that scope from anywhere in its call graph, across asynchronous boundaries, with no signature changes to intervening code; when scopes nest, the innermost wins
- AC4: Concurrent scoped executions attribute independently; interleaving never bleeds one execution's attribution into another
- AC5: An append outside any scope attributes to the run: coordinates, execution id and span id are all null
- AC6: Any event kind is accepted and carried opaquely; the logger understands only the envelope and the log kind
- AC7: Appended log events mirror to the console by level, under the same console level as the level methods; no other kind mirrors
- AC8: Appending with no destination attached is an error naming the missing destination, never a silent drop
- AC9: No specifier the package exports reaches the control surface

### Specifications

| Requirement | Test |
|---|---|
| [`control-surface.feature`](requirements/control-surface.feature) | [`control-surface.spec.ts`](tests/acceptance/specs/control-surface.spec.ts) |
| AC9: none, the packaging suite holds it | [`artefact.spec.ts`](../../tests/packaging/artefact.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Record everything, mirror by level | Every call is recorded whatever the console level (Capture AC1); the console level only decides what prints | The record's value is the events the terminal never showed. Rejected: one level filtering both record and console, which loses the debug events a failure investigation needs, or forces every run to `debug` |
| Default console level | `error` | Exempla logs why a test was blocked at error level. Below that, diagnostic chatter makes a passing run look broken. Rejected: `silent`, which leaves a new user a blocked test with no explanation. Rejected: `info`, which prints every helper's diagnostics |
| One shared logger for consumers | Consumers import the singleton from the package's main entry; `createLogger` stays internal | Core wires the destination and logging scopes of the shared logger alone, so only its calls reach the record. Rejected: exporting `createLogger`, whose instances core never attaches or scopes, so their calls never reach the record. Rejected: a utilities subpath, a second import path new users would not find |
| A message and one detail | Each call takes a message and optional structured detail, kept apart on the event | Detail stays queryable data on the record, and the call's two arguments map one-to-one onto the event. Rejected: printf-style varargs folded into one string, which turns that data into prose |
| Detail never throws | Detail takes the serialiser's lenient form (Capture AC3), so a value that cannot serialise records as its formatted string | A diagnostic call must never crash the test that made it. Rejected: the strict form, which throws on bad detail and fails a test at the moment it is already going wrong |
| Mirror the recorded message | The console receives the recorded message, with the detail snapshot beside it (Mirroring AC4, AC7) | What prints is what was recorded. Rejected: passing the original arguments, which lets `console`'s own formatting diverge from the record. Rejected: the message alone, which drops the detail while a failing run is being watched |
| No retrieval surface | The logger holds no events and offers no query or clear; the record is read from its file | The file is already the queryable record of every process in the run. Rejected: an in-memory buffer with a query, for assertions on logged output, which sees only its own process's calls and holds every event for the run. Cost: a suite asserting on log output reads its events from the file |
| A block scope on the async context | `runInScope(context, fn)` scopes everything in `fn`'s call graph; the innermost scope wins (Control Surface AC3) | The call graph is the only reliable attribution under interleaving. A block fits because the callers own execution boundaries: wrappers around tests and registration windows. Rejected: setting and clearing an active scope around each test, which names whichever test set it last |
| The control surface is a separate object | Destination attachment, `runInScope` and `append` live on the paired control, never on the logger (Public Surface AC1) | A consumer calling them mid-run corrupts attribution or writes an invented event, with no error to show it. Rejected: hiding them from the exported `Logger` type only, which leaves them on the object for plain-JavaScript consumers, who have no type checker |
| One write path, kinds opaque | Every writer appends through the control surface, which stamps the envelope and carries any kind (Control Surface AC2, AC6) | One module owns the line format, stamping and mirroring, and it is where the scope lives. Event schemas stay with core. Rejected: each writer appending directly, with a write discipline per writer to keep honest. Rejected: the logger owning the kind catalogue, which ties it to every report change |
| A missing destination | An error for `append` (Control Surface AC8); ordinary for the level methods (Capture AC4) | Level methods are consumer surface, called whether or not the run records. `append` is core's, so a missing destination there is a wiring defect to surface at its site. Rejected: dropping appends silently, an incomplete record with no signal. Rejected: holding events until attachment, which a process death loses |
| Atomicity claimed at emission | The logger's suite claims each event whole on the destination when the call returns; non-interleaving across writers is the execution record's claim | Within one process, synchronous appends cannot interleave, so the claim would be vacuous here. Across processes, only the record's suite can orchestrate it. Rejected: a size-bounded atomicity claim, which has no portable figure to state |
| Only log events carry a level | Other kinds are carried silently and never mirror (Control Surface AC7) | Lifecycle events are report facts, not diagnostics: a level on them would bend their schema to the console. Rejected: a level on every kind, a meaningless choice for `run` and `binding` events. Cost: the console shows no lifecycle boundaries; a failure still surfaces through the runner |

## Out of Scope

- **Destination management.** One destination, opened for append. No rotation, size limits, multiple destinations or streaming to external sinks.
