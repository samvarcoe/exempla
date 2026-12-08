# Acceptance Report

## Motivation

A test run is the evidence for one question: does the system meet its requirements? The execution record is what the run observed. The acceptance report is what that evidence means: whether each claim in the specification was demonstrated.

Without it, the answer comes from the runner, in the runner's terms: which tests ran, in which process, in what order. A retried test is reported by its last attempt. A sharded suite leaves one output per shard. A scenario run once per browser is three tests with three names. The record answers no question directly either: it holds facts, one per line. Reading a status out of them means grouping lines into executions, pairing each start with its end, noticing the end that never came, and knowing that a scenario no test binds was never tested. Every team that does this by hand gets a slightly different answer at the edges: the retried test, the test that timed out, the file no test binds, the worker that died.

Take one scenario, *Checkout accepts a saved card*, run on three browsers with one retry allowed. The runner prints one status: passed. Hidden inside it are four executions: three passed and one failed, on the browser that needed the retry. The same word labels a claim demonstrated first time, a claim demonstrated only on a second attempt, and the whole. The execution record shows four executions, each with its own `executionId`. The acceptance report is what says what they mean: the scenario reads `unstable`, its four executions stand beneath that status, and the one that failed carries its error and its logs.

The report ties the record back to the specification once, in Exempla's own terms. It is structured as the requirements are, with one status for every scenario the tag expression selects, whether it ran once, four times or not at all. It is derived from the record rather than from what any runner reports. So retries, several browsers, parallelism, sharding and a crash mid-run change nothing about how it reads, and runs from many projects on different runners read the same way. The contract is in the [acceptance report reference](../../docs/reference/acceptance-report.md).

The same holds one level up. CI, a release pipeline or an alert needs one answer for the specification as a whole: did the run demonstrate it? The test runner's exit code cannot give that answer: it says whether anything went wrong, not which claims hold. A run where one setup could not reach its database exits the same way as a run where the system contradicted a claim. A run whose every scenario was declared skipped or had no test exits 0, having demonstrated nothing. Reading the answer out of the report means walking every feature, rule, scenario and example, and choosing which statuses count as breakage. Every team that does this by hand writes a slightly different rule, and a team that routes failures by feature writes it again for every feature. The report states that answer once at every level: the run, each feature, each rule and each parameterised scenario. What to do with it stays the consumer's.

## Story: Requirements View

As a stakeholder, I want the run presented in the shape of the requirements, so that I see which claims hold rather than which tests ran

### Acceptance Criteria

- AC1: The report is one reading of one run, structured as the specification is: every feature, rule, scenario and example the tag expression selects appears once, in feature-file order, with its Gherkin content, whatever order the run executed or wrote them
- AC2: Every entry carries its feature-file coordinates, which identify the same scenario across runs and repositories
- AC3: The report's vocabulary contains no runner or framework terms
- AC4: A feature, rule or span whose work began but did not run to completion is identifiable as such, and the report does not diagnose the cause
- AC5: The same record yields the same report, however many times a fact was restated, and whatever kinds of fact the reader does not know
- AC6: The report is produced by one public operation over the execution record file
- AC7: Every entry's interval covers what the run observed of it: an execution its test, a span its work, and a feature or rule the executions and spans it contains
- AC8: An execution entry carries the instant its precondition was met, which splits its interval into the Given and the behaviour under test
- AC9: The report carries the run's identity, so reports of different runs are told apart

### Specifications

| Requirement | Test |
|---|---|
| [`acceptance-report/requirements-view.feature`](../requirements/acceptance-report/requirements-view.feature) | [`acceptance-report/requirements-view.spec.ts`](../tests/acceptance/specs/acceptance-report/requirements-view.spec.ts) |

## Story: Every Diagnostic in Its Entry

As a tester, I want every log, error and span the run recorded in the entry it belongs to, so that each diagnostic reads beside the claim, scope or work it explains

### Acceptance Criteria

