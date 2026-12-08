# Adapters

The adapters module has five sub-modules. Three are built once per runner, and together make up each runner's **adapter**. Two have no runner axis.

| Sub-module | Per runner | Does |
|---|---|---|
| **Reporter** | Yes | Writes the runner's verdicts as evidence, in one vocabulary across runners |
| **Harness** | Yes | Launches the runner, and reads back what it reported |
| **Driver** | Yes | Is how core registers on the test framework, and reaches it while it runs |
| **Runner-variant interface** | No | Runs a suite on every runner variant in one run |
| **Mutation gate** | No | Runs a module's mutation testing over its variant matrix |

The sub-modules depend on each other in that order, and in no other:

- The reporter depends on nothing.
- The harness registers the reporter and reads its evidence.
- The driver's conformance suite runs through the harness, and asserts on the evidence.
- The runner-variant interface selects each variant through the harness's vocabulary.
- The mutation gate runs Stryker over suites registered through the interface.

The **mutation bridge**, part of the harness, carries a mutation run across the process boundary a harness creates.

A runner can run another's [test framework](../docs/design-philosophy.md#why-a-plugin-not-a-test-runner), as the WebdriverIO testrunner runs Mocha. So the reporter and the harness hold one implementation per runner, and the driver one per framework. A runner that adds to its framework builds its driver on the framework's: the WebdriverIO driver registers through Mocha's, and reads the soft assertions the testrunner holds.

## Vocabulary

| Term | Meaning |
|---|---|
| Evidence | What a runner reports of a run: one verdict per test it reports |
| Verdict | The runner's report of one test: its path, its name, its state (passed, failed or skipped) and its stated reason: a failed test's message, or a skipped test's skip reason |
| Runner variant | One runner in one execution mode, such as `vitest:threads`. Every suite runs against variants |
| Variant matrix | Every runner variant, in order |
| Variant list | The variants a run executes, as `VARIANTS` names them |
| Enter | A framework enters a suite as it begins the suite's before-all hooks, and a test as it begins the test's before-each hooks |
| Mutation run | A suite run Stryker drives: a dry run, which records which tests execute which mutants, or a mutant run, which executes one mutant against the tests that cover it |

## Layout

The module stands alone beneath the product. Nothing in it imports Exempla, and its own suite proves the harness, evidence and driver contracts over native test files. The driver's conformance fixtures register their suites and tests through the driver instance, so a driver is certified before Exempla runs on it. Core's acceptance suite then proves Exempla on each runner end to end.

Each sub-module's design doc holds why it takes its shape: [reporter](./reporter/design.md), [harness](./harness/design.md), [driver](./driver/design.md), [runner variants](./runner-variants/design.md) and [mutation gate](./mutation-gate/design.md).

Each sub-module holds everything about it. Where it varies by runner, the runner is a directory beneath it. The suite does not split with the directories. Every test loads the reporter, so only one run over the whole variant matrix covers the reporter's mutants. One Mocha configuration globs every sub-module's specs, and one Stryker configuration mutates them. The wiring sits at the module root:

```
adapters/
  .mocharc.json  stryker.config.json    the suite's own wiring, one run across every sub-module
  <sub-module>/
    design.md              why it takes its shape
    requirements/          its feature files
    src/                   its contract, with one implementation per runner under <runner>/ where it varies by runner
    tests/acceptance/      specs/ mirroring the feature files; fixtures/, the projects its runs execute in
```

Beyond that shape:

