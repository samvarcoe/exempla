# Testing

Every suite runs on Mocha, except the performance suite, which is a plain script. Core's suite, the adapters module's and the tools module's run through the runner-variant interface ([Adapters](../adapters/README.md#runner-variants)). The rest use Mocha's BDD interface.

The suites that exercise Exempla never register it with their own Mocha. Each run goes to a runner spawned as a user spawns it, so the suite's Mocha and the runner under test never meet.

This guide holds what applies across the repository: the commands, the conventions every suite follows, mutation testing, the suites under `tests/`, and the quality gates. Each module documents its own suite: [core](../core/README.md#the-acceptance-suite), [adapters](../adapters/README.md#the-suite), [utils](../utils/README.md) and [tools](../tools/README.md#the-html-reports-suite).

## Vocabulary

| Term | Meaning |
|---|---|
| Project | A run's working directory, holding the runner's configuration. Every suite that launches a runner launches it in a project ([`runTests`](../adapters/README.md#runtests)) |
| The binding check | Binding validation for the repository's own specs, done by script ([below](#the-binding-check)) |
| Activation boundary | The point at which Stryker activates a mutant in its own process ([Mutation testing](#mutation-testing)) |

## Commands

**Every test command is the path of what it runs, then the runner variant, narrowing left to right.** A module's suites start with the module: `core:tests:…`, `adapters:tests:…`, `utils:tests:…`, `tools:tests:…`. The suites under `tests/` start with `tests:`. Each segment means the same thing at the same position everywhere. So a runner variant is addressable by name, and a command that stops short runs everything below it.

```
core:tests:acceptance                  every runner, every mode
core:tests:acceptance:mocha            both modes on mocha
core:tests:acceptance:mocha:serial     one variant
```

| Command | Runs |
|---|---|
| `npm run core:tests:acceptance` | Core's acceptance tests, on every variant |
| `npm run adapters:tests:acceptance` | The adapters module's suite, on every variant ([Adapters](../adapters/README.md)) |
| `npm run tools:tests:acceptance` | The tools module's suite, on every variant. Each test opens its page on Chromium, Firefox and WebKit; `ENGINES=chromium` narrows the engines |
| `npm run utils:tests:acceptance` | The utils sub-modules' tests: the Gherkin parser, the logger and the serialiser. They launch no runner, so they have no variants |
| `npm run tests:binding` | The binding check, over every module. Filter to one module with `-- --fgrep <specs path>` |
| `npm run tests:fixture-paths` | The fixture path check. It fails listing every test file path that another in its project contains, in every module's fixtures ([Adapters](../adapters/README.md#runtests)) |
| `npm run core:tests:mutation` | Mutation tests for core, through the [mutation gate](../adapters/README.md#mutation-gate) |
| `npm run utils:tests:mutation` | Mutation tests for the Gherkin parser, the logger and the serialiser |
| `npm run adapters:tests:mutation` | Mutation tests for the evidence reporter and the driver, through the mutation gate ([Adapters](../adapters/README.md#mutation-testing)) |
| `npm run tests:performance:gated` | Performance tests on the gated variants: Exempla against its baseline, 10k tests per run |
| `npm run tests:performance` | Performance tests on every variant, or the selection `VARIANTS` names |
| `npm run tests:packaging` | Packaging tests. It builds, packs the published artefact once, and installs it into each runner's example project (`tests:packaging:artefact`). Then it drives each installed project once per variant (`tests:packaging:<runner>:<mode>`) |

The acceptance suites run every variant they select in one run, through the [runner-variant interface](../adapters/README.md#runner-variants). Each script sets the variant list and runs the suite's inner `…:run` script. So any other selection is `VARIANTS` set on that script.

The packaging suite runs one variant per invocation instead. Each script sets `VARIANT_RUNNER` and `VARIANT_MODE`, and runs the suite's inner `…:runner-variant` script.

The performance suite reads `VARIANTS` as the acceptance suites do, but runs as a plain script ([Performance tests](#performance-tests)).

## Conventions

**Convention: every suite loads its TypeScript on Node itself, with no loader in any `require` list.** Node strips types and does nothing else. That shapes the source:

- A relative import names the `.ts` file.
- A type-only import says `import type`.
- The syntax is erasable: no enums, namespaces or parameter properties.

`tsconfig.json` turns each breach into a `tsc` error (`allowImportingTsExtensions`, `verbatimModuleSyntax`, `erasableSyntaxOnly`). It rewrites the `.ts` specifiers to `.js` on emit.

The `#exempla…` and `#utils/…` aliases are the package's own `imports` field, pointing at source. So they resolve wherever the file sits under the package root.

A file that must be CommonJS is written as CommonJS, such as the evidence reporter and the mutation preload. The ES import syntax and the `export =` a `.cts` file would need are not erasable.

**Convention: every script that spawns runners runs under Node's compile cache.** Each runner is a fresh process that compiles Mocha, the Gherkin parser and core's source from scratch. So the scripts set `NODE_COMPILE_CACHE` to a directory under `.tmp/compile-cache`, and every runner after the first reuses the bytecode. That takes about a third off an acceptance run, and a quarter off a mutation run.

Node keys an entry by content and path, which decides the layout:

- The everyday runs share `suites`, which stays warm across runs.
- Each mutation script empties `mutation` as it starts. Stryker's sandbox path is new each run, so its entries never hit again.
- The Stryker configurations list the directory in `ignorePatterns`, so the sandbox copy leaves it behind.

The variable must hold an absolute path (`$PWD/...`). A runner runs in its configuration's directory, and Stryker's in its sandbox.

Node warns that coverage from cached bytecode is less precise. That concerns V8's own coverage. The instrumented coverage the bridge carries is unaffected, and a mutation run scores identically either way.

**Convention: no test relies on wall-clock time to decide the order of events.** Under load, durations stretch unevenly, so a sleep that orders two events can flip them. Every sleep also costs its full duration on every run.

| Need | Use |
|---|---|
| An exact timestamp | A Sinon clock faking `Date`, advanced with `tick()`: core's `REPORTING_CLOCK_START`, and the logger specs |
| Two async tasks in a set order | Latches (`Promise.withResolvers`): each task waits for the other's handover |
| Only "later" | One event-loop turn: `await new Promise((resolve) => setImmediate(resolve))` |
| A framework's timeout as the subject | A latch on the fixture's side, and headroom on the timeout ([Core](../core/README.md#the-acceptance-suite)). Mocha and Vitest keep their own references to the real timers, so a fake clock cannot reach them |

Real time stays only where it is the subject, in the performance suite, or where the wait is between processes, in the runner-variants suite's two-worker barrier.

---

## The binding check

**Location:** `tests/binding/`

The specs mirror their requirements by hand. Exempla cannot validate its own specification, since a suite bound through Exempla would be checked by the code under test. So the binding check does binding validation's job by script, for every module's specs:

- `core/tests/acceptance/specs` against `core/requirements/`
- each utils, adapters and tools sub-module's `<sub-module>/tests/acceptance/specs` against its own `<sub-module>/requirements/`

It collects each suite's registered structure from a Mocha `--dry-run`, with the structure reporter beside the suite's own. Every test registers and computed titles resolve, but no test or hook function executes. The check compares that structure against the feature files, parsed with the same Gherkin parser Exempla uses.

There is one spec file per feature file, at the same relative path. Within each file:

| Gherkin | Suite |
|---|---|
| `Feature:` | The file's root `describe()`, titled exactly the Feature name |
| Plain `Scenario:` | `it()` |
| `Rule:` | `describe()`, wrapping its scenarios |
| `Scenario:` with `Examples:` | `describe()` named after the scenario, with one `it()` per row, named by the row's first cell |

Order follows Mocha's reporting order: a suite's own tests run before its child suites. So tests follow feature-file order within each group: a feature's or rule's plain scenarios, then its parameterised ones.

The root suite matters beyond the check:

- Mocha merges every file into one tree, so the root suite keeps a feature's tests together in the report.
- It scopes the file's `beforeEach` and `afterEach`. On the runner-variant interface, a hook outside it attaches to the variant's suite, and runs for every test in every file.

The check runs one way, as binding validation does. Every test must sit at its feature-file position, in order, and implement its scenario exactly once. Scenarios and rows without tests are not violations.

Every test title starts with its module's specs path. So `--fgrep core/`, `--fgrep utils/`, `--fgrep adapters/` or `--fgrep tools/` runs one module's share. Collection is lazy per module: a filtered run pays only for the dry runs of the modules it matched. That is how the hooks and CI run the check beside each module's own tests.

**Gotcha: Gherkin assigns every scenario after a `Rule:` to that rule, whatever its indentation.** A scenario meant for the feature's top level must come before the first rule. Declared later, the parser places it inside the preceding rule, and so does the check.

---

## Mutation testing

Each module has a Stryker configuration of its own:

| Configuration | Mutates | Drives |
|---|---|---|
| `core/stryker.config.json` | `core/src/**/*.ts` | `core/.mocharc.json`, on every variant |
| `utils/stryker.config.json` | `utils/gherkin/src/index.ts`, `utils/logger/src/index.ts`, `utils/serialiser/src/index.ts` | The utils suite, in process |
| `adapters/stryker.config.json` | The evidence reporter and the driver ([Adapters](../adapters/README.md#mutation-testing)) | `adapters/.mocharc.json`, on every variant |

Every configuration runs Stryker's Mocha runner. It loads the suite once in its own process, and reruns the tests each mutant covers. The core and adapters runs go through the [mutation gate](../adapters/README.md#mutation-gate), which reaches the result of one Stryker run over the module's variant matrix. The utils run is Stryker's own. Reports are written to `output/mutation/`.

Every configuration breaks the run below a 100% mutation score. So there is no standing list of surviving mutants: one fails the suite until it is killed or its code is removed. The 100% break threshold is also the suite's safety net. Several failure modes below produce fast, green-looking runs whose only symptom is surviving mutants.

**Gotcha: a timeout or a run error counts as detected, so a run at 100% can still hold a mutant no test discriminates.** Stryker's Mocha runner disables the suite's own timeout, so Stryker's per-mutant timeout catches a hung test instead.

- A mutant whose status flips between timeout and survived from one run to the next is equivalent. Remove its code.
- A mutant that breaks a spec file as it loads is scored as a run error, never detected by an assertion. Where a mutant can break a suite-wide precondition at import time, resolve the precondition inside the tests. Then the failure lands in the test that owns it.

**Convention: the core and adapters configurations keep Stryker's `typescript` checker on.** Node strips types without checking them, so no mutant is type-checked on its way into a test run. Without the checker, a type-invalid mutant transpiles cleanly, and survives whenever a runtime filter silently drops its value. A value that is not a `RecordEvent`, seeded into a typed collection, is one example. The checker rejects those mutants at compile time instead, and a large share of the mutants die there without a test ever running.

### Code that runs in a child process

Core executes only in the spawned runner, and so do the adapters module's evidence reporters and drivers. So they are mutation tested through the [mutation bridge](../adapters/README.md#mutation-testing). It passes Stryker's active mutant, or the test in progress, to every process of a run, and adds the coverage they record to Stryker's namespace. What it asks of a suite is in the adapters README.

**Convention: the specs import nothing mutation tested through the bridge at value level.** Instrumented code executing in the suite's own process yields a coverage object of its own. Stryker then scores every mutant that object does not cover as uncovered, without running it. Type-only imports vanish at transpile time, so they are safe.

### The activation boundary

The activation boundary governs code Stryker mutation tests in its own process: the utils suite's, and core's acceptance report. Code mutation tested through the bridge is exempt ([Adapters](../adapters/README.md#mutation-testing)).

Stryker's Mocha runner keeps one loaded process, and its module graph, alive across mutant runs. That is safe for runtime mutants, because the instrumented helper reads the active mutant again on every call (verified against Stryker 9.6.1's instrumented output).

Module-scope expressions are the exception. They evaluate once, at load, so they decide their mutants then. Stryker classifies them from the dry run. Counters firing outside any test mark the mutant static, and Stryker kills a static mutant by rerunning the environment with it active from the start.

A mutated module that first loads *during* a test has its load-time mutants attributed to that test, and replayed against the cached module. So they survive spuriously. The signature is `static: false`, covered only by the first test in each spec file. Two conventions keep every load-time mutant killable:

- **Every module mutation tested in process loads before any test runs.** The spec files' own top-level imports are the guard, since Mocha loads spec files after activation.
- **A `require` file imports nothing mutated, in every suite.** Anything it imports loads at runner start, before activation, so its load-time mutants can never be killed. What each `require` list may hold is in [Adapters](../adapters/README.md#mutation-testing).

**Convention: write platform-sensitive code in terms of platform tokens.** The mutation suites run on the development platform, macOS or Linux. So every mutant of code that is live only on another OS survives. A Windows-only literal (`.replaceAll('\\', '/')`) and a `process.platform` branch are both no-ops here. `toPosix` in `core/src/stream.ts` splits on `path.sep` instead, so the transform runs non-vacuously on every platform and its mutants die locally. No CI leg runs on Windows yet ([Windows support](../backlog/issues/windows-support.md)).

**Gotcha: Stryker copies the working tree as it starts, `dist` and `.tmp` included.** A build or packaging run in flight at that moment removes files mid-copy. The run then dies with `ENOENT` before instrumenting anything. Run the mutation suites on a quiet tree.

**Gotcha: each mutant run spawns a runner per test, beside the TypeScript checker's processes.** On a machine with under 8 GB free, core's run at Stryker's default concurrency has been stopped for memory. The gate passes no options to Stryker, so lower the concurrency on a [direct run](../adapters/README.md#mutation-gate). `VARIANTS=mocha,vitest npm run core:tests:mutation:direct -- --concurrency 4` completes in about thirty minutes on a ten-core laptop.

---

## Performance tests

**Location:** `tests/performance/`

The suite measures Exempla's overhead against a **baseline**: the same load on its runner, without Exempla. It fails when a gated variant's runtime ratio, Exempla's time over the baseline's, drifts more than a set percentage either side of its recorded expectation. A variant with no expectation is measured and reported, never gated.

The expectations and the tolerance are constants in `performance.ts`. The commit that changes one carries its measurement. Why the suite takes this shape is in the [design doc](./performance/design.md).

The expectations are calibrated on the reference machine:

| Machine | Chip | Memory | OS | Node |
|---|---|---|---|---|
| MacBook Pro (Mac14,9) | Apple M2 Pro, 6 performance and 4 efficiency cores | 32 GB | macOS 26.5 (darwin 25.5.0) | 24.14.0 |

The results print the machine they ran on, beside the absolute times and Exempla's cost per test.

| Parameter | Default | Purpose |
|---|---|---|
| `VARIANTS` | Every variant of every runner | The variants measured, in the acceptance suites' syntax |
| `PERF_ITERATIONS` | 3 | Measured rounds |
| `PERF_FILES` | 100 | Load scale, over the fixed 100-test template. The expectations are calibrated at 100 |

### How a run works

- **The templates.** `fixtures/` holds hand-built runnable templates of 100 registered tests each, across every status. The Exempla feature and spec pair (`fixtures/exempla/`) runs on every runner, registering its hooks through the harness. Each runner has a structurally matched baseline of its own (`fixtures/baseline/<runner>/`).
- **The load.** At run time the suite stamps the templates into copies under `.tmp/performance/`. The feature name and the `feature()` path are the only substitutions.
- **Validation.** Both templates run once, for validation, before anything is timed. The baseline runs as it stands. The Exempla project declares only the load's trees, so its template runs as the load's first copy.
- **The projects.** Each template directory is its side's measured project, holding the configuration a consumer writes for each runner. So the baseline loads neither the setup nor Exempla's entry point.
- **Rounds.** One untimed warm-up round is discarded. Each measured round runs each variant's two sides once, and the rounds interleave the variants. Each variant's pair of runs interleaves the two sides.
- **A measured run** is one `runTests` call under the suite's stopwatch, in its side's project. Every run's evidence must carry the exact expected counts for the runner, scaled by the file count.
- **Liveness.** The suite wraps each call in its own liveness guard. The guard fails the suite, but cannot end a runner it does not hold.

The generated copies live under `.tmp`, a dot-folder that `tsc`, ESLint and git all skip. The `#exempla` import still resolves there, because the package's `imports` field reaches every file under the package root. The Exempla template's relative import resolves too, because the copies sit at the template's depth below the root. The load's spec files are named to `runTests`, and their feature files bound, relative to the side's project.

The suite never asserts on a measured run's statuses or exit codes, since the load contains deliberate failures. It checks only the counts.

**Convention: the Exempla template and the baselines move together.** A template edit must keep the per-file evidence identical on each runner:

| Runner | Passed | Skipped | Failed | The broken rule's tests |
|---|---|---|---|---|
| Mocha and WebdriverIO | 54 | 18 | 18 | Left with no verdict |
| Vitest and Playwright | 54 | 19 | 27 | Every test failed by its hook, except its placeholder |

New work on the Exempla side maps to its nearest *runnable* native shape in every baseline:

- Each log is a console write.
- A span has no counterpart. The console writes for the logs inside it sit in an async function, which the baseline site awaits as the Exempla site awaits its span. So a failure is thrown after awaited work on both sides. Vitest 5.0.2 spends about 3ms more on a failure thrown beneath its own frames, so a baseline that throws synchronously bills Vitest's error handling to the ratio.
- A runtime skip is `this.skip()`, `context.skip()` or `testInfo.skip()`, never an `it` with no callback. A test Mocha marks pending at registration skips its hooks, which under-charges the baseline: about 19 percentage points of phantom overhead on Mocha.

**Gotcha: the Vitest and Playwright sides find the load from the repository root.** The generated copies sit under `.tmp`, outside each side's project. Both runners discover test files only beneath a root of their own. So each `vitest.config.ts` sets `dir` to the repository root, and includes its side's spec files by path from there. Each `playwright.config.ts` sets `testDir` there, and matches them by absolute path.

**Gotcha: the launch is measured.** A change to how a side's runner is launched, its flags or its project's configuration, moves the expectations with Exempla unchanged. Recalibrate in the same change.

**Gotcha: Playwright cannot run the load at the default scale.** Playwright replaces its worker after every failed test (1.63.0), so at 100 files each Playwright side outlasts the liveness timeout. Measure Playwright with `PERF_FILES=5` or so. No Playwright variant is gated ([issue](../backlog/issues/playwright-performance-gate.md)).

**Gotcha: one failure of the performance gate can be noise.** On the reference machine in everyday use, a gated variant's mean wanders by a few percent between invocations, in spells the load average does not predict. Before treating a failure as a regression, run `npm run tests:performance:gated` again. A regression fails both runs.

**Gotcha: the result holds on the reference machine only.** Exempla's work scales differently across hardware from the costs both sides share. So on any other machine, or after a Node or OS upgrade on this one, the performance gate fails with Exempla unchanged. Elsewhere, read the table and ignore the pass or fail. A new reference machine recalibrates every expectation, and updates the table above, in one commit.

**Gotcha: exploratory scales fail the performance gate.** Below 100 files, fixed per-process costs inflate the ratio. Read the printed table, and ignore the pass or fail.

---

## Packaging tests

**Location:** `tests/packaging/`

Every other suite imports Exempla from `core/src/`. So nothing exercises the published artefact until a consumer installs a release. These seams go untested otherwise:

- the `exports` map
- the `#utils/gherkin`, `#utils/logger` and `#utils/serialiser` resolution in `dist`
- ESM-only packaging
- the `files` allowlist
- the shipped type declarations

Two suites close them, sharing one installation per runner (`install.ts`). The tarball is packed once from `dist`. It is installed, with the runner's peer toolchain, into a copy of each runner's project, [`examples/<runner>/`](../examples/), under `.tmp/packaging/<runner>/`. It installs from the local tarball, so it needs no registry authentication. The Playwright installation also installs Chromium, at the build its Playwright version pins.

- **The artefact suite** (`artefact.spec.ts`, `tests:packaging:artefact`) runs once. It asserts the file manifest from `npm pack --dry-run --json`. The runtime, the type declarations, every entry point and its driver, the compiled utils sub-modules and HTML report, and the core, utils, driver and HTML report sources ship. Test code, the adapters module beyond the driver, and repository-only files do not. It checks that the example projects' feature files, Exempla configuration, setup and report script are identical across all four. It installs the tarball fresh into each project, type-checks each against the shipped declarations under `nodenext` resolution, once per version, and lints each under its own configuration.
- **The example suite** (`example.spec.ts`, `tests:packaging:<runner>:<mode>`) runs one variant per invocation, on the project of the runner the environment names. So the spec never names a runner or a mode. Each run launches one of the installed project's own scripts, `npm test` or `npm run test:broken`, as a consumer would, with the variant's flags from [`modeArguments`](../adapters/README.md#runtests) appended. The consumer's own pinned runner executes it, over the project's runner configuration as it ships. The suite reads the run's exit code and its record, not the harness's evidence. The run is read back through `acceptanceReport`, loaded from the installed package. That is the one place the shipped reader runs over a shipped run's record. After the default and broken runs, the project's `npm run report` renders the HTML report through the installed `exempla/html-report`, and the suite checks the page names the run's status and each feature.

| Run configuration | Drives | Pins |
|---|---|---|
| Default (`npm test`) | The working version | Exit 0, with the run, each feature and each rule `passed`. One status per scenario, all `passed` except the declared skip and the unimplemented scenario. Also the run's metadata and paths, the Gherkin content the parser in `dist` read, the logs the logger in `dist` attributed, and every span, nested as the tests nest them and on the entry that handed it out |
| Broken (`npm run test:broken`) | The broken version, through each runner's own switch | A non-zero exit, with the run `failed`. Every broken status: `failed`, `blocked` and `inconclusive` beside the unaffected `passed`. The lockout errors carry the stated expectation and both texts, and the failing rule hook's error is on its span's entry |
| `TAGS='not @email'` | The example's tag passthrough | Exit 0, with the run `passed`. The excluded rule has no entry, and the expression is on the report |

Each runner's version comes from an environment variable. Each takes any npm version spec, and unset installs the latest:

| Variable | Pins |
|---|---|
| `MOCHA_VERSION` | Mocha, with `TYPES_MOCHA_VERSION` for its `@types/mocha` |
| `VITEST_VERSION` | Vitest |
| `PLAYWRIGHT_VERSION` | Playwright |
| `WDIO_VERSION` | Every `@wdio` package the project installs |

CI's runner axes set them. Locally they reproduce a cell of the support matrix: `MOCHA_VERSION=10.3.0 TYPES_MOCHA_VERSION=10.0.0 npm run tests:packaging`, or `WDIO_VERSION=9.33.1 npm run tests:packaging`.

**Gotcha: a variant run on its own reuses the installation the artefact suite left.** It installs only when there is none. So after a source change, run `tests:packaging:artefact`, or the umbrella, which builds first, before a lone variant. Otherwise it drives a stale tarball.

### The example contract

The [`examples/`](../examples/) projects are both the consumers this suite drives and the runnable demonstration the documentation points readers to. Their shape and scope are design decisions, recorded in [their design doc](../examples/design.md). These conventions keep the example, its assertions and the documentation in step:

- **The example and its assertions move as one change.** The example suite pins one acceptance report across all three run configurations, on every runner's project and every variant: one status per scenario, the entry names, the span labels and the log messages. So any example edit lands in every runner's project, together with the matching assertion updates.
- **The specification is shared verbatim.** The artefact suite checks `requirements/`, `exempla.config.ts`, `setup.ts` and `report.ts` identical across all four projects, so an edit to one copy is made to all of them.
- **Each pair's `src/` is kept in step by hand.** Mocha and Vitest hold the same `src/`, and so do Playwright and WebdriverIO. All four hold the same `mail-catcher.ts` in each version. No check compares the copies, and the status pins catch any drift in what they do.

  Each project's specs are its own, and bind the same scenarios with the same hooks and spans. A scenario's test is kept in step across them by hand.
- **The two versions differ only by their faults.** `src/broken/` is `src/working/` with the off-by-one lockout and a mail catcher that cannot start. Any other difference changes a status the broken run pins.
- **Every test takes a system of its own.** Under `vitest:concurrent` a file's tests interleave, and under every parallel mode files share nothing. So a new test builds its library instance or opens its page through the Background function, and reads mail from an inbox of its own. State shared between tests lets one test's work land between another's action and its assertion.
- **The README's example pair is quoted from the Mocha project.** An edit to `examples/mocha/requirements/user-registration.feature` or `examples/mocha/tests/user-registration.spec.ts` is an edit to the README's example blocks. Update them in the same change.
- **Drive the example through these suites, not the registry.** `npm run tests:packaging` packs the working tree, and installs the tarball into `.tmp/packaging/<runner>/`. A direct `npm install` inside `examples/<runner>/` takes the published `exempla` from npm. So it runs the last release, and never a change made here.

---

## Quality gates

Quality is enforced at four points: pre-commit, pre-push, CI and release.

**Pre-commit** (`.husky/pre-commit`) runs the fast checks of each change's correctness:

- the type check and lint-staged
- the fixture path check
- each module's acceptance suite, on the [variant matrix's head](../adapters/README.md#runner-variants) alone: one variant per runner, each in a different concurrency strategy
- the mutation gate's own suite
- each module's share of the binding check

It is deliberately light, so that frequent, well-structured local commits are not deterred.

**Pre-push** (`.husky/pre-push`) runs the slower quality gates: the core, utils and adapters mutation runs, and the mutation bridge's end-to-end proof. They validate test quality, not the correctness of an individual commit. So they run once before work leaves the machine, not on every commit. Mutation tests run faster locally than on underpowered CI runners, and catch issues while the context is fresh. A test list a gated run rewrote is noted, never failed on. Commit it to the branch you pushed, so it merges with the change that rewrote it ([Adapters](../adapters/README.md#mutation-gate)).

The [performance gate](#performance-tests) is disabled, so no hook or workflow runs it. It fails unchanged code too often to block a push ([issue](../backlog/issues/performance-gate-reliability.md)). Run `npm run tests:performance:gated` by hand on the reference machine, and read the table.

**Convention: a hook step runs only when the change touches the suite's inputs.** The paths that trigger a step are its suite's inputs: what it imports, the paths its harness resolves, and the configurations it reads. A comment names any input whose place there is not self-evident. A missing input lets a breaking change through unchecked. An extra one runs a suite that cannot fail on the change. So a suite that gains an input gains its trigger path in the same change.

| | Pre-commit | Pre-push |
|---|---|---|
| Change set | The staged files | Each pushed ref's commits since its remote ref. Or since it forked from `origin/main`, when the remote ref is new or was rewritten |
| Matched by the test suites | The change set, less `*.md` files and module `requirements/`, which only the binding check reads. Fixture feature files stay | The same |
| Matched by the binding check | The whole change set | Not run |
| Every step runs | `package-lock.json` or `tsconfig.json` changed, or `package.json` beyond its `scripts`, since each reaches every suite. A script is tested as it changes | The same, or a new or rewritten ref has no fork point from `origin/main` |

- Renames list both paths, so a file moved out of a suite's inputs still runs it.
- A change to `eslint.config.js` lints the whole repository at commit, where lint-staged reaches only the staged files.
- A push made with `--no-verify` is still the next push's baseline. So what it skipped is left to CI and release.

**CI** (`.github/workflows/ci.yml`) runs on every pull request. It runs the fast subset, so pull request feedback is quick:

- static checks: the type check, lint and the fixture path check
- every module's acceptance suite, on the whole variant matrix: no hook runs the variants beyond the head
- the binding check
- packaging, on a thin slice of the support matrix

A closing job, `passed`, succeeds only when every one of them did. It is the one status check the branch ruleset on `main` requires, because the matrix jobs' names change with the matrix.

The slow mutation suites stay out of the pull request loop, and run at release instead.

**Release** (`.github/workflows/release.yml`) runs every suite CI runs, plus mutation, with packaging widened to the full support matrix. This is the definitive last gate. Something can slip past the local checks, such as a dependency update or a `--no-verify` push, and release catches it.

A `publish` job, gated on all of them, releases the version `package.json` declares:

- It refuses a version whose tag already exists, so a release starts with a version bump merged through a pull request.
- It publishes to npm through trusted publishing, so no npm token is stored.
- It pushes the `v<version>` tag, and creates the GitHub release with generated notes.

The workflow never commits to `main`. Its `dry-run` input is on by default: every gate runs, the publish step runs `npm publish --dry-run`, and the tag and the GitHub release are skipped. Untick it for a real release.

**Outside pull requests** are closed by `.github/workflows/close-outside-prs.yml`, with a message that the project does not accept outside contributions.

### Workflow layout

Each test type is its own reusable workflow (`workflow_call`). So `ci.yml` and `release.yml` compose them, rather than duplicating steps:

| Workflow | Suite | Jobs |
|---|---|---|
| `static.yml` | Lint, the type check and the fixture path check | One per check: `lint`, `types`, `fixture paths` |
| `test-acceptance.yml` | The acceptance tests, and the module's share of the binding check | One per module and variant, and `utils` |
| `test-packaging.yml` | The packaging tests | One per runner and support matrix cell: OS, Node and the runner's version |
| `test-mutation.yml` | The mutation tests, the mutation bridge's proof and the gate's own suite | One per run: `core`, `utils`, `adapters`, `mutation bridge`, `mutation gate` |

- **Manual runs.** Every reusable workflow also declares `workflow_dispatch`, so each suite can be run on demand from the Actions tab, against any branch. The workflow file must be on the default branch for it to appear there.
- **Independent jobs.** Every multi-part workflow splits its work across a job matrix with `fail-fast: false`. So each part runs and reports even when a sibling fails. The part names the job, giving labels like `static / lint`, `mutation / core`, and `packaging / macos · node 24.22.1 · mocha 10`.
- **Shared setup.** The composite action `.github/actions/setup` holds `setup-node`, with npm caching, and `npm ci`. So the prelude lives in one place. It takes a `node-version` input, defaulting to `24`.
- **Node floor.** The Node axis includes `24.22.1`, so the packaging suite drives the shipped artefact on the declared `engines` floor as well as the latest release of that line. Why the floor sits there is in the [support matrix](packaging/design.md#design-decisions).

### The support matrix

`test-packaging.yml` runs one job matrix per runner. Each job builds, runs the artefact suite, and then runs every variant of its runner. A `full-matrix` input chooses the cells:

| | `full-matrix: false` | `full-matrix: true` |
|---|---|---|
| Used by | CI, as the `workflow_call` default | `release.yml`, and the `workflow_dispatch` default |
| OS | ubuntu | ubuntu, macos |
| Node | 24 | 24.22.1, 24 |
| Mocha | 11 | 10.3.0, 10, 11.0.0, 11 |
| Vitest | 5 | 5.0.1, 5 |
| Playwright | 1 | 1.63.0, 1 |
| WebdriverIO | 9.33.1 | 9.33.1 |

Each cell sets its runner's version variable, for the suite's consumer install. The cells at Mocha's floors, 10.3.0 and 11.0.0, also set `TYPES_MOCHA_VERSION`, to pin the `@types/mocha` peer floor. The support matrix and its slice are design decisions, recorded in the [packaging design](packaging/design.md).

**Gotcha: `@9` of a WebdriverIO package can resolve below 9.33.1** (npm 11.21.3; npm 11.19.1 resolves 9.33.1). 9.33.1 was published after 10.0.0. That npm gives `@wdio/cli@9` as 9.32.0 and `@wdio/globals@^9.0.0` as 9.31.3, which wants `expect-webdriverio` 6 and so fails the install with `ERESOLVE`. So WebdriverIO's cells name 9.33.1 exactly, the example's ranges all start there, and the guide's install command pins `^9.33.1`. While 9.33.1 is the only supported release, its floor cell is also its latest.

**Gotcha: Vitest 5.0.0's own declarations fail to compile without `skipLibCheck`** (5.0.0). So Vitest's floor is 5.0.1, and moving it lower means the example's type-check stops covering every library's declarations.

**Gotcha: WebdriverIO 9.32.0's workers die on GitHub's Ubuntu 26.04 runners** (9.32.0, xvfb 21.1.22). With no `DISPLAY`, the local runner starts each worker through `xvfb-run`. That `xvfb-run` closes fd 3, where Node places the worker's IPC channel, so the worker's first message fails with `write EINVAL`. WebdriverIO 9.33.1 moves the channel past fd 3, and its CLI and local runner have no 9.33.0. So WebdriverIO's floor is 9.33.1, and nothing earlier runs in CI.

The Mocha 10 legs matter beyond their cell: they are the repository's only exercise of that major.