- AC1: Every log lands in exactly one entry: the innermost of the span, the execution and the run it was written in
- AC2: A failure is on the entry of the work that threw it: an execution's on its execution entry, a span's on its span entry
- AC3: Every [span](./spans.md) is presented in the entry it attaches to, the same on every runner
- AC4: Every call to `span` is an entry of its own, with its own interval, error and logs, so work repeated across tests is in the report each time it runs
- AC5: Span entries are listed flat, and every span's parent is determinable from its entry
- AC6: Every execution and span entry names the process and thread that ran it, as a run log entry does

### Specifications

| Requirement | Test |
|---|---|
| [`acceptance-report/every-diagnostic-in-its-entry.feature`](../requirements/acceptance-report/every-diagnostic-in-its-entry.feature) | [`acceptance-report/every-diagnostic-in-its-entry.spec.ts`](../tests/acceptance/specs/acceptance-report/every-diagnostic-in-its-entry.spec.ts) |

## Story: Read in the Order Written

As a tester, I want the report's executions, spans and logs in the order the run wrote them, so that a fast test's diagnostics read as they happened

### Acceptance Criteria

- AC1: Executions, span entries and log entries are each listed in the order the run wrote them
- AC2: No order depends on a clock: events written within one millisecond, or after the clock stepped back, read in the order they were written

### Notes

- Each process writes its events in the order they happen, and events from different processes interleave in the order they reached the record

### Specifications

| Requirement | Test |
|---|---|
| [`acceptance-report/read-in-the-order-written.feature`](../requirements/acceptance-report/read-in-the-order-written.feature) | [`acceptance-report/read-in-the-order-written.spec.ts`](../tests/acceptance/specs/acceptance-report/read-in-the-order-written.spec.ts) |

## Story: One Answer per Scenario

As a tester, I want one answer per scenario whatever the run did to it, so that retries, repeated runs and dying processes never hide a result or invent one

### Acceptance Criteria

- AC1: Every scenario the tag expression selects carries exactly one status, whether it executed once, many times, or not at all
- AC2: Every status names a distinct state of the claim, and no status other than `passed` reads as passing
- AC3: A scenario executed more than once shows every execution, each with its own status, logs and error, under one status derived from their agreement; executions that disagree read `unstable`, and a declared skip never disagrees
- AC4: A scenario the run gave no answer for reads `inconclusive`, whatever the cause: an execution that never ended, a record that stops, a test that never ran, or a binding that failed; the entries beneath show where the answer was lost, and the report does not diagnose why

### Specifications

| Requirement | Test |
|---|---|
| [`acceptance-report/one-answer-per-scenario.feature`](../requirements/acceptance-report/one-answer-per-scenario.feature) | [`acceptance-report/one-answer-per-scenario.spec.ts`](../tests/acceptance/specs/acceptance-report/one-answer-per-scenario.spec.ts) |

## Story: Every Scenario Accounted For

As a stakeholder, I want every scenario in the requirements set accounted for, so that the report shows which claims the run demonstrated, which have no test yet, and which the run did not reach

### Acceptance Criteria

- AC1: Every scenario the tag expression selects has an entry, whether or not a test binds it, a process reached it, or its file registered cleanly
- AC2: A scenario that was not demonstrated says why no answer came: `unimplemented` where no test exists for it, `unbound` where its feature has a test file the run bound nothing from, and `inconclusive` where the run loaded its test file and no answer came
- AC3: A feature whose binding failed validation carries the failure, so the report explains the abort without the console
- AC4: A record with no structural basis, or damaged anywhere but the line a dying process was writing, is refused rather than read as a run with fewer results
- AC5: Unimplemented and unbound entries carry the scenario's Gherkin content, exactly as executed entries do
- AC6: Unimplemented and unbound entries claim no execution: no interval, no logs, no error detail
- AC7: A scenario skipped at runtime is reported as skipped, distinct from unimplemented and unbound
- AC8: A feature with no test file reads `unimplemented` in every run, whichever test files the run loaded
- AC9: Every feature entry says whether a test file exists for it, so an unbound feature names the file the run did not reach