| Path | Holds |
|---|---|
| `reporter/src/index.ts` | The evidence schema every reporter emits |
| `reporter/src/<runner>/` | Each runner's reporter |
| `harness/src/index.ts` | The module's surface to the suites: `runTests`, `modeArguments`, and the bridge's override |
| `harness/src/contract.ts` | The seam a runner's harness implements |
| `harness/src/runner-variant.ts` | The runners, their modes, and the variant `runTests` selects |
| `harness/src/runner-process.ts` | The launch every harness makes |
| `harness/src/hooks.ts` | The fixture-side hooks, `testName` and `nativeOption` ([The suite](#the-suite)) |
| `harness/src/trace.ts` | The fixture-side `traceHook` |
| `harness/src/<runner>/` | Each runner's harness |
| `harness/tests/acceptance/fixtures/<runner>/support/` | What a Vitest, Playwright or WebdriverIO project shares, to name the mode its runner resolved |
| `harness/tests/support/process-guard.ts` | The suite's process guard |
| `harness/tests/e2e/mutation-bridge/` | The bridge's end-to-end proof ([Mutation testing](#mutation-testing)) |
| `driver/src/index.ts` | The driver contract |
| `driver/src/process-driver.ts` | The process's driver |
| `driver/src/<framework>/` | Each framework's driver: `mocha/`, `vitest/` and `playwright/` |
| `driver/src/wdio/` | The WebdriverIO driver, built on Mocha's, since its testrunner runs Mocha in every worker |
| `runner-variants/src/runner-variants.ts` | The Mocha interface every suite's configuration names ([Runner variants](#runner-variants)) |
| `mutation-gate/src/gate.ts` | The gate ([Mutation gate](#mutation-gate)) |
| `mutation-gate/src/round.ts` | Runs a round through Stryker's API |
| `mutation-gate/src/round-reporter.ts` | Hands a round's report back to the gate |
| `mutation-gate/src/report.ts` | Merges, scores and renders the rounds |
| `mutation-gate/src/listing.ts` | Lists the variant matrix's tests |
| `mutation-gate/src/test-list.ts` | Reads and writes the test list |
| `mutation-gate/src/lines.ts` | Lays out the lines a run reports |

The mutation gate's suite runs apart from the module's: `adapters/.mocharc.json` ignores its specs.

### Driver fixtures

The driver's fixture root has no runner segment. Its projects register through whichever driver the runner's configuration set:

- `fixtures/default/` sets the framework's driver, from a file every process of the runner loads.
- `fixtures/no-driver/` sets none.
- `fixtures/default/<framework>/` holds the framework-facing fixtures. They reach the framework's hooks and context, under the driver the runner sets, so the `wdio` runner runs Mocha's.
- `fixtures/default/wdio/` holds the WebdriverIO driver's own: its held-failure fixtures, and the file that sets it.

| Runner | How `fixtures/default/` sets the driver |
|---|---|
| Mocha | `mocha/set-driver.ts`, through `require` |
| Vitest | `vitest/set-driver.ts`, through `setupFiles` |
| Playwright | `playwright/set-driver.ts`, imported at the top of `playwright.config.ts`. That is the one file every Playwright process loads before any test file |
| WebdriverIO | `wdio/set-driver.ts`, through `mochaOpts.require` in `wdio.conf.ts` |

### What ships

Only the driver ships. Every other sub-module is test infrastructure for core ([reporter](./reporter/design.md#design-decisions)). The package manifest lists `adapters/driver/src` and nothing else of the module. So a sub-module added later ships nothing until something lists it, and the packaging suite's file-manifest assertion holds the line at the driver. Every framework's driver ships, each reached only through its runner's entry point.

**Convention: the sub-modules import in one order, and nothing imports another sub-module's `tests/`.** A sub-module's `src/` imports no sub-module after it in the order above. No file outside a sub-module imports its `tests/`. ESLint's `no-restricted-imports` enforces both (`eslint.config.js`). So a sub-module stays one directory to hold in mind, and a suite's helpers stay its own.

## Commands

| Command | Runs |
|---|---|
| `npm run adapters:tests:acceptance` | Every variant in one run. `adapters:tests:acceptance:<runner>` runs one runner, `…:<runner>:<mode>` one variant, and `VARIANTS` any selection ([Runner variants](#runner-variants)) |
| `npm run adapters:tests:mutation` | The [mutation gate](#mutation-gate), over the reporter and the driver |
| `npm run adapters:tests:mutation:direct` | Stryker directly, outside the gate, over the variant list `VARIANTS` holds. It writes no test list |
| `npm run adapters:tests:mutation-bridge` | The bridge's end-to-end proof: Stryker over `harness/tests/e2e/mutation-bridge/`, asserted on its report |
| `npm run adapters:tests:mutation-gate` | The gate's own suite: the gate over its fixture projects |

## Adding a runner

A new runner needs:

| Where | What |
|---|---|
| Reporter, harness and driver | A `<runner>` directory under each `src/`, and under the reporter's and harness's fixture roots |
| `harness/src/contract.ts` | The runner's name |
| `harness/src/runner-variant.ts` | Its modes, in `MODES` |
| `harness/src/run-tests.ts` | The name its configuration takes, in `CONFIGURATION` |
| Its harness | How it tells the runner each mode at launch |
| The driver | A file that sets its driver, loaded by the default driver project's configuration for that runner. Its framework-facing fixtures, under `driver/tests/acceptance/fixtures/default/<framework>/` |
| `package.json` | A script per mode and one for the runner (`adapters:tests:acceptance:<runner>[:<mode>]`) |
| CI | A job per variant |
| `stryker.config.json` | Its reporter and driver, in `mutate` |
| `adapters:tests:mutation` | Its name, in the variant list the script names |
| `harness/src/hooks.ts` | Its hooks and test name, which every suite's fixtures register through |
| Core's projects | A runner setting, such as a timeout, written into each project for the new runner beside the others ([Core](../core/README.md#the-acceptance-suite)) |

A runner that runs another's framework in its workers builds its driver on that framework's, as the WebdriverIO driver builds on Mocha's. It overrides only what the runner adds, and runs the framework's framework-facing fixtures. The driver spec maps it to its own driver in `DRIVERS`, and to the framework in `FRAMEWORKS`.

Nothing else changes:

- The whole-matrix runs, the mutation run included, take the new variants from `MODES`.
- The driver's conformance suite is one feature file, run against every driver.
- The mutation bridge is composed around every harness, so the new runner's reporter and driver are mutation tested with no work of their own.

## `runTests`

Every suite that executes test files goes through one function. It launches a run the way a user does:

```typescript
// VARIANT_RUNNER=mocha VARIANT_MODE=parallel, set by the command
const result = await runTests({
    project: 'core/tests/acceptance/fixtures/tag-filtering',   // the directory holding the runner's configuration
    tests: ['tests/tag-include.spec.ts'],
    env: { TAG_EXPRESSION: '@smoke' },
});
```

### The variant

`runTests` reads the variant from `VARIANT_RUNNER` and `VARIANT_MODE`, in the environment the launch carries: the suite's own, overlaid by `env`. There is no default. A variable left unset, or a name that matches nothing, rejects before anything is spawned, listing the valid names.

A suite registered through the [runner-variant interface](#runner-variants) has both set by each variant's suite. A run outside it names both, as the packaging and performance suites do.

A suite that launches a project's own script, not the runner, applies the variant with `modeArguments(env)`. It returns the flags `runTests` would pass the runner for the variant `env` names, and rejects as `runTests` does. The example suite launches this way.

### The project

The [project](../tests/README.md#vocabulary) is the run's working directory, and holds the runner's own configuration. Test files are named relative to it. Every relative path in the configuration and the tests resolves there. The runner installed there is the runner that runs.

The runners anchor relative paths in different places. Mocha anchors them at the working directory, Playwright and WebdriverIO at the configuration's directory, and Vitest at `root`. So every Vitest configuration pins `root: import.meta.dirname`, and the project is both directories, which makes all four agree. A configuration shared from outside the project would make Playwright and WebdriverIO look for tests beside it.

`runTests` finds the configuration by the one name it declares for each runner, the form a consumer writes:

| Runner | Configuration |
|---|---|
| `mocha` | `.mocharc.json` |
| `vitest` | `vitest.config.ts` |
| `playwright` | `playwright.config.ts` |
| `wdio` | `wdio.conf.ts` |

A project holding only another form its runner accepts is refused as holding none.

That configuration is the whole launch, apart from the mode. Setup files, selection and every runner setting live in it. The runner's harness applies the mode at launch, so no configuration reads or sets it. A variation that changes what the runner loads is a project of its own.

A harness also adjusts its runner at launch:

| Runner | The harness | Since |
|---|---|---|
| `vitest` | Turns Vitest's results cache off | The cache would order a later run's files by an earlier run's statuses |
| `playwright` | Sends Playwright's output to the run's own directory | Playwright otherwise leaves it in the project, with a record of the run's failures a later run can read back |
| `wdio` | Opens every worker's session on the testrunner's own protocol stub | So no run needs a browser |
| `wdio` | Starts every worker without `xvfb-run` | With no display, the testrunner otherwise wraps each worker in `xvfb-run`, whose shell reports a killed worker as an exit code, not the signal (9.33.1) |
| `wdio` | Pins the log to the error stream, at error level | That log is where the testrunner states an error outside any test |

### The environment

`env` is visible to the run and gone after it. It is the only per-run variation. A spawned runner cannot see anything set in the calling process, so the run's own code reads what varies from the environment.

The launch inherits the calling process's environment, less the worker identity Mocha stamps on its workers (`launcherEnvironment` in `harness/src/runner-process.ts`). This holds whichever runner it launches. The suites run inside such workers, and a user's shell carries no worker identity. A scenario about a worker hands the identity back in through `env`.

### What it returns

A run the runner concluded resolves to a `RunResult`. `harness/src/index.ts` carries the types:

- `exitCode`
- `evidence`: the verdicts the reporter writes ([`evidence.feature`](./reporter/requirements/evidence.feature))
- `trace`: the tracepoints the run's fixtures recorded

Console output is not returned.

A run the runner did not conclude, or that failed outside any test, rejects with its cause:

- a variant named nowhere, or a mode its runner does not offer
- a project that does not exist, or that holds no configuration in the form its runner accepts
- a missing test file, or a run with no test files
- a file that throws as it loads
- a process killed by a signal, in any mode

The error is a `RunFailure`. Its `trace` holds the tracepoints the run's fixtures recorded before it failed, and is empty for a refusal before launch.

The reporter hands such an error to the harness beside the verdicts, not as one. The exception is `wdio`, whose testrunner tells its reporters about none of these errors. Its harness reads them from the testrunner's log.

### Conventions

**Convention: a project either selects its files or has them named to `runTests`, never both.** The runners disagree on a named file beside a selection. Mocha adds it, and under `--parallel` runs a file both selected and named twice. So `runTests` promises only the two cases apart ([harness](./harness/design.md#design-decisions)). A project configured to have its files named:

| Runner | Configuration |
|---|---|
| `mocha` | Selects nothing: no `spec` |
| `vitest` | `include` covers every test file in the project |
| `playwright` | `testMatch` covers every test file in the project, as its default does |
| `wdio` | `specs` covers every test file in the project. A named file replaces what it selects |

**Convention: no test file's path contains another's in its project.** Vitest runs every file whose path, relative to the project, contains a path `runTests` named (5.0.2). The match ignores case, and Vitest has no exact mode. So naming one file also runs any such neighbour, and a scenario can pass on a verdict its file never gave. Playwright's harness names each file by an anchored pattern of its absolute path, so the trap is Vitest's alone. The convention holds everywhere, so a fixture can move between runners. `npm run tests:fixture-paths` (`tests/fixture-paths.ts`) fails listing every such pair, in every fixture project of both modules, Mocha-only projects included. It runs at pre-commit and in CI. Rename one of the pair.

### Gotchas

**Gotcha: Playwright's command line cannot turn `fullyParallel` off** (1.63.0). A project whose configuration sets it runs fully parallel on the `playwright parallel` variant, with every suite still green. No project sets it. Keep it so.

**Gotcha: WebdriverIO's `--reporters` adds to the configuration's reporters rather than replacing them** (9.33.1). A project that names a reporter runs it beside the evidence reporter. No project names one. Keep it so.

**Gotcha: WebdriverIO runs every test file once per capability** (9.33.1), each in a worker of its own. So a project with several capabilities repeats every verdict. Every project declares one. Keep it so until [multi-capability runs](../backlog/issues/multi-capability-runs.md) are claimed.

## The suite

The suite has one test per scenario, under a [root suite titled the Feature name](../tests/README.md#the-binding-check). It registers through the [runner-variant interface](#runner-variants), so every scenario runs once on each variant its command selects, beneath that variant's suite. The binding check loads the specs on the BDD interface instead, so it sees one test per scenario.

These conventions hold for core's fixtures too.

### Projects and fixtures

**Convention: a feature with one project is its fixture root. `default/` exists only beside other projects.** No project contains another, because a project's globs would reach into one nested inside it: its configuration's selection, and Exempla's requirements set. The reporter's fixture root is its one project. The harness's, the driver's and each of core's features hold `default/` beside the projects that need settings of their own.

**Convention: one fixture per situation, named for what it is.** A situation is one file in its sub-module's default project. It is a directory within that project where it holds several files, and a project of its own where it holds its own configuration. Near-identical fixtures are deliberate. Each scenario owns its inputs outright, so no fixture edit can ripple into another scenario's run.

**Convention: a configuration withholds an entry by dropping the key.** Mocha reads `require: []` as a module to load, and fails resolving a path nobody wrote. So a project that loads nothing leaves the key out (`driver/tests/acceptance/fixtures/no-driver/.mocharc.json`).

**Convention: a driver fixture reads the process's driver, never a driver module.** A fixture imports `getDriver` from `driver/src/process-driver.ts`. So it runs against whichever driver the runner's configuration set, and stays shared. Importing a driver module directly would pin a shared fixture to one framework. A fixture that needs the framework's native arguments narrows the driver it read to that framework's native argument types. That makes it framework-facing, and places it under `driver/tests/acceptance/fixtures/default/<framework>/`.

**Convention: a fixture written once for every runner registers its hooks through the harness.** `harness/src/hooks.ts` exports, on the framework `VARIANT_RUNNER` names:

- `beforeAll`, `afterAll`, `beforeEach` and `afterEach`. Each per-test hook is handed the framework's per-test context, which the driver's `testForHookContext` resolves.
- `testName`: the name of the test a test function serves.
- `nativeOption`: a native option whose effect shows in a test's verdict, or `undefined` where the framework takes none.

The harness's conformance scenarios prove each on every variant, so a shared fixture relies on proven answers. Core's fixtures and the performance template register through it. The harness's own fixtures and the driver's framework-facing ones register natively, since each is written for one framework.

**Convention: values a run observed cross into the evidence as test names.** A fixture might read an environment variable, resolve a path, or observe what its setup file established. It registers its test under what it found. So the spec asserts the value it supplied, rather than trusting a comparison the fixture made for itself.

### Specs

**Convention: the spec never says the mode.** `runTests` applies the variant its command named, so a scenario claiming the mode reads the expected one from its own `VARIANT_MODE`. A scenario names a variant through `env` only to claim the selection `runTests` makes, never to steer a suite.

**Convention: a project path is named only where it is reused.** A path read in one place is written there. Most specs launch more than one project, so the name says which. Every name ends in `Project`, so a project never reads as the domain term it shares a stem with, such as the execution record:

| Project | Written as |
|---|---|
| The spec's default | `defaultProject`, a constant at the top |
| Another, reused across tests | A constant at the narrowest scope covering its uses, named for its situation: `scenarioTimeoutProject` |
| One a single test reuses | `project`, declared in that test |
| One read in one place | The path, inline |

A helper, a row or an option that takes a project calls it `project`, as `runTests` does.

**Convention: a helper that launches a run takes its optional inputs in one trailing object.** The required arguments come first, in order. The rest default in the object: `runFixture(fixture, { project = defaultProject, clock = false } = {})`. So a call names only what departs from the default, and every option is labelled where it is passed.

**Convention: each spec keeps its own rejection helper.** A suite's helpers belong to the suite that uses them, kept simple enough to verify by reading ([harness](./harness/design.md#design-decisions)). A helper shared across sub-modules would be an interface nobody owns.

**Convention: expectations are hand-written.** Rosters, paths, variants and states are written out in the spec, never derived from the machinery under test. So a harness that alters what it delivers fails a known expectation, rather than agreeing with itself.

**Convention: a scenario claiming a hook does not fire runs a live test beside the one it concerns.** An empty trace proves nothing. So the fixture registers a running test beside it, and the spec asserts the hook fired exactly once.

A claim about a test function the framework abandoned states only what is recorded before the test-ended hook. Whether the function goes on to end before the process exits is not its claim.

**Convention: tracepoints are recorded, not inferred.** The evidence says nothing of hooks. So a fixture claiming where a hook runs in the lifecycle calls `traceHook` (`harness/src/trace.ts`). The spec reads the ordered tracepoints off `result.trace`, or off the `RunFailure`'s `trace` when `runTests` rejects. Core's fixtures record through the same export. `traceHook` refuses in a process `runTests` did not launch.

Order is promised within a test only. A parallel run interleaves files, and a concurrent one a file's tests. So a spec reading several tests' tracepoints filters them per test, naming each tracepoint for its test.

At a suite's boundaries, order is promised only within each time a worker enters the suite. A suite may be entered once in each worker that runs its tests. So a fixture reading tracepoints per suite marks each with the process and thread that recorded it, and the spec groups the tracepoints by that mark.

### The process guard

**Convention: the suite guards the process around every run.** `harness/tests/support/process-guard.ts` is a root hook plugin the suite's `.mocharc.json` requires. It snapshots the globals and the environment before each test, and restores them after. It is hand-written, and independent of the harness it checks.

A harness that leaves anything in the caller's process then fails an assertion in the scenario claiming isolation, inside a process the guard has already restored. It does not corrupt whichever test runs next. The guard also removes the bridge's override after a scenario that set one, and puts back a variable a refusal scenario unset.

**Convention: a bridge scenario hands the bridge an instrumenter context of its own, never Stryker's live namespace.** `enableMutationBridge` hands `runTests` a context to bridge into, in place of Stryker's. The fixtures read and write the namespace of their own process, which is free to fake because the child is a fixture. The spec asserts the context in the parent gained what they wrote.

Under a mutation run, every run is bridged to Stryker's namespace. So the one scenario claiming an unbridged run first overrides with none, through `disableMutationBridge()`. The process guard removes either override.

## Runner variants

Every suite that calls `runTests` runs on the whole variant matrix in one run, through the runner-variant interface (`runner-variants/src/runner-variants.ts`). It is a Mocha interface wrapping the BDD one. A suite's configuration names it as its `ui`, and requires the module that registers it:

```json
{
    "require": [
        "./adapters/harness/tests/support/process-guard.ts",
        "./adapters/runner-variants/src/runner-variants.ts"
    ],
    "ui": "runner-variants",
    "spec": ["./adapters/*/tests/acceptance/specs/**/*.spec.ts"],
    "parallel": true
}
```

- **The variant matrix** is every runner crossed with its own modes (`MODES` in `harness/src/runner-variant.ts`). It begins with its **head**, one variant per runner: `mocha:serial`, `wdio:parallel`, `vitest:concurrent`, `playwright:fully-parallel`. Each runner's other modes follow, runner by runner in the head's order. Pre-commit runs the head alone ([Testing guide](../tests/README.md#quality-gates)).
- **`VARIANTS` holds the variant list**: comma-separated entries, each a variant (`vitest:threads`) or a bare runner (`vitest`), which names every mode of that runner. Unset, the run executes the whole variant matrix. The run executes what the list names in the matrix's order, whatever the list's order.
- **Each variant gets a root suite titled `[runner:mode]`.** It selects that variant before any of its hooks or tests run, so every failure's title leads with where it ran.
- **Each spec file loads afresh beneath each variant**, as a module instance of its own with that variant selected. So it registers exactly as it does in a run on that variant alone.
- **A parallel run queues each spec file on each variant as an item of its own**, so a file's variants run side by side.

The list's parsing, `selectedIn`, lives with the variant vocabulary in `harness/src/runner-variant.ts`. So the performance suite, a plain script, reads `VARIANTS` the same way ([Testing guide](../tests/README.md#performance-tests)). The cases are in [`runner-variant-interface.feature`](./runner-variants/requirements/runner-variant-interface.feature). Why the interface takes this shape is in [runner variants](./runner-variants/design.md).

```sh
npm run adapters:tests:acceptance                                    # the whole variant matrix
npm run adapters:tests:acceptance:vitest:threads                     # one variant: VARIANTS=vitest:threads
VARIANTS=mocha:serial,playwright npm run adapters:tests:acceptance   # any selection
```

```
  1) [vitest:threads] Driver
       A skip stops the current test as not run
         Test skipped partway through its function:
     AssertionError: expected 'failed' to equal 'skipped'
```

A list with an entry naming nothing, an empty list included, fails the run before any test, listing the valid names:

```
VARIANTS names no runner or runner variant: "mocha:paralel" (runners: mocha, wdio, vitest, playwright; variants: mocha:serial, wdio:parallel, vitest:concurrent, …)
```

**Convention: a module a spec file imports does not read the variant as it loads.** Only the spec files load afresh per variant. A module they import loads once, with the first variant selected, and every later variant sees what it read then. Read the variant in a suite callback, a hook or a test, as the specs do.

**Gotcha: the interface takes over Mocha's loading and queueing of the files** (Mocha 11.7.6). It replaces `loadFilesAsync` and emits the file events itself. It rewrites the parallel runner's file list (`ParallelBufferedRunner.prototype.run`). So a Mocha release that changes any of them breaks the interface. It imports the files with `import()`, so a compiler registered as a `require` hook does not reach them.

## Gotchas

**A parallel worker delivers a load failure as a rebuilt Error.** A file that throws as it loads rejects `runTests` in both modes ([harness](./harness/design.md#design-decisions)). In parallel, though, the thrown value crosses the worker boundary rebuilt from its own properties. A value carrying a `message` arrives as that text, and a bare string arrives with none. So a scenario asserting on a non-Error thrown value asserts on the text, and throws a value that has some.

**A signal reaches the harness by a different channel on each variant.** A scenario about a killed process asserts on the cause, never on the channel that carried it. Each runner's `runner-result.ts` recognises its runner's channels. A fixture kills its process with `SIGKILL`, the one signal no process can trap. Vitest's main process traps `SIGTERM` and `SIGINT` and exits a moment later, racing its own reporter (5.0.2).

| Variant | The process a fixture kills | What reaches the harness |
|---|---|---|
| `mocha serial` | The main process | Death by the signal, with no evidence and no error output |
| `mocha parallel` | A worker | The error outside any test (11.7.6: `Workerpool Worker terminated Unexpectedly` with `signalCode: \`SIGKILL\``) |
| `vitest` on forks | A worker | An unhandled error (5.0.2: `Worker forks emitted error.` caused by `...with signal SIGKILL...`) |
| `vitest threads` | The main process | Death by the signal, with no evidence |
| `playwright` | A worker | A failed verdict for the test it was running (1.63.0: `worker process exited unexpectedly (code=null, signal=SIGKILL)`), and the run carries on in a new worker. Its workers ignore `SIGTERM` and `SIGINT`, so a fixture sending either runs on to its timeout |
| `wdio` | A worker | An error entry in the launcher's log (9.33.1: `Runner 0-0 was terminated by SIGKILL`), and the run carries on with the remaining files |

**Each framework reports differently on the tests beneath a failing before hook.** The framework never runs those tests. Neither the evidence nor the driver contract claims a shape for them, so a scenario about a failing hook asserts only what `evidence.feature` and `driver.feature` promise:

| Framework | Before-all fails | Before-each fails |
|---|---|---|
| Mocha (11.7.6) | No verdict | No verdict |
| Vitest (5.0.2) | `skipped` | `failed`, with the hook's error |
| Playwright (1.63.0) | The first test `failed` with the hook's error, the rest `skipped` | `failed`, with the hook's error |
| WebdriverIO (9.33.1) | No verdict | No verdict |

**Mocha emits no failure for an attempt it retries** (11.7.6, verified in both modes). So a retried test reaches the evidence as one verdict, the final attempt's. A scenario about several executions of one test reads them off the execution record, not the evidence.

**Vitest states a run with no test files through its own reporters alone** (5.0.2), which the harness replaces with the evidence reporter. So the Vitest reporter states it too, for a run that ended with no test files, and `runTests` rejects on it as on any error outside a test.

**Playwright loads every test file in its main process, and again in each worker that runs it** (1.63.0). It fails the run if a test's name differs between the loads. So a value a fixture names its test after must read the same in every process. The environment does. A Playwright project's global setup runs before any test file loads, and puts what it resolved there for every process to read. Coverage a file records as it loads is recorded once per load, so a scenario counting it counts the loads too.

**Playwright replaces a worker after any failing test** (1.63.0). The new worker enters the suite again, and runs its before-all hooks again. So a scenario whose fixture fails a test reads its per-suite tracepoints per worker that entered the suite ([The suite](#specs)).

**Vitest ends its workers without their exit event** (5.0.2): a fork by a signal, a thread by termination. Anything a worker holds for its parent must leave before its last message does. That is how the bridge's preload gets a worker's coverage and hit count out ([Mutation testing](#mutation-testing)).

**The preload depends on Stryker 9.6.1's instrumented header.** `harness/src/mutation-preload.cjs` loads before any loader, so it imports nothing. It spells the namespace and its fields as literals. The environment variables it reads are declared in `harness/src/mutation-bridge.ts`. What the header expects, and the preload provides:

- the mutant, read from the environment when the namespace holds none
- hits, counted only against a count already held
- coverage, filed under the test in progress when one is named

A Stryker upgrade re-verifies all three.

**A bridge scenario adds nothing to the gate's coverage.** A scenario that hands the bridge its own instrumenter context sends its runs' coverage there, not to Stryker's. So a reporter mutant reached only by a bridge scenario is scored as uncovered, and survives. The evidence scenarios cover every reporter path, and the conformance scenarios every driver path. Keep it so.

## Mutation testing

One configuration, `stryker.config.json`, mutates the evidence reporter and the driver, `process-driver.ts` included. Both run in the child, reached through the mutation bridge:

- The reporter is the oracle every suite asserts through.
- The driver is pinned by the conformance scenarios.

The harnesses are in no `mutate` list, since every suite drives them on every run. Why the reporter and the driver are mutated here and the harnesses are not is in [reporter](./reporter/design.md#design-decisions) and [driver](./driver/design.md#design-decisions). The [mutation gate](#mutation-gate) runs the configuration, driving the suite's own `.mocharc.json` over the whole variant matrix.

### The bridge

The bridge passes Stryker's active mutant and hit limit, or the test in progress, to every process of a run. It adds the coverage and hits they record to Stryker's namespace. `runTests` composes it around every harness call. It is on whenever the calling process holds Stryker's namespace, which only Stryker's runner creates, so no configuration switches it on. What a bridged run sees in its environment:

| Variable | Carries | Present in |
|---|---|---|
| `__STRYKER_ACTIVE_MUTANT__` | The active mutant. It is Stryker's own name, which the instrumented code reads when its namespace holds none | Mutant runs |
| `STRYKER_HIT_LIMIT` | The hit limit the instrumented code counts against | Mutant runs |
| `STRYKER_CURRENT_TEST_ID` | The suite test the run belongs to, seeded before the first module loads | The dry run |
| `STRYKER_COVERAGE_FILE` | Where every process of the run leaves its coverage and hit count | Every bridged run |
| `NODE_OPTIONS` | `--require` of the harness's preload, appended to whatever the caller already holds | Every bridged run |

Every process of the run, workers included, appends its coverage and hit count to the coverage file, as one line under an id of its own. It does so before every message it sends its parent, and as it exits, since a runner may end a worker without its exit event. When the runner concludes, the bridge adds each process's last line into the namespace, and removes the file. So Stryker reads the namespace as it always does. Why the bridge takes this shape is in [harness](./harness/design.md#design-decisions).

The bridge and its preload are in no `mutate` list, since they are test infrastructure for the mutation run itself. `harness/tests/e2e/mutation-bridge/` proves them end to end:

- `run.ts` is the proof.
- `scaffold/` is the Mocha configuration and spec Stryker executes, registered through the runner-variant interface as every mutation run is.
- `fixture/` is the project it mutates.

`run.ts` runs Stryker over the fixture through the bridge, so the scaffold's test runs on each variant. It asserts each of the subject's mutants from the JSON report:

- killed in the child
- attributed to the tests whose runs loaded it, with none classed static
- the looping one reported as a timeout

A broken bridge fails there, with the claim named, rather than as a wall of surviving mutants in a module's own run.

### Conventions

**Convention: a mutated suite makes every run through `runTests`.** A fixture executed any other way is a run the bridge never sees. So its mutants stay uncovered, and fail the break threshold. This binds core's suite as much as this module's.

**Convention: every mutant is tested on the whole variant matrix.** The specs are variant-agnostic, so a branch only one variant reaches would survive a run on any other. The [mutation gate](#mutation-gate) walks the matrix. In a process holding Stryker's namespace, `runTests` refuses every run unless the interface registered. So a configuration that forgets it fails every test saying why, rather than testing one variant. Switching the suites to another Mocha interface means changing the one the module wraps.

**Convention: a `require` list holds the process guard and the runner-variant interface, and nothing else.** A required module loads before Stryker activates a mutant ([the activation boundary](../tests/README.md#mutation-testing)). Neither imports anything mutated. Every suite's `.mocharc.json` follows the convention, the utils suite's included.

The activation boundary does not apply to the reporter or the driver. The child loads them afresh per run with the mutant active, and the bridge seeds the test in progress before the first module loads.

**Gotcha: a reporter mutant can time out on wall clock without being equivalent.** Every test loads the reporter, so every test covers every reporter mutant. Stryker's budget for a mutant's run is the dry run's time for those tests, scaled. A mutant that fails only on a late test can exceed it while several mutant runs spawn runners at once. The score holds, since a timeout counts as detected, but each such mutant costs its full budget. The [equivalence test](../tests/README.md#mutation-testing) still applies to a mutant whose status flips between timeout and survived.

## Mutation gate

Core's and the adapters module's mutation commands run the gate rather than Stryker. The gate reaches the result one Stryker run over the module's whole variant matrix would, in rounds:

- A **round** is one Stryker run, in the gate's process. The gate stops as soon as no mutant remains.
- The **test list** is `mutation-tests.txt`, beside the Stryker configuration. It holds every test on the variant matrix by full title, each marked as a killer or not.
- A **killer** is a test in a mutant's `killedBy`, Stryker's field.
- A **new test** is a test on the variant matrix that the test list lacks.

```sh
# as core:tests:mutation runs it, from the repository's root
VARIANTS=mocha,vitest,playwright,wdio node adapters/mutation-gate/src/gate.ts core/stryker.config.json
```

| Round | Mutants | Tests |
|---|---|---|
| First, warm | Every mutant | The list's killers, and every test the list lacks, on whichever variants they name |
| First, cold: no list, none of its titles exist, or nothing to run | Every mutant | The first variant's whole suite |
| Each later round | Those still undetected, as `mutate` ranges | The next variant's whole suite, in the matrix's order |

The configuration's checkers run in the first round only, since every later round's mutants have already type-checked. A run reports a line per round, then its result:

```
round 1  test list: 118 killers on 3 runner variants, 14 new tests on 7 runner variants, 1,058 mutants   418 compile errors   637 detected   3 remain
round 2  mocha:serial: 379 tests, 3 mutants                                                                                     3 detected   0 remain
mutation score 100.00% (640 of 640 detected)
test list unchanged
report: output/mutation/exempla.html
```

The cases are in [`mutation-gate.feature`](./mutation-gate/requirements/mutation-gate.feature). Why the gate takes this shape is in [mutation gate](./mutation-gate/design.md).

- **The report is one**, merged from the rounds, at the configuration's `htmlReporter` and `jsonReporter` paths. Every round runs with the break threshold off, and the gate applies the configuration's threshold to the merged score. A killed mutant's covering tests are only those of the rounds that tested it.
- **The test list is the run's.** Every run that completes, passing or not, rewrites it as exactly its own tests and killers. It holds one full title per line, sorted, each ending ` | killer` or ` | -`. A test listed both ways, as a union merge can leave it, reads as a killer.

**Convention: commit the test list to the branch whose run rewrote it, before its pull request merges.** A stale list costs a run time, never its result, so nothing fails on it. The pre-push hook notes a rewrite its run left ([Testing](../tests/README.md#quality-gates)), and nothing commits CI's. `.gitattributes` merges both lists as a union. GitHub's pull request merge ignores `merge=union`, though, so two pull requests rewriting neighbouring lines conflict there. Merge `main` into the branch locally.

**Convention: the gate runs the module's whole variant matrix.** A run over fewer variants would rewrite the list without the others' tests, and the next full run would run every one of them as new. For a narrower run, or one with Stryker options, run Stryker directly: `VARIANTS=mocha:serial npm run core:tests:mutation:direct -- --concurrency 4`. The `…:direct` scripts name no variant list, so set one. The gate takes only the configuration's path, and drops anything after it.

**Gotcha: a direct run's dry run outlasts Stryker's default budget.** It runs every scenario once per variant, one after another in one process. That takes longer than the five minutes Stryker allows by default. Both modules' configurations raise `dryRunTimeoutMinutes`, and a runner that adds variants adds to it.

**Gotcha: a mutant detected by a timeout or a run error records no killer.** So the list cannot name a test for it, and it falls past the first round on every run. Timeouts are load-sensitive, so a later run may kill that mutant with a test instead. A list fresh from a cold run settles over a run or two.

**Gotcha: a failed round leaves Stryker's traces, not a report.** The gate's line `round 3 (mocha:parallel) failed: <cause>` follows Stryker's own error lines, which name the failing tests. The round's sandbox stays under `.stryker-tmp`, as for any failed Stryker run. The gate writes neither a report nor the list, so `output/mutation/` holds the last completed run's report.

**The gate depends on Stryker 9.6.1.** A Stryker upgrade re-verifies each of these, the first three through the gate's own suite:

- The API runs repeated runs in one process, each with its own injector and logging.
- The Mocha runner applies the configured `grep` to the dry run, as well as its own filter to each mutant run. So a round's coverage comes only from the tests it names.
- A dry run with a failing test fails with `There were failed tests in the initial test run.`, the cause the failed-round scenario asserts.
- `mutation-testing-metrics` and `mutation-testing-elements`, which score and render the merged report, are pinned at the versions Stryker uses, and move with it.

### The gate's suite

The gate's own suite, `adapters:tests:mutation-gate`, runs apart from the module's. Each scenario is a real Stryker run, which the module's mutation run would carry inside its own sandbox. The gate is test infrastructure, so it is not itself mutation tested.

- **Each scenario runs the gate over a fixture project of its own**, under `mutation-gate/tests/acceptance/fixtures/<situation>/`. The project holds a subject, its tests and a Stryker configuration, on `mocha:serial,mocha:parallel`. The fixture tests run in process and read `VARIANT_MODE`. So a test can cover a mutant on one variant and detect it on the other, with no runner spawned. The spec writes each fixture's test list, and git ignores them.
- **Convention: one mutant per function.** A fixture's `mutate` names the line holding each function's operator alone (`src/subject.ts:6-6`), so each function yields one mutant. Excluding Stryker's other mutators does not work: an excluded mutant stays in the report as `Ignored`.
