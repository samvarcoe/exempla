# Core

Core registers the specification on the test framework and records what the framework does with it. It reaches the framework only through the driver, the one sub-module of the [adapters module](../adapters/README.md) that ships.

Two paths lead into core:

- **`feature()`** binds a test file to the feature file at its mirrored path. It reads the feature file its path names, to name the feature's suite. In the feature's suite, where the driver hands over the test file, it checks the test file is in the test set, makes the file's only `feature()` call, and names its mirrored path. It collects the bindings from the user's callback, matches them to the feature file and applies tag filtering. Then it registers the tests through the driver.
- **The entry points**, one per runner, each set the process's driver and open the run. Opening the run finds and evaluates the configuration file, and validates its options. It reads the requirements set, checks the test set matches a file and that each test file has a feature file at its mirrored path, opens the execution record, and stamps the options into the environment for every process of the run.

Core writes each fact it observes to the execution record as an event, from the code that observed it. It derives no status. The one reader that ships is the acceptance report (`report.ts`), which reads a record back in the consumer's process and derives every status from the events.

## Vocabulary

Data flows through four layers of types. Each is produced by one stage of the pipeline:

| Layer | Types | Produced by |
|---|---|---|
| Definition | `FeatureDefinition`, `RuleDefinition`, `ScenarioDefinition` | `getFeatureDefinition(filePath, tagExpression?)`, as a feature file is parsed |
| Binding | `ScenarioBinding` and `ParameterisedScenarioBinding` (together `Binding`), and the `ExampleBinding`s a parameterised binding holds | The test API's `scenario()` and `scenario.each()` |
| Snapshot | `SnapshotFeature`, `SnapshotRule`, `SnapshotScenario`, `Background`, `ExamplesSection`, `Step` | `readRequirementsSet`, as the run opens. It projects the Definition layer onto the record's format |
| Event | `EventPayload` (one variant per kind), `RecordEvent` (a payload with its envelope), `ScenarioCoordinates`, `ThrownDetail` | The emitters, as each fact is observed. `events.ts` pins the shapes, and the serialiser pins `ThrownDetail` |

The Snapshot and Event layers type the record's [snapshot](../docs/reference/execution-record.md#the-snapshot) and [events](../docs/reference/execution-record.md#the-events).

| Term | Meaning |
|---|---|
| Registration | Core's load-time stage. It collects a test file's bindings, matches them to the feature file, and registers the tests on the framework through the driver |
| `MatchedBinding` | A binding paired with the scenario definition it implements. Matching produces it, and registration consumes it |
| Parameterised scenario | A scenario with examples. Each layer has a variant for it beside the plain scenario's, and an `examples` list marks a binding parameterised. Both variants share one collection, which keeps registration order and lets name validation compare across the two |
| `registrationScope` | `{ feature, rule }`. Its `rule` is set while a rule callback runs, so `rule()` can refuse a nested rule before matching any name |
| The wrapper | The function core registers as each test. It opens the execution state and the logging scope, writes `test-started`, and runs the test function through `runScenarioTest` |
| Execution state | `ExecutionState`, opened as a test starts. It holds the execution's logging scope, and whether its `test-function-ended` and `test-ended` events have been written. It never holds a status |
| Test-ended hook | The after-each hook core registers with the driver's `onTestEnded()`. It writes the execution's `test-ended` event |
| Emitter | Any code that writes an event. Each sits where its fact is observed |

## Control flow

```
entry point (entry-points/)              feature(path, callback)
    │                                         │
    ├─ setDriver (every process)          run ──────── getConfiguration (reads the environment; throws in a process no run reached)
    │                                     driver ───── getDriver (the process's driver, with its native types)
    └─ openRun (launching process only)   parse ────── getFeatureDefinition of the file the path names, if any → the suite's name
         ├─ findConfigurationFile             │        in the feature's suite callback, handed the test file:
         ├─ evaluate by Node's loader     test set ─── isDeclared(test file, tests) (throws outside the set, leaving no event)
         │    (default export)            once ─────── a second feature() call in the file throws
         ├─ validateOptions (shapes too)  mirror ───── pathBelowRoot(test file) must equal the path (throws otherwise)
         ├─ readRequirementsSet           collect ──── the feature callback records Bindings
         │    → snapshot                  match ────── matchBindings pairs Bindings with ScenarioDefinitions (throws on a mismatch)
         ├─ filesDeclared(tests)          filter ───── each definition's execute mark (the tag expression, applied by the parser)
         │    → orphan check              register ─── walks the definitions in feature-file order: driver.suite, test, placeholder;
         ├─ openExecutionRecord               │        skippedSuite for a feature or rule with nothing to run; the test-ended hook
         │    └─ truncate, emit run       binding ──── emitAt binding (bound, unimplemented, failure) under the mirrored feature
         └─ stampRun (environment)            │
                                          execute ──── the wrapper: execution state, logging scope, emit test-started
                                                       runScenarioTest (the phases; emits given-* and test-function-ended)
                                                       the test-ended hook (emits test-ended from the execution state)
                                                       spanIn around work handed to a span (emits span-started, span-ended)
                                                            │
                                                       emit (stream.ts) → loggerControl.append: one line, stamped
```

