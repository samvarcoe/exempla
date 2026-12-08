# Execution Record

## Motivation

A test run is the evidence for one question: does the system meet its requirements? The evidence is only as good as the record it leaves behind.

A runner records a run in its own terms: which tests ran, in which process, in what order. That output is built for one process reaching a clean end. Real runs are rarely that. A suite runs across workers or shards, each leaving its own output. A scenario runs once per browser or device. A flaky test is retried and the runner reports the last attempt. A worker that hangs is killed, and everything it had seen goes with it. Reading such a run back against the requirements means reconstructing what happened from several partial, runner-specific outputs, and the reconstruction differs by runner and by mode.

Take one scenario, *Checkout accepts a saved card*, run on three browsers with one retry allowed. The runner prints one status: passed. Hidden inside it are four executions. Three passed and one failed, and the failure belongs to the browser that needed the retry, together with the logs from that attempt. The same word labels a claim demonstrated first time, a claim demonstrated only on a second attempt, and the whole. That status is lossy: it hides exactly the execution the requirement's owner needs to see, and every runner hides it in a form of its own.

The execution record is Exempla's own record of what a run observed, written so that none of this matters. Every fact is written the moment it happens, by whatever process saw it, as one self-describing line in one file. Nothing is summarised, ordered or interpreted at write time, so a run's record is complete whether it ran serially, in parallel, sharded, repeated, or died mid-way. The record carries the requirements as they stood when the run began, so it can be read on its own, later and elsewhere. And it is written in the specification's vocabulary rather than any runner's, so records from different projects on different runners say the same thing the same way. That is what lets records be gathered, across the shards of one run and across the runs of an estate. Each shard writes a record complete for its own shard. Reading several records as one is not yet built ([acceptance report](./acceptance-report.md), Out of Scope). The contract is in the [execution record reference](../../docs/reference/execution-record.md).

## Story: Bindings on the Record

As a tester, I want each test file's binding on the record, so that the record shows which scenarios had a test, and why a file that failed to bind never ran, without the console

### Acceptance Criteria

- AC1: Every test file the framework collects writes a `binding` event naming each scenario and example it binds, and each it has no test for
- AC2: A binding validation failure is carried on the `binding` event of the feature file its test file mirrors, whatever path the file binds
- AC3: A file that sits outside the test set leaves no `binding` event
- AC4: The tag filter shapes the bound and unimplemented sets, never whether the event is written

### Notes

- Matching tests to scenarios is [binding validation](./binding-validation.md). This story records its outcome

### Specifications

| Requirement | Test |
|---|---|
| [`execution-record/bindings-on-the-record.feature`](../requirements/execution-record/bindings-on-the-record.feature) | [`execution-record/bindings-on-the-record.spec.ts`](../tests/acceptance/specs/execution-record/bindings-on-the-record.spec.ts) |

## Story: Complete Record

As a tester, I want everything a run observed recorded as it happens, so that a run that ran in parallel, retried, ran across contexts or died mid-way still shows exactly what was demonstrated

### Acceptance Criteria

- AC1: Every fact is written by the code that observed it at the moment it became true; nothing is held for a later moment, so a run that dies leaves everything up to the moment of death
- AC2: Every execution is on the record from its start to its end, with how its test function ended and whether the framework abandoned it
- AC3: Every call to [`span`](./spans.md) is on the record from its start to its end, with its label and how its work ended
- AC4: The record states what happened, never what it means: no line states a status

### Notes

- **How a span ends**: as a test function does: returned, declared unmet, or threw, with its error.
- **Limit**: a span records its own work, not the framework's status for the hook or test around it. A span the framework abandons at a timeout ends late, reading clean, or never ends, with a `null` end. Inside a test, the execution's own end and `abandoned` flag show the abandonment.

### Specifications

| Requirement | Test |
|---|---|
| [`execution-record/complete-record.feature`](../requirements/execution-record/complete-record.feature) | [`execution-record/complete-record.spec.ts`](../tests/acceptance/specs/execution-record/complete-record.spec.ts) |

## Story: Every Fact in Its Scope

As a tester, I want every fact on the record attributed to where it happened, so that each event and log reads with the execution, span, scope or run it belongs to

### Acceptance Criteria

- AC1: A scenario executed more than once is recorded once per execution, each under its own `executionId`, with its logs, errors and boundaries attributed to it
- AC2: A span attaches to the scope whose callback handed it out, wherever it is called: the feature, a rule, the execution of the test that received it, or the span that handed it out
- AC3: A span's parent is the span that handed it out, and only that span
- AC4: The record carries the test function and the work handed to spans: a hook's work is on it only through its spans
- AC5: A log is attributed to the innermost of the open span, the execution and the run it was written in

### Notes