### Specifications

| Requirement | Test |
|---|---|
| [`acceptance-report/every-scenario-accounted-for.feature`](../requirements/acceptance-report/every-scenario-accounted-for.feature) | [`acceptance-report/every-scenario-accounted-for.spec.ts`](../tests/acceptance/specs/acceptance-report/every-scenario-accounted-for.spec.ts) |

## Story: One Answer for the Specification

As a tester, I want one answer for the specification as a whole, and for each part of it, so that CI and other downstream actions can act on a run without deriving it themselves

### Acceptance Criteria

- AC1: The run, every feature, every rule and every parameterised scenario carries one status, derived from the statuses beneath it by the same rule at every level
- AC2: A skipped, unbound or unimplemented scenario never stops a pass beside claims that were demonstrated
- AC3: A status that is not `passed` names the most severe status beneath it: a failure, then a claim with no answer, then an unstable claim, then a blocked one
- AC4: Where nothing beneath was demonstrated, the status says so: `skipped`, `unbound` or `unimplemented`, never `passed`
- AC5: Where nothing beneath was demonstrated, the status names the nearest a claim came to it: a declined claim, then one the run did not reach, then one with no test

### Specifications

| Requirement | Test |
|---|---|
| [`acceptance-report/one-answer-for-the-specification.feature`](../requirements/acceptance-report/one-answer-for-the-specification.feature) | [`acceptance-report/one-answer-for-the-specification.spec.ts`](../tests/acceptance/specs/acceptance-report/one-answer-for-the-specification.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Read, never written | The run writes only the execution record; the report is derived from it by a call the consumer makes (Requirements View AC6) | The report needs a run-over fact no writer holds, and the consumer supplies it by calling after the runner exits. Every status is then a reading, checkable against any record. Rejected: an assembled report written beside the record. It is a second source of truth, and it diverges from the record exactly where it matters: abandoned tests, tests the framework never ran, and retries |
| The exit code is the verdict | The runner's exit code decides the run; the report gives an account of it and never re-judges it | The team configures its run as it requires, and Exempla changes it only by refusing what it cannot honour, so a run with Exempla is never worse than the runner alone. The report adds the specification's view: which claim broke, what the run covered, whether retries agreed. Rejected: a gate in each runner's after-run mechanism, a second verdict, which on Mocha passes failing runs when wired for the wrong execution mode. Cost: a flaky claim, or a run that demonstrated nothing, passes unless the consumer's own rule fails it |
| Path in, report out | The operation takes the record's path; parsed events are not a public input | The consumer's case is one line from the path the configuration named, and the event types stay exported for anyone building a reader. Rejected: an operation over parsed events, a second way to do one thing. Cost: a consumer holding events in memory writes them to a file first |
| Refuse, never repair | A record with no structural basis, or damaged anywhere but its last line, throws (Every Scenario Accounted For AC4) | A report from no run, or from a mangled one, looks like a valid run with fewer results. Appends are atomic, so the only tear a valid run leaves is its last line. Rejected: an empty report for an absent or empty file. Rejected: skipping every line that does not parse, which reads a corrupted file as a clean run |
| A newer format version is refused | A `run` event whose version is above the package's throws; an older one is read | Kinds are additive and never bump the version, so a higher version means a promised shape changed and this reader's rules may be wrong for it. Rejected: a best-effort report, a conclusion nobody can check |
| `inconclusive` for any unanswered claim | A test that never ended, a record that stops, a test that never ran and a failed binding all read `inconclusive` (One Answer per Scenario AC4) | None answers the claim, and each cause is already on the report: a stopped record's open end, the feature's `failure`. Rejected: a status per cause, four words for one state of the claim. Cost: a timeout and a crash share a status, told apart by `end` |
| An abandoned execution is `inconclusive` | An execution the framework abandoned reads `inconclusive` on either side of `given.met()` (One Answer per Scenario AC4) | The framework stopped the test function before it concluded, so how the scenario would have concluded is unknown. A throw is the test's own answer. An abandonment is none. A timeout is the harness's budget, and a scenario that claims a time limit asserts it in a Then. Rejected: `blocked` before the marker and `failed` after it, which reads the budget as the claim's answer. Cost: the runner fails a timed-out test the report reads `inconclusive` |
| Executions, not attempts | A scenario's executions are a set; nothing models which one retried which | No runner states lineage. An attempt number is a position in one retry chain, so under capabilities or repeats two chains cannot be joined, and the last attempt is an arbitrary execution. Rejected: the runner's last attempt as the scenario's result. Cost: whether a retry went from failed to passed or the reverse is not expressible |
| Status from the test function | An execution's status reads only what the record observed of its test function, failed soft assertions included ([soft assertions](./test-api.md#story-every-check-counts)) | The record observes the test function, so every status is checkable against the record, the same on every runner. Rejected: the framework's verdict for the test, which imports each framework's notions, such as an expected failure. Cost: a failure outside the test function, such as a check in a hook, can turn the runner red while the report reads `passed` |
| Status by agreement | Executions that disagree read `unstable`; a declared skip is left out of the agreement (One Answer per Scenario AC3) | A claim answered differently across executions was not demonstrated. A skip states the claim does not apply there, as on one of several browsers. Rejected: the runner's own resolution, which imports each runner's flake policy. Rejected: the most severe status, as above the scenario, which reads a timeout beside a pass as `inconclusive` and hides the flake |
| `unimplemented` beside `unbound` | A scenario with no test reads `unimplemented`, and one whose test file the run bound nothing from reads `unbound` (Every Scenario Accounted For AC2) | The snapshot marks every test file, so a missing test is a fact in any run, and a stakeholder tells missing work from a narrow run. Rejected: one status for both, which reads the commonest gap, a feature with no test file, as a feature the run passed over. Rejected: `pending` for no test, which reads as "queued to run" |
| Bound describes the run, never the code | A scenario is implemented when its test file has a test for it, and bound when a run binds that test | A test exists whether or not a run loads it, so a run narrowed to other test files leaves an implemented scenario unbound. Rejected: `bound` for both, which makes an implemented scenario the run did not load inexpressible |
| The record carries the whole specification | Unbound scenarios are on the record and in the report | The report is the input to derived reports. Rejected: a report of only what ran, which leaves a coverage view to re-read the feature files at the run's commit, parse them, and join them again |
| The report takes no scope | A feature with a test file and no `binding` event reads `unbound`; the operation takes no scope option | The snapshot says which features have a test file, so a narrowed run's report reads true without knowing what the runner was pointed at: what it did not reach reads `unbound`. Rejected: a scope option omitting what the run did not reach, which no consumer has asked for. Rejected: reading the runner's file filter through the adapter, which no runner exposes uniformly |
| Null end when the record stops | An entry the record stops in has `end: null`, at every level (Requirements View AC4) | An end meaning "last seen" passes for completion, and duration arithmetic silently understates. It is also the one mark that tells a record that stopped from a test the framework abandoned, so one rule serves every level. Rejected: a per-worker spans array as the signal, where a finished interval beside an open span reads as a contradiction |
| An execution ends at its `test-ended` event | A `test-function-ended` event written after the `test-ended` event never extends the execution | The `test-ended` event is the framework's last word on the test. Rejected: the envelope of every event in the execution, which an abandoned test function's late end stretches past the moment the framework finished with the test |
| Scope intervals from what they contain | A feature's or rule's interval spans the executions and spans beneath it (Requirements View AC7) | Exempla observes nothing else in a feature or rule, so its contents are the only facts that say it began and ended (Requirements View AC4). Rejected: a stamp where each feature and rule begins and ends, which needs a hook of Exempla's own around every one. Cost: a process that dies in a hook's work outside a span leaves its feature or rule with no start, as if nothing beneath it began |
| One shape for one or many executions | A scenario entry carries its status and an `executions` array, and repeats nothing of a sole execution | Lifting a sole execution to the entry needs a rule for which level wins when there are several, and gives every fact two homes. A consumer handles one shape whether the framework ran a test once or five times. Rejected: flattening a single execution into its entry |
| Parameterised scenarios as groups | Each example carries its own status and executions; the group carries only the status its examples roll up to | An example is what binding validation matches and a test covers, so the report derives a status for each. Nothing executes at group level, so the group has no executions to agree. Rejected: a group status by agreement over its examples, which reads distinct examples as repeats of one claim |
| Example entries inside their sections | A parameterised scenario entry holds its Examples sections, and each section holds the example entries of its rows | The report is the snapshot filled in, so it keeps the file's shape. Rejected: example entries flat beside the sections, which leaves every reader to join each row to its entry by name |
| Examples sections carry no status | A section holds content and example entries; its scenario rolls up over every example in every section | A section is presentational: its rows are examples of one claim, split however the author laid them out. Rejected: a status per section, a roll-up over a grouping no claim is made about |
| Provenance version, not a report version | The report carries the record format version it read; the package versions the report's shape | The report is a function's return value, so semver already governs its shape. Rejected: a report format version, a second number for the same API |
| Roll-up takes the most severe status | A node reads the most severe status among its children; only executions combine by agreement (One Answer for the Specification AC1) | Executions are repeats of one claim; a node's children are distinct claims, all of which must hold. Agreement over them reads a failed scenario beside a passed one as `unstable`. Rejected: agreement at every level. Rejected: a status on the run alone, which leaves a consumer routing by feature to derive the rest |
| One vocabulary at every level | Every entry's status is one of eight words about the claim; an execution takes five of them | Each word says what the run shows about a claim, so it reads true of an execution, a scenario or a run. Rejected: a second vocabulary for what happened to a test, whose words read false of a scenario or a run that no single thing happened to. Cost: what happened is read from an execution's `end` and `error`, not its status |
| A test stopped before its function ran is `inconclusive` | A scenario whose test a hook or fixture stopped, by a throw or the framework's skip, has no execution and reads `inconclusive` | Exempla rules on what happens around its marker: a failure before `given.met()` blocks the scenario, and one after it fails it. A test whose function never ran has neither, so its claim went unanswered. Hooks hold only the infrastructure scenarios run on ([where setup belongs](../../docs/reference/test-api.md#where-setup-belongs)), and their work reaches the record through a span. Rejected: `blocked`, which claims the scenario's Given was attempted. Rejected: reading what the framework holds against the stopped test from Exempla's test-ended hook, which is feasible on Vitest and Playwright but reaches the error on Mocha only through private state. Cost: a framework's skip in a hook prints skipped on the runner while the report reads `inconclusive` |
| A failure outranks all else | `failed` heads the list (One Answer for the Specification AC3) | A claim shown broken is the strongest fact a run carries, and no missing fact can undo it. Rejected: `inconclusive` first, on the ground that a claim with no answer may hide a failure; an answer it hides can add a failure, never remove one |
| Lenient on intent, not on emptiness | `skipped`, `unbound` and `unimplemented` show only where nothing else is beneath (One Answer for the Specification AC2, AC4) | A skip is declared intent, a specification is written ahead of its tests, and narrowing a run by file or shard is the runner's own workflow. So none stops a pass beside demonstrated claims. Rejected: `unbound` stopping a pass, which turns the report of every shard and every single-file run red. Cost: a specification with no tests yet never reads `passed` |
| Nearest to a demonstration first | `skipped`, then `unbound`, then `unimplemented` (One Answer for the Specification AC5) | Each says how near a claim came: a test ran and declined it, a test file exists that the run did not reach, no test exists. A node mixing the last two reads `unbound`, so a partial run never reads as missing work. Rejected: `unimplemented` above `unbound`, which hides that the run passed over files with tests in them |
| Logs in one place | A log written in an open span lands on the span alone (Every Diagnostic in Its Entry AC1) | A log reads in the context of the work that wrote it. Cost: an execution's logs do not hold everything written during it; a reader wanting all of them merges its spans' logs |
| An open span leaves its scope open | A feature or rule with a span anywhere in it that has no `span-ended` event has no end; an execution keeps the end its `test-ended` event gives it (Requirements View AC4) | A null end says the feature's or rule's work never finished, and nothing else shows that a span inside it was abandoned. An execution has its own sign: its `test-ended` event and `abandoned` flag. Rejected: the feature's or rule's latest event as its end, which reads abandoned setup as finished |
| Specified over real records | Acceptance tests read records the pipeline writes; an edited record serves only shapes no recipe reaches, each edit changing one thing | A constructed record proves only that the reader agrees with its constructor. Each status has a recipe ([Core](../README.md#the-acceptance-suite)), so the edited cases are few and known. Rejected: records written by the test author, which specify the reader against the author's model of the writer |
| Order from the record | Every list in the report follows the record's line order (Read in the Order Written AC1) | Each process appends its events as they happen, so line order is write order within a process and arrival order across processes, with no clock. Rejected: ordering by timestamp, which millisecond ties, clock steps and a test's fake clock all scramble. Rejected: a per-process sequence number, which repeats line order within a process and orders nothing across processes. Cost: a record whose lines a tool reorders reads in its new order |
| Process and thread on every span entry | Each span entry carries the process and thread that ran it, as each execution entry does (Every Diagnostic in Its Entry AC6) | A feature's hooks run once per worker under a runner that spreads a file's tests across workers, so its span entries come from several processes. Rejected: process and thread on feature and rule spans alone, which gives span entries two shapes. Cost: a span inside an execution repeats its execution's values |
| The report converts to a trace without loss | Every entry with an interval has an identity, a start, an end and a determinable parent; every log names its container | Observability tools already aggregate traces across an estate, so a report that maps onto one costs Exempla nothing to make useful there. The constraint is structural: the report keeps the specification's vocabulary and no OpenTelemetry types |

## Out of Scope

- **Export to OpenTelemetry**: [trace export](../../backlog/issues/trace-export.md).
- **Report aggregation tooling.** Dashboards and collectors are consumers of the contract, not part of Exempla. The viewer Exempla ships, the [HTML report](../../tools/html-report/design.md), reads the public contract alone.
- **Aggregates and counts.** No entry carries a count, a pass rate or a duration; readers compute them from the arrays.
- **Acting on a status.** A status is a reading. Gating CI on it, or dispatching anything on it, is the consumer's; Exempla ships no gate (*The exit code is the verdict*).
- **Configurable roll-up rules.** Other rules, such as failing on any `skipped` scenario, are the consumer's to write over the statuses.
- **Execution mixes no claimed run produces.** In the runs Exempla claims, a scenario executes more than once only when the framework retries a failure. So the agreement rule is specified over the mixes a retry leaves. Two passes, or a skip beside a pass, come from a run across several browsers, which no scenario claims yet ([agreement beyond retries](../../backlog/issues/agreement-beyond-retries.md)).
- **Merging shard reports.** A sharded run's reports are not combined into one whole report until a need is shown.
- **Why a test file was not reached.** A file the run did not select, one that threw on import and one that never calls `feature()` all read `unbound`. The runner's output separates an import failure.
- **Scenarios a narrowed run passes over in a test file it loaded.** A title filter, `.only` or `--bail` leaves them bound and unanswered, so they read `inconclusive` ([narrowed runs read inconclusive](../../backlog/issues/narrowed-runs-read-inconclusive.md)).
- **Reading a run in flight.** `acceptanceReport` reads whatever has been recorded; the run-over fact is the invoker's, from the runner's exit.

## Source

[`core/src/report.ts`](../src/report.ts) holds the report's shapes and `acceptanceReport`.