## Files

`index.ts` and `types.ts` are the public surface. Every other file serves one stage: opening the run, load time, run time or read time.

| File | Holds |
|---|---|
| `index.ts` | The public exports: `feature`, `logger`, `acceptanceReport`, the event and report types, `RECORD_FORMAT_VERSION`, and every public type |
| `types.ts` | The public contract: the test API's signatures (`ScenarioFunction`, `ParameterisedScenarioFunction`, `RuleFunction`), options, contexts, helpers, and the Binding types |
| `events.ts` | The record's contract: each event kind's payload, the envelope, the snapshot shapes and the format version |
| `config.ts` | Opening the run (`openRun`). It finds the configuration file (`EXEMPLA_CONFIG`, then the conventional names), evaluates it with Node's loader and validates its options. Then it reads the requirements set, checks the test set matches a file and holds no orphan, opens the record and stamps the run |
| `declarations.ts` | The two declarations' shape (`shapeOf`), the files a declaration matches (`filesDeclared`), a file's membership (`isDeclared`), and the mirror between the trees (`pathBelowRoot`, `fileAt`). Both sets use these, so the walk and the membership check share one engine |
| `entry-points/` | One entry point per runner subpath, described [below](#entry-points) |
| `requirements-set.ts` | Opening the run: reading the requirements set (`readRequirementsSet`), which returns the tag-filtered snapshot in file-path order |
| `run.ts` | The run's carrier: the `EXEMPLA_*` environment variables. The launching process stamps them once, and every binding in every process reads them. They hold a run only while the launching process is alive |
| `registration.ts` | Load time. It collects bindings through the test API, matches them to definitions (`matchBindings`), filters by the `execute` mark and registers through the driver. It also holds the emitters outside the test function: the `binding` event, the wrapper and the test-ended hook |
| `execution.ts` | Run time: the Given and behaviour phases (`runScenarioTest`), which emit the given events and `test-function-ended`. Also the span a callback hands out (`spanIn`), bound to a logging scope when created, and the execution state |
| `stream.ts` | The execution record's file lifecycle (`openExecutionRecord`), and the one surface every writer emits through (`emit`, `emitAt`) |
| `report.ts` | Read time, in the consumer's process: the acceptance report's shapes and `acceptanceReport(path)`. It rejects a record it cannot read, drops unknown kinds, lifts the snapshot, and derives every status from the events whatever their order. Its lists keep the record's line order. It imports nothing that touches the logger or the run's environment, so loading it in a process the run never reached has no side effect. A CI script and the suite's own process are two such |

Core imports three utilities by relative path, each from its entry point, `utils/<sub-module>/src/index.ts`. [Utilities](../utils/README.md) documents them:

- the Gherkin parser, which owns the Definition layer
- the logger, which owns the envelope and the transport
- the serialiser, which copies every thrown value, and the configuration's metadata, onto the record

### Entry points

The runner's configuration loads the entry point for its subpath: `exempla/mocha`, `exempla/vitest`, `exempla/playwright` or `exempla/wdio`. As it loads, the entry point sets its driver, and registers its framework's native argument and option types in `NativeTypes`. It opens the run in one process only:

| Entry point | Shape | Where it opens the run |
|---|---|---|
| `mocha.ts` | A Mocha root hook plugin | In its async hooks function. Mocha awaits that in every worker too, so it calls `openRun` only when no run has reached the process |
| `vitest.ts` | A plugin factory | In its `configureVitest` hook, in the main process alone. It refuses a configuration without `sequence.hooks: 'list'`, then calls `openRun`. The plugin names the module itself as a setup file, so every worker sets its driver |
| `playwright.ts` | A module the configuration imports | As it loads, when no run has reached the process. Playwright loads its configuration in every process, the main process first |
| `wdio.ts` | A factory for a launcher service | In its `onPrepare`, in the launcher alone. It refuses a configuration whose `framework` is not `'mocha'`, then calls `openRun`. Every worker loads the configuration again, which sets the Mocha driver |

## The emitters

An emitter appends the fact it observes. It computes nothing, and holds no state across executions. Adding or changing one:

- **Every event goes through `emit` in `stream.ts`.** It does nothing when no `executionRecordFile` is configured. That is the one guard: no emitter checks for a record. The logger's error for a missing destination stays what it is, a wiring defect.
- **A fact that could need ordering carries a stamp.** The phase on a throw and the `abandoned` flag on `test-ended` are two. A proposed kind whose reading needs the order of events is a design smell.
- **Workers attach the destination as `stream.ts` loads.** Any process a run has already reached attaches then. The launching process attaches as it opens the execution record. Each copy of the module opens its own descriptor for append, which is harmless.
- **An execution state opens as its test starts.** A framework executing the test again opens a fresh one, so each attempt has its own `executionId`. Core keeps the latest execution state per test handle, where the test-ended hook finds it.
- **Core opens a [logging scope](../utils/README.md#logger) for each feature, execution and span it writes for:**
  - The wrapper opens the execution's: its coordinates and `executionId`. The test-ended hook reopens it for its one event.
  - The `binding` event is written in the feature's scope, which has no `executionId` (`emitAt`).
  - A span opens one around its work: the scope the span was bound to when handed out, not the one around the call, plus its own `spanId`. No other logging scope has a `spanId`.
- **A test-ended hook is registered first in the feature's suite and in each rule's.** Those are the suites that hold after hooks. A parameterised scenario's suite holds none, since a consumer has no callback to register one in, so it needs no test-ended hook.
- **Only the first test-ended hook to run for an execution writes `test-ended`.** A framework runs an inner suite's after-each hooks before an outer suite's. So the hook in the innermost suite with after hooks runs before every other after hook for the test. It reads the `abandoned` flag before any after hook can give an unfinished test function time to end. The outer suites' hooks run for the same test too, and write nothing ([why](./design/execution-record.md#design-decisions)).
- **A test the framework never runs has no `test-ended` event.** The hook finds its execution through the driver's `testForHookContext`, which returns the handle the driver gave the test. It writes only for a test with an execution state. A test a failing before hook kept from running never started, so it leaves no event, whatever the framework does at its after boundary. A reader learns the framework never ran the test from the missing `test-started`.
- **The test file comes from the feature's suite.** The driver hands a suite callback the absolute path of its file, and the feature's suite is the one place core reads it. Every validation failure the walk meets is reported with that file appended. On Mocha the suite callback runs inside the `feature()` call, so the failure is thrown as the file loads.
- **The `binding` event waits for the feature's last suite callback to return.** A framework may run a nested suite's callback only once its parent's has returned, as Vitest does. So `runBody` counts the open callbacks, and the last to return writes the event. A throw in any callback fails the binding once. Writing the event as the feature's own callback returns would come before the rules and parameterised scenarios registered.
- **A successful `binding` event is then deferred to a microtask, and dropped if the file failed meanwhile.** On Mocha, Playwright and WebdriverIO the suite callback runs inside its `feature()` call, so a second call in the file arrives after the first has registered. The microtask runs once the file's evaluation ends, so the file's one event carries the second call's failure. A top-level await between two calls flushes it early, leaving a success event before the failure.
- **Every failure is written under the mirrored feature.** The event is addressed by the feature name of the file the test file mirrors, whatever path it bound. So no file writes an event under another file's feature.
- **The wrapper recognises the framework's skip through the driver, never by the thrown value.** It asks `driver.heldSkip` about each throw that leaves the test function, or a span inside it. The first to see a skip settles it by phase: a `given-unmet` before the marker, the refusal after it. The framework rules on its own state, not on what core throws, so a skip that does not stand is cancelled through `driver.cancelSkip`.
- **A span records the settled value but rethrows its work's throw untouched.** The test function's own catch settles the throw again, and finds the span's settlement.
- **The wrapper stamps its own marker errors `phase: 'behaviour'`.** They are the marker never called, called twice, or `given.unmet()` or the framework's skip after `given.met()`. Each concerns the test function as a whole, and the framework fails the test on each.

**Gotcha: one event is one synchronous write to a descriptor opened for append.** That keeps lines whole between processes: on a local file system, appends made by single write calls never interleave. A network file system gives no such guarantee. The reader refuses a malformed line anywhere but the last, so a line torn mid-record refuses the whole record rather than misreading it.

## Constraints

- **Bindings are collected in closures.** `scenario` is scoped to the `feature` callback, so files sharing a process never share bindings.
- **Core reaches the test framework only through the driver contract** (`adapters/driver/src/index.ts`). No framework type crosses it. Core keys its state by the opaque handles the driver returns, and passes native arguments and options through uninspected. The [driver design](../adapters/driver/design.md) holds why the contract takes this shape. Within it:
  - The driver reads which native arguments a test function asks for, by its framework's rule (`argumentNames`). Core registers each test asking for those.
  - The skip takes the native arguments the test function was handed.
  - After a throw, the driver reads whether the framework holds the test skipped (`heldSkip`), and cancels a skip core refuses (`cancelSkip`).
  - Core calls the test function through `callWithHelpers`, which places Exempla's helpers in the framework's shape. So core never handles a receiver.
- **Binding errors are thrown at registration**, during suite setup, before any test runs. They include an unknown scenario, a duplicate name, an unknown rule, a second `feature()` call and a path other than the mirrored path. Each goes on the `binding` event, with empty sets. A test file outside the test set leaves none.
- **Configuration is mandatory, and travels through the environment.** `feature()` reads the run from the environment first, and throws when no run reached the process. The environment is the one carrier every runner passes to every process it launches. So a worker that evaluated no configuration file still finds the run.
- **The specification is validated as the run opens.** `openRun()` globs both declarations and parses every feature file, in the launching process only. So before any worker exists, every feature file is checked, bound or not, feature names are unique across the set, and every test file has a feature file at its mirrored path. A worker relies on that last fact: it reads a mirrored feature file without checking it exists.
- **Membership is a pattern match.** `isDeclared` matches a test file against the test declaration, and the file a `feature()` path names against the requirements declaration. The walk and the membership check both re-check the suffix, so they agree on a case-insensitive file system. The path-matching traps are commented at the site.
- **The test file's checks run in the feature's suite callback, in a fixed order:** test set membership, a second call, then the mirror. The driver hands over the test file only there. Membership comes first, so a test file outside the set is refused as such, whatever it binds, and leaves no `binding` event.
- **A second `feature()` call is caught two ways.** Core keeps the files that have called `feature()` in the process, which catches a call whose suite callback runs inside it. Vitest defers suite callbacks until the whole file has loaded, so core also numbers each call: a call numbered after the one whose callback is running belongs to the same file.
- **A feature or rule with nothing to run registers as a skipped suite.** Its callback still runs, so its bindings are validated and its hooks contained, but no framework enters it. A suite holding no test is never registered unskipped, because frameworks differ on one: Vitest enters it, runs its hooks and fails the run.
- **The feature and rule callbacks run inside the framework's suites** ([driver](../adapters/driver/design.md#design-decisions)). So a hook a consumer declares in a callback attaches to that feature's or rule's suite.
- **A rule's scenarios register after the code that follows its `rule()` call.** `rule()` validates its name where it is called, but only collects its callback. The callback runs during the walk over the definitions.
- **`runScenarioTest` enforces the Given and behaviour phases:**
  - A throw before the marker blocks the test. The wrapper logs the block at error level and rethrows the value unchanged, so the runner fails the test as it fails any.
  - A throw after the marker propagates as a normal failure.
  - Only a declared unmet precondition skips. `given.unmet()` skips through the driver, and the framework's own skip by rethrowing its signal.
  - At `given.met()`, `given.unmet()` and the test function's return, the wrapper throws every failure `driver.heldFailures` reads. So a failed soft assertion takes the phase a throw at that point would. A throw from the test function is joined by the failures held before it.
  - Where the marker falls is not policed, so the phase state is one field.
  - The state is per invocation, so the examples of a parameterised scenario are independent.
- **The wrapper records, never concludes.** A framework's states cannot tell a blocked test from a failed one. So the wrapper puts each fact on the record before the throw or the skip reaches the framework: the phase a throw fell in, the serialised thrown value, the declared reason. Its execution state holds the scope and two flags, never a status, so nothing written can contradict what a reader derives.
- **Gherkin content is passed through, not mapped.** `requirements-set.ts` copies the definition's Backgrounds, steps and Examples sections straight into the snapshot. `events.ts` restates only `Background`. `Step` and the Examples types are the parser's, re-exported. So a field added to any of the parser's types reaches the record unannounced, restated or not. The `deep.equal` assertions in `execution-record/requirements-snapshot.spec.ts` are what catch it.
- **Error messages speak the user's domain**: tests, requirements, scenarios. Types and signatures speak the pipeline's: definitions, bindings, events. A refusal names what Exempla requires, where, and the guarantee it protects. For example: "Exempla requires sequence.hooks: 'list' in your runner's configuration, so after-hooks run in registration order".

## The acceptance suite

The acceptance tests live in `core/tests/acceptance/`. Each main spec mirrors a feature file.

```
core/
├── requirements/                   The feature files: one per story, in a directory per feature with several
├── .mocharc.json                   The suite's own configuration, for its everyday and mutation runs alike
├── stryker.config.json             The mutation run's configuration
├── mutation-tests.txt              The mutation gate's test list
└── tests/acceptance/               The suite, and the projects it launches
    ├── specs/                      The main specs: one per feature file, at its path under requirements/
    ├── support/                    The readers the specs assert through
    │   ├── common.ts                   The launch, and the runner's evidence
    │   ├── report.ts                   The acceptance report's entries, addressed by name
    │   └── stream.ts                   The execution record's events, addressed by coordinates
    └── fixtures/                   ══ the process boundary ══
        ├── support/                What every project loads, reached by relative path
        │   ├── config.ts                      The Exempla configuration of a project with none of its own
        │   ├── exempla-mocha.ts               Loads the Mocha entry point through the `#` alias
        │   ├── outlasting-hook.ts             `outlastingHook`: a latch only an after hook releases, for work that outlasts a timeout
        │   ├── process-death.ts               `dieNow`: kills the process the fixture runs in
        │   ├── runner-segment-config.ts       The Exempla configuration of a runner-dependent project: the running runner's segment is the test root
        │   ├── setup.ts                       Per-process setup: the console level and the fake clock
        │   └── test-context.ts                `testContext`, `nativeArguments` and `attemptOf`: the per-test context, the native arguments and the attempt, from where Exempla hands them
        └── <feature>/              A feature's fixtures: its project, or a parent of its projects
            ├── .mocharc.json                  The Mocha configuration, in the form a consumer writes
            ├── vitest.config.ts               The Vitest configuration, likewise
            ├── exempla.config.ts              One line re-exporting the shared configuration
            ├── requirements/**/*.feature      Fixture features: minimal stub feature files, each mirroring its fixture spec
            ├── tests/**/*.spec.ts             Fixture specs: use Exempla's API, each binding the feature at its mirrored path
            └── configurations/*.ts            Configuration files for the values that cannot travel as strings
                                               A feature with several projects holds default/ beside a project per situation, such as runner-dependent/
```

Each main spec launches its fixture specs through [`runTests`](../adapters/README.md#runtests), naming the project by its path from the repository root. It registers through the [runner-variant interface](../adapters/README.md#runner-variants), so every scenario holds on every runner variant. A spec names its fixture files and the run's variation, and no runner or mode. The exception is a scenario about the framework's own surface ([below](#fixtures)).

The fixture specs bind fixture feature files through `feature()`, as a consumer does. Those feature files are minimal test inputs, not a mirror of `core/requirements/`. The project is the run's working directory, so every path a fixture carries, a spec names, or an error reports is relative to it.

### Feature files

**Convention: the execution record and the acceptance report own their shapes.** A feature that adds event kinds, fields or entries to them is specified in their feature files. A feature that produces facts only in shapes they already have specifies those facts itself. So a span's events and report entries are specified under the record and the report, and a failed soft assertion, which reads as a throw, stays with Every Check Counts. Integrators read each shape as a contract, so its scenarios must sit in one place rather than beside every feature that writes it.

### Readers

The execution record is the primary surface. A spec configures where the record goes, and reads it back through [`support/stream.ts`](./tests/acceptance/support/stream.ts). The reader addresses events by their coordinates, and an execution by its `test-started` event.

The runner's evidence is read with `verdictFor` and `verdictsWith` from `support/common.ts`.

### Specs

**Convention: every spec file is one root `describe()` titled exactly the Feature name**, as the [binding check](../tests/README.md#the-binding-check) requires.

**Convention: a spec that asserts on suite nesting mirrors the feature structure by hand**: a suite per Rule, a nested suite per parameterised scenario, and one test per Examples row, named by the row's first cell. The runner's output is checked against that mirror.

**Convention: a spec asserting a test was blocked or skipped also asserts Exempla's log event in the scenario's execution.** The runner's state alone cannot say which path the test took. A blocked test fails as any test does, and a declared skip looks like the framework's skip in a hook. The error event pins a blocked Given, and the warn event a declared unmet precondition.

**Convention: the main specs import `core/src` and `utils` for types only, except the acceptance report.** This is the [import rule](../tests/README.md#mutation-testing) for code mutation tested through the bridge. `acceptanceReport` runs in the consumer's process, never in the runner, so it is mutation tested in the suite's own process. The specs under `specs/acceptance-report/`, `specs/spans.spec.ts` and `specs/test-api/every-check-counts.spec.ts` import it at value level. That is safe only while `report.ts` imports nothing that touches the logger or the run's environment, since a module it pulled in would load in the suite's process too.

**Convention: Chai assertions are method-style.** Property-style assertions trip `@eslint/no-unused-expressions`.

### Projects

**Convention: fixture projects follow the [adapters suite's conventions](../adapters/README.md#the-suite).** A feature with one project is its fixture root. A feature with several holds `default/` beside a project per situation. Near-identical fixtures are deliberate. Each project's configuration reaches `fixtures/support/` by a relative path, resolved from the project.

**Convention: a project declares its own specification, so a feature name is local to it.** `fixtures/support/config.ts` declares `requirements/**/*.feature` and `tests/**/*.spec.ts`, and both globs resolve from the working directory. So those strings name different files in every project:

- Two projects may declare the same `Feature:` name.
- A defective requirements set reaches no other project.
- A launch parses one feature's files, not every fixture in the tree.

**Convention: each fixture spec binds one feature file, at its mirrored path.** `tests/x.spec.ts` binds `requirements/x.feature`, which holds only what that fixture needs. So each fixture owns its inputs outright, and no edit for one scenario shifts another's. The requirements set refuses a duplicate name, so each feature takes a name of its own, conventionally its project and file: `Binding Validation Missing Scenarios`. The exception is a fixture whose claim is a test file with no feature file at its mirrored path. It fails every run of the project that holds it, so each such situation is a project of its own under `mirror/`.

**Convention: a defective requirements set is a project of its own.** The run fails as the set is read, so no other project can reach the defect. The failure comes before any test file loads. So the project's test file, `tests/unreached.spec.ts`, exists only for `runTests` to name.

**Convention: a fixture a spec reuses runs in the project that owns it.** A claim about a shape of facts reuses whichever fixture produces that shape. So a report spec runs an execution-record fixture, and a record spec runs a validation fixture. `runTests` names the owning project, written as the [adapters suite's naming convention](../adapters/README.md#specs) says.

**Convention: a scenario about what the working directory holds runs in a project of its own**, beside `default/`. The project carries one `.mocharc.json` beside a bound fixture, and whatever the scenario says the directory holds. Each runner's configuration loads Exempla's entry point and the setup file, which the runner resolves from the project. Nothing it loads is computed.

The requirements set a run declared shows which configuration file it ran under. The expected file declares the one feature the fixture binds. Any other file in play declares a decoy feature no test binds. So the fixture runs green only under the expected file.

### Variation

**Convention: the run's variation travels through the environment**, the only per-run variation `runTests` carries. The shared `fixtures/support/config.ts` reads the plain variations:

| Variable | Carries |
|---|---|
| `TAG_EXPRESSION` | The tag expression |
| `EXECUTION_RECORD_FILE` | Where the record goes |
| `REQUIREMENTS` | A requirements declaration other than the project's own |
| `TESTS` | A test declaration other than the project's own |
| `REPORTING_CLOCK_START` | The fake clock's start, for a fixture that ticks it |

A configuration that cannot travel as a string is a file of its own under the project's `configurations/`, named through `EXEMPLA_CONFIG`. The junk a plain-JavaScript project could write is one, a `Date` another, and an object the file goes on to mutate a third.

**Convention: a runner setting is written into each runner's configuration of the project.** The environment carries only Exempla's inputs, and Vitest fixes every timeout at registration. So a runner setting has no runtime path: `retries`, for a scenario executed more than once, or a timeout, for one the framework abandons. A fixture that must tell attempts apart reads the framework's own retry index through `attemptOf(this, arguments)`. A count kept in the file would start again on Playwright, which runs a retry in a fresh worker.

**Convention: a fixture's timeout carries 200ms of headroom, and its target outlasts it on a latch.** A timeout covers more than the function it targets:

| Runner | The timeout covers |
|---|---|
| Mocha | Every hook too, Exempla's test-ended hook included |
| Vitest | `hookTimeout` covers the test-ended hook too, and `testTimeout` covers Exempla's work inside the test |
| Playwright | One `timeout` covers the test and its hooks together, the test-ended hook included |

Every runner fails a function its timeout overtakes, even one that completes. So under load, a thin timeout can fail a scenario before its test function starts. The function meant to time out waits on a promise nothing resolves, or one only an after hook releases (`outlastingHook`, in `fixtures/support/`). It never waits on a sleep. So it outlasts any timeout, and the timeout is the only real wait.

**Convention: per-process setup loads in every process, on every runner.** `fixtures/support/setup.ts` installs the console level and the fake clock. The `run` event's timestamp in the main process needs them as much as the tests in the workers do. Each runner loads the setup its own way:

| Runner | How the setup reaches every process |
|---|---|
| Mocha | The `require` list loads it everywhere |
| Vitest | Setup files run in workers only, so each `vitest.config.ts` also imports it. That loads it in the main process before the run opens |
| Playwright | Each `playwright.config.ts` imports it above the entry point, which opens the run as it loads. Playwright loads its configuration in every process |
| WebdriverIO | Each `wdio.conf.ts` imports it above the service, which opens the run in the launcher. The testrunner loads its configuration in the launcher and in every worker |

Under Vitest's `non-isolated` mode, both loads land in one worker process, so the setup installs once per process.

### Fixtures

**Convention: everything that runs in a spawned runner sits under `fixtures/`, and nothing a spec asserts on crosses the process boundary.** The specs and the readers in `support/` run in the suite's own process. The suite's own `.mocharc.json` is never launched as a project. A fixture speaks to the suite through four surfaces alone:

- the execution record
- the runner's evidence
- the tracepoints `runTests` returns
- the failure of `runTests`

An assertion on suite-side state passes vacuously against the spawned runner, and mutation testing exposes it. The suite's own logger, and a global a fixture wrote, are two such states.

**Convention: a scenario about the framework's own surface has fixtures per runner, in a runner-dependent project.** What it claims differs by runner, or holds only where the framework offers the facility: native arguments and options, soft assertions, expected failures. No portable fixture can state it.

- The fixtures sit in a project of their own, never beside portable ones: `runner-dependent/` beside `default/`, or the feature's only project. A portable project's tests mirror its requirements from `tests/`, where a runner's segment would mirror nothing.
- Each runner's fixtures sit in a segment of their own, written as a consumer writes them. Every segment mirrors the one requirements tree: `tests/playwright/x.spec.ts` and `tests/vitest/x.spec.ts` both bind `requirements/x.feature`. So a requirement is written once, however many runners implement it.
- Each segment is its run's test root, since a test file's mirrored path is its path below the test root. The project's `exempla.config.ts` re-exports `fixtures/support/runner-segment-config.ts`, which declares `tests/<runner>/**/*.spec.ts` for the runner `VARIANT_RUNNER` names.
- The spec names the fixture by the runner it runs on, and skips the scenario on each runner its `doesNotApplyTo` table lists.
- A runner joining the variant matrix then runs every such scenario by default. It fails on the missing fixture until it gains one or joins the table, rather than staying silently skipped.
- Outside `native-arguments`, the root `tsconfig.json` checks these fixtures, with Exempla's helpers alone in the first parameter. So a fixture reaches the framework's arguments through `testContext`.

**Convention: a `native-arguments` fixture asserts its claim natively, and the spec reads only its verdict.** Each test launches its own fixture and asserts the run holds exactly that verdict. A test never shares a run with another. The mutation run credits a spawned runner's coverage to the test that launched it, so a test reading another's run is never selected for the mutants it asserts on.

**Convention: a type claim is checked under a configuration naming one runner's entry point.** Each entry point adds its runner's native types to one registry, `NativeTypes`, so a program naming two would merge them.

- The root `tsconfig.json` excludes the `native-arguments` fixtures.
- Each `tests/<runner>/tsconfig.json` extends it, and includes the file that loads its entry point: the Mocha relay, or the runner's configuration.
- A fixture asserts a type with `expect-type`'s `expectTypeOf(…).toEqualTypeOf<…>()`, which refuses `any`.
- The spec builds the program through the TypeScript API, and asserts the fixture's file has no diagnostics.

**Convention: a fixture reaches the framework through the harness and the process's driver.** So the fixtures stay portable, relying on answers the adapters' conformance suites prove on every runner.

- It registers its hooks through the harness (`beforeAll` and its siblings, from [`adapters/harness/src/hooks.ts`](../adapters/harness/src/hooks.ts)), and reads a test function's test name with the harness's `testName`.
- It asks the process's driver which test a hook serves: `testForHookContext` on `getDriver()`, from [`adapters/driver/src/process-driver.ts`](../adapters/driver/src/process-driver.ts).
- It skips its test through the driver too, handing the skip `nativeArguments(this, arguments)`.

A hook registered through the harness carries no title, so no fixture claims a hook's title.

**Convention: a fixture that claims where a hook runs records a tracepoint** with `traceHook`, [as the adapters suite does](../adapters/README.md#the-suite). It names each per-test tracepoint for the test it serves:

- in a hook, `getDriver().testForHookContext(context).name`
- in a test function, `testName(testContext(this, arguments))`

`testContext` picks the per-test context from where Exempla hands it: `this` on Mocha, the first parameter on Vitest, the second on Playwright. That shapes the test function:

- It is a plain `function` declaring `this: unknown`, since an arrow function has neither `this` nor `arguments`.
- It destructures its first parameter, since Playwright refuses one that is not destructured.
- It reads `arguments` rather than a rest parameter, for the same reason, and because Vitest's context is the whole first parameter.

Order within one execution comes from the file order of its log events instead, which one process appends synchronously in call order. The trace is for order that crosses logging scopes.

**Convention: a scenario about an event's timestamp runs against the fake clock.** A fixture that claims a timestamp names the clock's start through `REPORTING_CLOCK_START`. It ticks a known amount before every moment it observes. So each event's timestamp is asserted as the start plus the ticks before it, never merely as present. No status is read from timestamps, but intervals and ordering are, so the writer must stamp them faithfully.

A fixture's ticks may not depend on the order its sibling tests run in. One fake clock serves every test a process runs, and under `concurrent` a file's tests interleave. So a tick a logging scope needs before a nested suite belongs in a hook every framework runs first, such as a before-all hook.

**Convention: parameterised examples carry plain data only.** A callback field in an example, such as a mutate or verify function, is a sign the shared Given, When and Then are a fiction over distinct behaviours. Split those into separate scenarios.

### Record shapes

The acceptance report derives every status from a shape of facts on the record. Each shape has a recipe the fixtures use, in `fixtures/execution-record/default/tests/` and `fixtures/acceptance-report/`. The last column is why the record is the primary assertion surface: for most shapes, the runner's evidence cannot corroborate the status.

| Record shape | Recipe | The runner's evidence says |
|---|---|---|
| passed, failed | An ordinary test, or a test function throwing after `given.met()` | passed, or failed |
| blocked | A test function throwing before `given.met()` | failed, with the thrown value. A throw after it reads the same |
| skipped | `given.unmet(reason)`, or the framework's skip through the driver before `given.met()` | skipped |
| inconclusive: abandoned | A test function that outlasts the timeout its project's runner configurations set (`execution-record/scenario-timeout`) | failed, with the timeout as the reason |
| inconclusive: the record stops | The fixture dies through `dieNow` (`fixtures/support/process-death.ts`): `SIGKILL`, then a wait that blocks the thread. From a worker thread the kill lands a moment late, and without the wait the function would end first. A worker's death rejects `runTests` the same way, so the recipe holds on every variant | Nothing. The runner never concludes, `runTests` rejects, and the spec reads the record the run left |
| inconclusive, no execution: a failing hook | A failing before-all or before-each hook, so the framework never runs the tests it owns | At most one verdict per test, differing between runners |
| inconclusive, no execution: a failed binding | A test file that fails binding validation, reusing the binding validation project's `missing-scenarios` fixture | Nothing. The run stops, and `runTests` rejects |
| unimplemented | A scenario the test file does not bind. For a whole feature, `no-test-file.feature` in the requirements set project, which has no test file | skipped, named `… (no test)`. Nothing, for a feature with no test file |
| unbound | A test file the run binds nothing from, three ways: the requirements set project given only `tests/bound.spec.ts` leaves `relative-path.spec.ts` unloaded, and `acceptance-report/default` holds `throws-as-it-loads.spec.ts` and `never-calls-feature.spec.ts` | Nothing, for a file the run does not load or one that never calls `feature()`. The load error for one that throws, and `runTests` rejects |
| several executions | `retries: 1`, in a project of its own. The framework retries failures and timeouts only, so a mix always opens with one. A test that passes or is blocked reads as it would anywhere. `acceptance-report/adjacent-severity` also sets a timeout, so a timeout and a mix can sit in one feature beside any other status | One verdict, the final attempt's |

### Gotchas

**Gotcha: on Vitest, the suite opens its run from a bundled copy of core.** Vite bundles a configuration file with the local files it imports. In this repository that includes `core/src/`, through the `#exempla/vitest` alias. So the main process runs a copy of core while the workers load the source. A consumer's `exempla/vitest` sits in `node_modules`, which Vite leaves external. The packaging suite installs the packed release, so it is the proof of the consumer's shape.

**Gotcha: the relay must re-export the entry point.** Mocha reads a root hook plugin off the module it required, and the Mocha entry point is one. A relay that only imports `#exempla/mocha` loads it but hands Mocha no plugin. Then the run never opens, and every binding fails as a process with no run. Both relays are `export * from '#exempla/mocha'`:

- `core/tests/acceptance/fixtures/support/exempla-mocha.ts`
- `tests/performance/fixtures/exempla/exempla-mocha.ts`