- Why spans attach and nest as they do is in the [spans design](./spans.md#design-decisions)
- Relies on the logger's control surface, scopes and instances: [`control-surface.feature`](../../utils/logger/requirements/control-surface.feature), [`scopes.feature`](../../utils/logger/requirements/scopes.feature) and [`instances.feature`](../../utils/logger/requirements/instances.feature)

### Specifications

| Requirement | Test |
|---|---|
| [`execution-record/every-fact-in-its-scope.feature`](../requirements/execution-record/every-fact-in-its-scope.feature) | [`execution-record/every-fact-in-its-scope.spec.ts`](../tests/acceptance/specs/execution-record/every-fact-in-its-scope.spec.ts) |

## Story: Requirements Snapshot

As a stakeholder, I want the record to carry the requirements the run was checked against, so that it can be read on its own, later and elsewhere, without the repository it came from

### Acceptance Criteria

- AC1: The record opens with every feature file the tag expression selects, whether or not a test file binds it
- AC2: The tag filter shapes the snapshot exactly as it shapes the run: nothing excluded from the run appears in the snapshot, and the expression in effect is recorded beside it
- AC3: The snapshot and the run's declared metadata are on the record before any test executes, once per run
- AC4: The snapshot lists features in one order a reader can rely on, whatever order the requirements set was declared in
- AC5: Each feature in the snapshot says whether the test set holds a test file at its mirrored path, whichever test files the run goes on to load
- AC6: The snapshot carries a feature file's Gherkin content as written, comments aside, so a feature file and its snapshot correspond one to one: every keyword, every Examples section whole, and every step's data table or doc string

### Notes

- An example is named by its row's first cell, and binding matches on that name. Further cells, data tables and doc strings are content: never delivered to the test, never checked ([test API](./test-api.md#design-decisions), *Cells are content, not data*)

### Specifications

| Requirement | Test |
|---|---|
| [`execution-record/requirements-snapshot.feature`](../requirements/execution-record/requirements-snapshot.feature) | [`execution-record/requirements-snapshot.spec.ts`](../tests/acceptance/specs/execution-record/requirements-snapshot.spec.ts) |

## Story: Portable Record

As an integrator, I want one file in the specification's own words whatever runner executed the run, so that records from any project can be read the same way and gathered together

### Acceptance Criteria

- AC1: Every line carries the same envelope: its kind, its feature-file coordinates, its `executionId` and `spanId` where they apply, diagnostic facts and a timestamp
- AC2: The record's vocabulary contains no runner or framework terms
- AC3: The record is one file at the configured path, holding only the current run, and absent when no path is configured
- AC4: Line kinds and optional fields are additive under a format version carried on the record; a reader that does not know a kind or a field can ignore it without loss, and only a field changed or removed since the last release bumps the version
- AC5: The line types and the format version are exported, so a reader can be built against the contract without transcribing it
- AC6: The record locates each feature's files by its mirrored path and the specification's declarations as configured, never by a path from the working directory
- AC7: Every run carries an identity of its own, so records from different runs are told apart wherever they are gathered

### Notes

- A run starting a fresh record is specified with [Run-scoped configuration](./configuration.md#story-run-scoped-configuration)

### Specifications

| Requirement | Test |
|---|---|
| [`execution-record/portable-record.feature`](../requirements/execution-record/portable-record.feature) | [`execution-record/portable-record.spec.ts`](../tests/acceptance/specs/execution-record/portable-record.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Flat events | Every fact appends as its own line at the moment it is observed, by the code that observed it (Complete Record AC1) | Nothing is held for a later moment, so a process death loses nothing, and logs take the same path whatever ended the execution. Rejected: a nested document per feature, which a death loses whole and whose writer must hold facts across moments. Cost: one synchronous append per event on the hot path, guarded by the performance gate |
| The snapshot is carried on the `run` event | The tag-filtered requirements set is written once, as one object on the `run` event (Requirements Snapshot AC3) | One writer at one moment, before any worker exists, so Gherkin content survives for scenarios that never execute and the report lifts it rather than rebuilding it. Rejected: snapshots written at registration, repeated per worker and absent for feature files no test file binds. Rejected: a second file, a second artefact to keep in step with the record |
| Snapshot features in path order | The `run` event lists features sorted by file path (Requirements Snapshot AC4) | The glob walk's order differs by platform, and file-path order follows the tree the reader browses. Rejected: leaving the order unpromised, which makes the snapshot's shape a property of the file system that wrote it. Rejected: mirrored-path order, which puts `payment` before `payment-refunds` where the file tree lists them the other way round |
| Files located by mirrored path | Each snapshot feature carries the path its two files share below their roots (Portable Record AC6) | One key locates both files, as `feature()` does, and does not change with the launch directory. Rejected: a path per file, from the working directory or below its root, which repeats a root or gives two names where one key pairs them. Cost: a reader opening a file joins root, path and suffix from the declaration |
| The feature coordinate stays its name | Events address a feature by its name, and only the snapshot carries its mirrored path | Every coordinate is a name, so the feature keeps the rule's, scenario's and example's form. Feature names are unique by a decision of their own ([binding validation](./binding-validation.md)), so every event stays addressable. Rejected: the mirrored path as the feature coordinate, which keys one level by path where every other level is keyed by name |
| The declarations as configured | The `run` event carries `specification` exactly as the configuration declares it (Portable Record AC6) | The declarations hold both roots and both suffixes, all a reader needs to turn a mirrored path back into either file, under the configuration's own name. Rejected: the roots alone, which drop the suffixes. Rejected: absolute roots, which carry the machine the run happened on |
| The snapshot marks each test file | Each snapshot feature says whether the test set holds a file at its mirrored path (Requirements Snapshot AC5) | The launching process sees both trees as the run opens, so the fact is written once, by the code that observed it, and a reader needs no mirror logic. Rejected: the test set listed on the `run` event, which leaves every reader to compute the mirror |
| The `binding` event's sets are `bound` and `unimplemented` | A loaded test file's selected scenarios split into those it binds and those it has no test for (Bindings on the Record AC1) | In a loaded file, a scenario with a test is bound. A scenario implemented and not bound occurs only in a file the run bound nothing from, which writes no event. Rejected: an `unbound` set, which names a different claim from the `unbound` status. Rejected: three sets, one always empty |
| The `binding` event names no file | It carries its sets and its failure, addressed by the feature its test file mirrors | The snapshot already names the feature's mirrored path and whether its test file exists, and a binding always comes from that file. Rejected: the event's own paths, a second home for the snapshot's fact |
| A Background once, where it is declared | The snapshot carries each Background on the feature or rule that declares it (Requirements Snapshot AC6) | It matches how the file is written, and a reader rendering a scenario prepends its feature's and rule's Backgrounds unambiguously. Rejected: Background steps copied into every scenario, as Cucumber's pickles carry them, which repeats them per scenario and loses where they were written |
| Examples sections whole | A scenario carries each Examples section as written, its rows inside it (Requirements Snapshot AC6) | A rendering then follows the file one to one, and a section's keyword, name, description, tags and header have a place to sit. The section is presentational: an example's identity is its row's first cell, unique across the scenario's sections. Rejected: the first column alone, which loses the claim each further column states |
| A row's cells include its name | Each Examples row carries its name and every cell, the first included | The cells align with the header column by column, so a rendering reads them in one pass, and the name stays the coordinate every event uses. Rejected: the cells beyond the first, beside the name, which offsets every row from its header. Cost: the first cell is stated twice |
| A data table is rows only | A step's data table is its rows of cells, with no header | Gherkin designates no header row: a table's first row is a header only by the reading a step gives it. Rejected: a header and data rows, as Cucumber's `hashes()` reads a table, which imposes one reading on every table |
| A doc string carries its media type | A step's doc string is its content and its media type, never its delimiter | The media type says what the content is, and a rendering can present it as such. The delimiter is punctuation, as a table's pipes are. Rejected: the delimiter as written, which no reading distinguishes |
| No comments | The snapshot carries no Gherkin comment (Requirements Snapshot AC6) | The parser keeps comments outside the document's tree, so they belong to no element, and a description is Gherkin's place for prose. Rejected: each comment attached to the element beside it, a placement Gherkin never makes |
| No line numbers | No element carries its location in the file | A rendering in file order, with keywords as written, corresponds to the file by eye, and every element is addressed by name. Rejected: line and column per element, which changes with every edit above it, so two runs of one specification differ |
| A file outside the specification writes no `binding` | A test file outside the test set leaves no event (Bindings on the Record AC3) | A `binding` event says which file answers for a feature. A file outside the specification answers for none, so an event under the feature it names would set a second answer beside its own test file's. Rejected: a failed binding under the named feature. Cost: only the runner's output shows the refusal |
| A refusal is recorded under the file's mirror | A test file in the test set writes its failure under the feature file it mirrors, not the one it binds (Bindings on the Record AC2) | A file in the test set answers for its mirror alone, so its failure reads against the claim it was meant to answer. Rejected: the feature the file binds, which sets a second answer beside that feature's own test file's. Rejected: no event, as a file outside the test set leaves, which reads a file that loaded and was refused as one the run never loaded |
| A binding is one event per file | `feature()` writes one `binding` event when its tests are collected, after binding validation (Bindings on the Record AC1) | Registration is one synchronous burst, so per-binding events add lines without adding fidelity. A file that crashes mid-registration leaves no event and reads as unbound, never as a smaller suite that succeeded. Rejected: an event per scenario, which leaves the unimplemented set and the validation failure no event to be carried on |
| Order independence discharged by the write contract | A fact that could need order carries a stamp: the phase on a throw, the `abandoned` flag on the `test-ended` event Line order across workers is only the order lines reached the file, and the writer that observes a fact knows which side of a boundary it fell on. The parallel runner variant proves the contract; a run-time proof under randomised order waits for a runner that offers one. Rejected: inferring the phase or the abandonment from event order |
| Writers never coordinate | Plural events are expected (a `binding` event per load); the reader collapses them by coordinates and `executionId` | The run's opening is its only structural ordering point, and truncation uses it. Nothing else has one, so any write-side dedupe becomes distributed coordination. Rejected: deduplicating at write time through a lock or a marker file |
| No writer identity | The `executionId` is unique across the run on its own; process and thread are diagnostics | A writer identity would only scope per-writer execution counters, which a run-wide identity does not need. Repeated registrations state identical facts, so coordinates suffice. Rejected: the process id as a join key, which every thread of a worker pool shares |
| No run seal | No run-end event; the last line is the last observed event | A seal asserts that every worker's appends are in, which no writer knows, and approximating it would be the design's least testable code. The reader supplies the run-over fact. Cost: an interruption between executions is invisible on the record; the exit code owns that diagnosis |
| The `test-ended` event carries the `abandoned` flag | Exempla's own test-ended hook writes `abandoned: true` exactly when the framework finished with the test while its test function was still running | Frameworks expose an abandoned test function unevenly or not at all, while the observed fact is the same everywhere. Rejected: the framework's own report where available, with the execution state as a fallback. Cost: a test function ending between the framework finishing with the test and the hook's read records its own end |
| The `abandoned` flag is read before any after hook | A test-ended hook is registered first in each suite holding after hooks, and the first to run for an execution writes its event | An after hook run before the read lets an abandoned test function end and read as returned. Only the innermost such hook runs first ([driver](../../adapters/driver/design.md#design-decisions)); the outer ones read too late. Rejected: one hook in the feature's suite, which a rule's after hooks precede. Rejected: one in every suite, which reads nothing new |
| Each call is an entry | The label groups; each call has its own `spanId` (Complete Record AC3) | Repeated teardown failing once in 100 runs is the case worth seeing. Rejected: one entry per label with an aggregate, which hides that one run |
| The envelope carries `spanId` beside `executionId` | Every event names the span it was written in, a span's own events included (Portable Record AC1) | Every event of a span then shares one id, as an execution's do, and the parent is carried on the `span-started` event, because the handing-out span knows it at the call. `executionId` stays, since every reader keys on the execution. Rejected: folding the execution into `spanId`, which makes finding an event's execution a walk up the span tree |
| Errors are carried on end-moment events | A throw is carried on the `test-function-ended` or `span-ended` event of the function it ended; there is no error kind | Every observed error is caught where an end-moment event already stands, so an error event would write each error twice and raise the question of which copy wins. Rejected: a standalone error kind |
| A generated run identity | The `run` event carries `runId`, a UUID the launching process generates as the run opens (Portable Record AC7) | Every run then has an identity, whether or not its configuration declares one, and a trace tool can take it as the trace ID. Rejected: an identity the configuration supplies, which metadata already carries, such as a CI run number. Cost: a run refused before it opens writes no record, so a stale record still reads as its own run; a script tells the two apart by metadata it supplies, or by the exit code |
| Kinds are additive under one format version | A reader ignores a kind it does not know; the `run` event's version bumps only when a promised shape changes (Portable Record AC4) | New kinds can then land without breaking readers already deployed. Rejected: strict kind validation, which makes every addition a coordinated upgrade |
| Optional fields are additive too | A new optional field on a promised shape leaves the format version unchanged; changing or removing a field bumps it | A reader that ignores fields it does not know loses nothing, as with kinds. Rejected: bumping on every addition, which makes every reader upgrade for facts it can ignore |

## Out of Scope

- **Reading the record.** Statuses, and every other reading of the facts, are the [acceptance report](./acceptance-report.md)'s.
- **The Gherkin dialect.** A file in another `# language:` is carried in its own words, its keywords as written, but the feature does not name its dialect. Exempla promises no language beyond English.
- **Scenarios the tag expression excludes.** The snapshot holds the run's requirements set, and a full run's record holds the whole specification ([tag filtering](./tag-filtering.md#design-decisions), *An excluded scenario leaves no trace*).
- **Non-JavaScript emitters.** The schema avoids JavaScript-specific shapes, so one is not precluded, but none is planned.

## Source

[`core/src/events.ts`](../src/events.ts) holds the record's shapes and `RECORD_FORMAT_VERSION`. [`core/src/requirements-set.ts`](../src/requirements-set.ts) reads the requirements set into the snapshot.
