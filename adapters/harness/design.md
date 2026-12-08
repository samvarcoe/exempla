# Harnesses

## Motivation

Exempla's strongest claims are claims about what a runner did. A binding mismatch fails the run before any test in its file executes. A test whose precondition was not met did not run. A rule the tag filter excluded registered no suite. A test the framework timed out reads as inconclusive. None of those can be proved by asking Exempla. They are only true if the runner agrees, and the runner is a separate program that runs the tests in its own process, the way a user runs it.

So the suites that verify Exempla have to run real test files on a real runner and read back the runner's verdicts. Without one harness, each suite that executes test files launches the runner its own way and reads the result its own way:

- **Nothing is runner agnostic.** A second runner means three integrations, each rediscovering how to launch, how to configure, and how to count.
- **Exempla judges itself.** Each suite checks the run against Exempla's own execution record, or against text a reporter printed, never against the runner.
- **None of it is what a user does.** A user launches a runner over a configuration file and some test files. The suites' mechanics resemble that nowhere, so each is a thing to learn and maintain on its own.

The remedy is one function that runs test files on the runner the environment names, exactly as a user would, and returns the run's result in one shape: an exit code and the runner's own evidence. The suites become runner agnostic by construction, a runner is certified by the suites passing on it, and Exempla's claims are checked against the runner rather than against itself.

Mutation testing pulls against that remedy. Stryker tests mutants only in code that executes in the process it instruments, and a runner launched as a user launches it executes core in a child process. So the harness carries what mutation testing needs across the process boundary: the active mutant into the run, and the run's coverage back. Every run, the mutation run included, launches the runner as a user does, on every runner the harness gains.

Every suite must hold on every **runner variant**, a runner in an execution mode. That is where a suite can be wrong about what it tested without failing: a mode that is not applied runs the parallel variant in serial, and every suite stays green. So choosing the variant, and having it honoured, is the harness's promise rather than a convention each suite keeps. Running one suite on many variants in one run is the [runner variants](../runner-variants/design.md) sub-module's.

Hooks leave no trace in the evidence, by the [reporter's](../reporter/design.md) design, yet the driver, harness and acceptance suites all make claims about the order hooks run in. Only a fixture that records each tracepoint as it runs can state that order, so every suite that claims one needs the same channel back from the run. The harness carries it, beside the evidence.

A fixture that registers its hooks through one framework's API, or reads its test's name off one framework's context, runs on that framework alone. A suite that runs on several runners would need a copy of it per runner. The harness launched the run, so it knows the runner. It registers the hooks and names the test for the fixtures of every suite.

## Story: One Way to Run Tests on Any Runner

As a contributor, I want to run test files on a named runner from one call and read one shape back, so that the suites stay runner agnostic and a new runner changes none of them

### Acceptance Criteria

- AC1: A run is launched the way a user launches it: on the runner the environment names, in the project it runs in, over the test files to run
- AC2: Every runner returns the same shape: its exit code and its evidence
- AC3: What the project's own configuration selects, loads and sets applies to the run, all but the execution mode, which the variant decides
- AC4: Test files and environment variables given to `runTests` reach the run as given
- AC5: A run the runner did not conclude, or that failed outside any test, rejects `runTests` with its cause, and never resolves as a result
- AC6: An earlier run's environment and result are not visible to a later run
- AC7: Hooks registered by a run's test files execute at their point in the lifecycle, at every scope
- AC8: A project's configuration is found by the runner's own convention, in the form a consumer writes

### Specifications

| Requirement | Test |
|---|---|
| [`harness.feature`](./requirements/harness.feature) | [`harness.spec.ts`](./tests/acceptance/specs/harness.spec.ts) |

## Story: Mutation Testing on Every Runner

As a contributor, I want the mutation gate to mutation test core and each runner's reporter through the same run every suite makes, so that every runner the harness gains is mutation tested without a bridge of its own, and a mutation run launches the way every other run does

### Acceptance Criteria

- AC1: A mutation run launches its runs as every other run is launched: the same runner, the same project, the same test files
- AC2: The mutant being tested is active in every process a run executes in, from the first module the runner loads
- AC3: A mutant is tested against the tests whose runs execute it, and no others
- AC4: The hit limit reaches every process a run executes in, and the hits the run counted come back, so a runaway mutant is reported as a timeout rather than left running or counted as killed
- AC5: A run launched outside a mutation run carries nothing of the bridge
- AC6: A mutation run whose suites are not registered for every variant it names fails every run it launches, saying why

### Specifications

| Requirement | Test |
|---|---|
| [`mutation-bridge.feature`](./requirements/mutation-bridge.feature) | [`mutation-bridge.spec.ts`](./tests/acceptance/specs/mutation-bridge.spec.ts) |

## Story: Every Suite Runs on Every Variant

As a contributor, I want the runner and mode a test run uses selected and honoured by the harness, so that a suite's tests for one variant cannot pass vacuously on another

### Acceptance Criteria

- AC1: A suite's variant is named in full by the environment; there is no default
- AC2: A runner left unnamed or naming none, or an execution mode left unnamed or not offered by the runner, is refused before any run, listing the valid names
- AC3: A run launched on a variant runs on its runner in its execution mode, and the project's configuration plays no part in choosing either
- AC4: A variant named in the environment given to `runTests` is the one the run launches on and the one it sees

### Specifications

| Requirement | Test |
|---|---|
| [`harness.feature`](./requirements/harness.feature) | [`harness.spec.ts`](./tests/acceptance/specs/harness.spec.ts) |

## Story: Tracepoints Come Back From the Run

As a contributor, I want a fixture to record the tracepoints its hooks and tests reach and read them back from what `runTests` returns, so that a claim about hook order is checked against what actually ran

### Acceptance Criteria

- AC1: The tracepoints a run's fixtures record come back on its `RunResult` in the order they were recorded
- AC2: A run whose fixtures recorded nothing comes back with no tracepoints, and no run's tracepoints appear on another run's result
- AC3: A fixture that records a tracepoint in a run `runTests` did not launch refuses, saying so
- AC4: A run that rejects `runTests` carries back the tracepoints its fixtures recorded before it failed

### Specifications

| Requirement | Test |
|---|---|
| [`harness.feature`](./requirements/harness.feature) | [`harness.spec.ts`](./tests/acceptance/specs/harness.spec.ts) |

## Story: One Fixture for Every Runner

As a contributor, I want a fixture to register its hooks and name its test through the harness, so that one fixture serves every runner its suite runs on

### Acceptance Criteria

- AC1: Hooks a fixture registers through the harness are the launched runner's own hooks, at every scope, and each per-test hook is handed the framework's per-test context
- AC2: A test function asks the harness for the name of the test it serves, on every runner
- AC3: A fixture asks the harness for a native option the running framework governs a test by, whose effect shows in the test's verdict

### Specifications

| Requirement | Test |
|---|---|
| [`harness.feature`](./requirements/harness.feature) | [`harness.spec.ts`](./tests/acceptance/specs/harness.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| One function, not harness objects | `runTests` launches on the runner its environment names; there is no registry of harnesses and nothing to introspect | The runner's name is the only thing that varies between runners. Rejected: harness objects declaring their modes and capabilities, which invite the suites to branch on them, and a suite that branches on its runner is not runner agnostic |
| `runTests` takes a project | The project is the run's working directory, and `runTests` finds its runner's configuration inside it (AC1, AC8) | It is what a user does. Runners resolve their selection, setup files and every relative path against the working directory or the configuration's own directory. Exempla's configuration discovery needs the two to coincide, and naming the directory means they cannot disagree. Rejected: `runTests` taking the configuration file, which puts a runner-specific filename at every call site |
| `runTests` accepts the form a consumer writes | Each runner has one configuration name; a project holding only another form the runner accepts is refused as holding none | Every project the suites launch then holds what a consumer's project holds. Rejected: letting each runner discover its own, which WebdriverIO cannot do and which turns a missing configuration into a runner error rather than a cause `runTests` names. Cost: a variation a configuration could compute is a project of its own |
| `RunResult` is the exit code, the evidence and the trace | No console output, no status flags | Those are the fields the suites read. Rejected: console capture, the largest mechanism a harness can carry (a capture per process under parallel), which no suite outside this module asserts on. Rejected: started and concluded flags, which describe runs the runner did not conclude; those reject instead |
| An error outside any test rejects `runTests`, on every runner | An error the runner reports outside a test rejects `runTests` with its cause (AC5) | Users are promised on every variant that a binding mismatch fails the run with the error named; core's load-failure and process-death scenarios assert it through the rejection. The runners state these errors in different shapes, so the harness states one behaviour over them all. Rejected: pinning those scenarios to serial, which leaves the promise unexercised where it is most fragile. Cost: the cause arrives as the runner's error text |
| A project selects its files or has them named, never both | `runTests` promises only the two cases apart | The runners disagree on what a named file means beside a selection ([adapters](../README.md#runtests)), so the claim narrows to what every runner honours. Rejected: overriding the runner's semantics, which means reading the configuration to know what to ignore |
| Path containment is checked across the fixtures, not per call | A script fails any fixture project where one test file's path contains another's | Vitest and Playwright match a named path by containment, so naming one file can run a neighbour. Rejected: `runTests` refusing such a path, which approximates each runner's selection per call. Rejected: listing the selection before each launch, a second runner start per call |
| One launch per runner, as a user launches it | Each runner runs its own command in a child process; no runner is embedded in the suite's process | Nothing a suite observes is then available only in process, and a runner that cannot be embedded joins on the same terms as Mocha. Rejected: embedding the runner for the mutation run, as Stryker's own test runners do. It needs a loader per runner, lets a suite lean on in-process state a user's run cannot share, and some assertions then pass only vacuously. Cost: a breakpoint in core does not hit from the acceptance suite |
| The suites run on Mocha's BDD interface | Every suite, on every variant, runs on Mocha and drives its runs through the harness | Every run is in a spawned runner and the specs import Exempla for types only, so the suite's own Mocha and the runner under test never meet. One suite runner means one binding collector, one Stryker runner and one activation rule, and BDD is the dialect Exempla's registration speaks. Cost: running the variant matrix in one run takes a Mocha interface of its own ([runner variants](../runner-variants/design.md)) |
| `runTests` selects the variant | `runTests` reads and validates `VARIANT_RUNNER` and `VARIANT_MODE`, and takes no runner input | Choosing a variant is half the promise; the other half is the run honouring it, which only the harness sees. With no runner input, runner agnosticism is a property of `runTests`'s signature. Rejected: a runner input on `runTests` filled by a selector in the suites, which puts a runner within reach of every spec. Cost: a variant that names nothing rejects every call, not the suite once |
| No default variant | A runner or mode left unset is refused (AC1, AC2) | A default is a silent path to the wrong variant: a mistyped `VARIANTS_MODE` would run serial Mocha and stay green. Cost: a run outside the [runner-variant interface](../runner-variants/design.md), such as the packaging suite's, names both variables |
| The variant is read from the environment the launch carries | The suite's environment, overlaid by the `env` passed to `runTests` (AC4) | `runTests` choosing the harness and the fixture asking which runner it is on then read one value. It also lets a scenario name a variant through `runTests`, as every other variation is named. Rejected: reading the suite's environment alone, which lets `env` name a variant the launch ignores. Cost: `env` can override a name but not remove one |
| Each runner's harness applies the mode | The harness tells its runner the mode at launch, in terms that take precedence over the configuration; no project's configuration reads the mode | One place per runner, proved once per runner by AC3's scenario, and no project can misread what it never reads. It is also how a user chooses a mode. Rejected: each project's configuration reading the mode, a reading per project with nothing checking any of them |
| Modes are per runner | Each runner offers every execution model it has that changes what the driver meets | The runners' models differ in kind: Vitest also shares one process across files or runs threads, and Playwright spreads one file's tests across workers. Rejected: one shared serial and parallel vocabulary mapped onto each runner, which leaves the models only some runners have unexercised. Cost: runners contribute different numbers of variants to the variant matrix |
| A run's mode is observed as its runner resolved it | A fixture claiming its mode reads the settings the runner resolved for the run | The claim is that the harness's launch terms override the configuration, and the resolved settings are exactly what the runner was told. Rejected: inferring the mode from how the run behaves, which needs fixtures timing tests against each other. Cost: a runner that resolved a setting and ignored it would pass |
| No browser behind a WebdriverIO run | Every worker opens its session on the testrunner's own protocol stub | No suite's test drives a browser. A real one adds a driver process and a browser per worker, which a fixture that kills its worker leaves running, and every CI job would need both. Rejected: a stand-in WebDriver endpoint served by the harness, a server per call. Cost: a session nothing answers differs from a user's run, which only core on a real browser can weigh |
| Tracepoints are a harness facility | A fixture records tracepoints through the harness, and `RunResult` carries them back in order | Every suite claiming hook order needs the same channel back from the run, and it is evidence of the framework's lifecycle, which this module owns. Rejected: a writer and reader per suite. Rejected: tracepoints in the evidence, which carries the runner's verdicts and nothing else ([reporter](../reporter/design.md#design-decisions)) |
| Fixture hooks follow the launched runner | The harness registers a fixture's hooks on the framework `VARIANT_RUNNER` names, importing only that framework | The launch already names the runner, so nothing is sniffed, and no process loads another framework's package. Rejected: importing every framework statically, which loads each framework's package in every process of every run. Rejected: a fixture per framework, which multiplies every fixture that registers a hook by the runners |
| A failed call carries the tracepoints recorded | The rejection carries the tracepoints recorded before the failure (AC4) | A failed run is where the sequence before the failure matters most. Carried on the rejection, the tracepoints sit beside the cause, and every caller asserting a failure is unchanged. Rejected: resolving with a result that states the failure, which turns every rejection assertion into a check of a flag |
| The bridge lives in `runTests`, around the harness | `runTests` composes the bridge around every harness call; harnesses are unaware of it | What mutation testing needs is the same for every runner, so carried once it holds for every harness the module gains. Rejected: a channel each way inside each harness, per-runner work for every runner to come |
| Switched on by the mutation run itself | `runTests` bridges whenever its process holds Stryker's namespace | The namespace exists only in a process Stryker's runner started, so its presence is the mutation run, and bridging into it lands the coverage where Stryker reads. Rejected: an input on `runTests`, which makes every suite aware of mutation testing. Rejected: a module each mutation configuration requires, which an everyday configuration could require too |
| A mutation run missing its interface fails every call | In a process holding Stryker's namespace, `runTests` rejects unless the runner-variant interface registered (AC6) | A configuration that never loads the interface cannot be caught by the interface, and `runTests` already looks for the namespace. Rejected: failing as the harness loads, which needs every mutation run to import the harness as a value. Cost: the cause repeats once per test |
| Forward through the environment, as fields | The mutant, its hit limit and the test in progress travel as environment values on the launch | The instrumented code already reads the active mutant from the environment when its namespace holds none, and a launch's `env` reaches every process a run spawns. Fields, because the namespace also holds every earlier test's coverage, waste forward and a double count back |
| Back through a file, written before every message | Each process appends its coverage and hit count as one line before every message to its parent and at exit; the parent adds each process's last line into the namespace | A file reaches every process through the environment and needs nothing from the runner, and a write before each message lands before a worker's last act, however it ends. Rejected: an IPC channel, which does not reach Mocha's parallel workers. Rejected: a setup file per runner writing from its hooks, per-runner bridge work. Cost: a synchronous write per message |
| A preload before any user code | A CommonJS file the child loads through `NODE_OPTIONS --require` | It runs first in the main thread, worker threads and forked children alike, so it reaches every runner's workers without the runner knowing. Seeding the test in progress before the first module loads attributes load-time hits to the test. Rejected: a bridge the fixtures import, an import-order rule and an edit per project |
| The hit limit travels with the mutant | The preload seeds the count the instrumented code checks, and the count comes back with the coverage (AC4) | Without a count in the child, a looping mutant runs until the suite's timeout fails the test, which leaves the process spinning. With it, the run ends itself, and Stryker reports a timeout rather than a killed mutant. Cost: mutant runs use the file channel too |
| Integration proved by an end-to-end script | A script runs Stryker over a fixture through the bridge and asserts on its report | The scenarios hand the bridge an instrumenter context of their own, so they prove its inputs and outputs but not that Stryker reads and writes the namespace as assumed. Rejected: relying on core's mutation run, which reports a wall of surviving mutants with no pointer to the cause. Rejected: a real Stryker run as a scenario, which reruns inside the module's own mutation run |
| Playwright supplies its skip annotation | The harness's native option on Playwright is `{ annotation: { type: 'skip' } }` (AC3) | Of the details a Playwright test takes, only the skip, fixme and fail annotations change a test's verdict without timing, and the evidence reads an expected failure as failed. Rejected: the slow annotation over a function that outlasts the plain timeout, which rests on timer order and adds seconds to every run. Cost: the option is one on the specification's side, which Exempla leaves unsupported |
| A suite's own helpers are not specified | A contract other suites or runners depend on is specified; a suite's own helpers are kept simple enough to verify by reading | Specifying the tests' helpers starts an infinite regress, and a helper whose failure fails its suite needs no second check. Where a helper would fail silently, its contract moves to a specified owner, as the fixtures' hooks and test name do to the harness: a hook that never registered passes every claim that it did not run |

## Out of Scope

- **Further runners.** Each joins with a name and a harness of its own, on the same contract, beside its reporter and driver.
- **A run timeout.** A runner that never concludes is the caller's timeout to fail on; the performance suite wraps `runTests` in its own liveness guard, which cannot end a runner it does not hold.
- **An error thrown after its test finished.** The runners attribute it differently, so `runTests` claims nothing of it.
- **What the error reports for a file that throws a value with no message.** Each runner states such a value in its own way, so `runTests` claims only that it throws.
- **How a suite's projects are arranged.** `runTests` takes a project and asks nothing of where it sits.
- **Compiling the instrumented sandbox once.** Stryker's `buildCommand` could compile it so every spawn runs plain JavaScript without a loader, if the mutation run's duration warrants it.
- **A mutation tool other than Stryker.** The bridge speaks Stryker's namespace with the names `@stryker-mutator/api` exports for it; a second tool would need a bridge of its own.

## Source

[`adapters/harness/src/run-tests.ts`](./src/run-tests.ts) is `runTests`, [`src/runner-variant.ts`](./src/runner-variant.ts) the variant selection, [`src/trace.ts`](./src/trace.ts) the fixture side of the trace, [`src/hooks.ts`](./src/hooks.ts) the fixtures' hooks and test name, [`src/mutation-bridge.ts`](./src/mutation-bridge.ts) and [its preload](./src/mutation-preload.cjs) the bridge, [`src/runner-process.ts`](./src/runner-process.ts) the launch every harness makes, [`src/mocha/`](./src/mocha), [`src/vitest/`](./src/vitest), [`src/playwright/`](./src/playwright) and [`src/wdio/`](./src/wdio) the harnesses, and [`tests/e2e/mutation-bridge/`](./tests/e2e/mutation-bridge) the end-to-end proof. The [adapters README](../README.md) carries the usage of `runTests`, the module's conventions and its gotchas; the reporter a harness reads through is [reporter](../reporter/design.md), and the interface that runs the suites on every variant is [runner variants](../runner-variants/design.md).
