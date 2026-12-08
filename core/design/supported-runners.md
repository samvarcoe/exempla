# Supported Runners

## Motivation

Exempla runs inside the team's own test runner ([driver](../../adapters/driver/design.md) holds why it supports more than one). Each runner offers its own place to load plugins, and each runs that place at a different moment, in different processes. A Mocha project lists modules in `require`. A Vitest project lists plugins in `plugins`. A Playwright configuration is a module that imports what it needs. A WebdriverIO project lists services in `services`. They have nothing else in common.

Several things must happen at that place before any test file loads, and none of them can be left to the consumer:

- **The run opens.** The configuration file is found and validated, the requirements set read and the execution record opened, once, in the launching process ([configuration](./configuration.md)).
- **The driver is set.** Every process that loads a test file must hold the driver for its framework before the first `feature()` call registers anything.
- **The runner's settings are checked.** A runner whose configuration would break a guarantee Exempla rests on must refuse the run, not run it wrongly.
- **Native arguments get their types.** A spec file is typed against the [native arguments](./test-api.md#story-native-tests) of the framework that runs it, and nothing in the spec file says which framework that is.

Without an entry point per runner, the consumer writes all of this themselves: a setup file that sets the right driver in every worker, a main-process hook that opens the run, a check they would never think to write, and a cast on every native argument. Each is easy to get subtly wrong, and every mistake surfaces as a run that misbehaves rather than one that refuses. An entry point per runner does all four. One line in the runner's own configuration loads it, and the same subpath in tsconfig `types` types the native arguments.

## Story: Mocha CLI

As a team running Mocha, I want to plug Exempla into my Mocha configuration, so that my specification runs with every Mocha option, reporter and integration I already use

### Acceptance Criteria

- AC1: Wiring is `exempla/mocha` in the `require` array, and the same subpath in tsconfig `types` types the native arguments and native options as Mocha's
- AC2: The run opens in the launching process before any test file loads, in serial and in parallel
- AC3: The project's own root hooks, options and reporters are untouched by the entry point

### Specifications

| Requirement | Test |
|---|---|
| none: every acceptance scenario launches through the entry point on both Mocha runner variants | [`example.spec.ts`](../../tests/packaging/example.spec.ts), which runs the installed example through it |

## Story: Vitest

As a team running Vitest, I want to plug Exempla into my Vitest configuration, so that my specification runs on the runner my project already uses

### Acceptance Criteria

- AC1: Wiring is `exempla()` in the configuration's `plugins`, and the same subpath in tsconfig `types` types the native arguments and native options as Vitest's
- AC2: The run opens in the main process before any worker exists, in every execution mode Vitest offers
- AC3: A configuration that does not run after-hooks in registration order is refused before the run opens, naming the setting

### Notes

- AC1 and AC2 are carried by every acceptance scenario, which launches through the entry point on every Vitest variant, and by [`example.spec.ts`](../../tests/packaging/example.spec.ts), which runs the installed example through it

### Specifications

| Requirement | Test |
|---|---|
| [`supported-runners/vitest.feature`](../requirements/supported-runners/vitest.feature) | [`supported-runners/vitest.spec.ts`](../tests/acceptance/specs/supported-runners/vitest.spec.ts) |

## Story: Playwright

As a team running the Playwright test runner, I want to plug Exempla into my Playwright configuration, so that my specification runs on the runner my project already uses

### Acceptance Criteria

- AC1: Wiring is `import 'exempla/playwright'` in `playwright.config.ts`, and the same subpath in tsconfig `types` types the native arguments and native options as Playwright's
- AC2: The run opens once, in the main process, before any test file loads, in every execution mode Playwright offers; every worker joins that run
- AC3: Playwright's own settings and verdicts are untouched by the entry point: a run Playwright fails, such as one that selects no test, fails as it would without Exempla

### Specifications

| Requirement | Test |
|---|---|
| none: every acceptance scenario launches through the entry point on every Playwright variant | [`example.spec.ts`](../../tests/packaging/example.spec.ts), which runs the installed example through it |

## Story: WebdriverIO

As a test author on the WebdriverIO testrunner, I want to run my specification on it as a supported runner, so that adopting Exempla in a browser-testing project needs no second runner

### Acceptance Criteria

- AC1: Wiring is `exempla()` in the configuration's `services`, and the same subpath in tsconfig `types` types the native arguments as Mocha's; the project's own services and hooks are untouched
- AC2: The run opens once, in the launcher, before any worker exists, in every execution mode the testrunner offers; every worker joins that run
- AC3: The testrunner is claimed in the support matrix on the same terms as every other runner, exercised against a packed release before it ships
- AC4: A configuration that runs its tests on a framework other than Mocha is refused before the run opens, naming the setting

### Notes

- The testrunner runs Mocha in each worker, so Exempla's WebdriverIO driver registers on the testrunner's own Mocha rather than the consumer's, and reads the soft assertions the testrunner holds.
- Every test file runs in a worker of its own, so a binding validation abort is file-wide, as on a parallel Mocha run. The testrunner still runs what a file registered before it threw, so core skips every test of a file whose binding failed.
- A defective configuration or requirements set fails the launcher before any spec file loads, so it records no binding failure.
- AC1 to AC3 are carried by every acceptance scenario, which launches through the entry point on both WebdriverIO variants, and by the release jobs, which run the installed example through [`example.spec.ts`](../../tests/packaging/example.spec.ts) on every cell of its row in the support matrix.

### Specifications

| Requirement | Test |
|---|---|
| [`supported-runners/webdriverio.feature`](../requirements/supported-runners/webdriverio.feature) | [`supported-runners/webdriverio.spec.ts`](../tests/acceptance/specs/supported-runners/webdriverio.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Entry point loaded by the runner's configuration | Each runner has an entry point, `exempla/<runner>`, which the runner loads where it loads plugins; the configuration file and spec files import the bare `exempla` | The runner is fixed by the command the consumer runs, and the runner's own configuration is the one file it always loads first. Each runner's peer dependency stays behind its subpath. Rejected: a runner named as a string in the configuration file, a runtime value that cannot type the native arguments. Rejected: an import of the entry point in every spec file, which makes a change of runner touch every file |
| Native types through a registry | The bare `exempla` entry point declares a registry, and each runner's entry point adds its framework's native argument and option types | This repository builds every entry point in one program, so two active entry points must compile together. Mocha's and Vitest's contexts both declare `skip` with different types, so one type extended by each entry point fails with TS2320, where a registry merges. Cost: a program with several entry points active compiles against their union, in which every native argument after the first is optional |
| Entry point types activated from tsconfig `types` | The consumer names the entry point's subpath in tsconfig `types` | A static type cannot follow a runtime binding, and no one statement can declare the entry point in both spaces, since Mocha loads it from a JSON file. `types` applies to the whole program, whichever files are in it. Rejected: a side-effect import of the subpath in one file, the same mechanism with nothing saying which file. Cost: two lines name the entry point, and changing one alone compiles against the wrong native types |
| After-hooks in registration order are a runner requirement | Vitest AC3: a runner set to another order is refused | The driver's test-ended hook relies on first-registered-runs-first: under a stacked after-chain, a later hook could run ahead of it and act on a test whose end is unrecorded ([driver](../../adapters/driver/design.md)). Rejected: adapting to the framework's order, which keeps two behaviour modes alive and doubles conformance. Cost: the project's own after-hooks run in registration order too |
| Hook order is the project's to set | The Vitest plugin refuses a configuration without `sequence.hooks: 'list'` and never sets it | Setting it would silently change a runner default, so the project's own after-hooks would run unlike Vitest's documentation with nothing in the project to say why. Rejected: the plugin setting `list` when the project leaves it unset. Cost: wiring the runner is the entry point plus one setting, which *Configuration by convention* AC4 allows |
| A foreign runner is not detected | An entry point loaded by the wrong runner, or in the wrong place, fails at the first `feature()` with the no-run error | The module loads but the runner never runs its hook, so the run never opens and the existing check fires, naming the entry point. The troubleshooting page covers the symptom. Rejected: each entry point declaring its runner to core so the error can name it, machinery for a rare mistake |
| The Mocha entry point is a root hook plugin | `exempla/mocha` exports `mochaHooks`, whose async function opens the run | Mocha awaits nothing a required module does except a root hook plugin's function, which it runs before any test file loads. Root hook plugins compose, so the project's own hooks are untouched. Rejected: a `mochaGlobalSetup` export, which runs after the test files load. Rejected: a top-level `await` in the module, which Mocha can then only `import()`, after a failed `require()` in every process |
| The Vitest entry point exports a plugin factory | `plugins: [exempla()]`; the plugin adds its own module as a setup file | Plugins are where Vitest projects put tools, and naming its own setup file keeps the wiring to one line. Rejected: a `globalSetup` module beside a `setupFiles` module, two lines naming two modules. Rejected: a plugin object rather than a factory, against the ecosystem's convention |
| The Playwright entry point is imported by the configuration | `exempla/playwright` sets the driver as it loads, and opens the run when no run has reached the process | Playwright has no place to load plugins, and its configuration is the one module every process loads before any test file, the main process first, so the main process opens the run and each worker inherits it. Cost: setup the run must open under is imported above the entry point |
| A scope is entered once per worker | When Playwright runs a scope's scenarios in several workers, its before hooks and the spans in them run in each, and each run is on the record | How often a hook runs is the framework's to decide; the record states what ran, as it does for a file loaded once per process (Complete Record AC3). Rejected: coordinating one run of each scope across workers, which overrides the framework and needs the coordination writers never do. Cost: a fully parallel report can show one setup span several times |
| A run Playwright fails stays failed | Playwright AC3: a tag expression selecting no scenario fails the run with Playwright's `No tests found` | Exempla never overrides how a runner concludes its own run, as with Vitest's hook order; `--pass-with-no-tests` is the project's to pass. Rejected: registering a placeholder so no run is empty, a test on the runner that no scenario backs. Cost: one tag expression passes on Mocha and Vitest and fails on Playwright |
| The WebdriverIO entry point is a launcher service | `services: [exempla()]`; the service opens the run in `onPrepare` | The testrunner loads plugins as services, and `onPrepare` runs once in the launcher before any worker starts, so every worker inherits the run. A failure there stops the run before any spec file loads. Rejected: opening the run as the configuration loads, as on Playwright, which also runs on commands that start no test. Rejected: `mochaOpts.require`, which loads in workers only, after the launcher has scheduled every file |

## Out of Scope

- **Per-scenario registration options**, such as a timeout on Vitest, where the framework fixes them at registration: [native tests](./test-api.md#story-native-tests)
- **A baseline for the driver design's AC2**: proving the runner's verdicts match the same run without Exempla, a feature of its own
- **WebdriverIO runs across several capabilities**: each capability executes every scenario again, a mix of executions no scenario claims yet
- **Vitest configurations with several `projects`**: Vitest runs a plugin's `configureVitest` once per project, so each would open the run again; the plugin claims a configuration with one project

## Source

[`core/src/entry-points/mocha.ts`](../src/entry-points/mocha.ts), [`core/src/entry-points/vitest.ts`](../src/entry-points/vitest.ts), [`core/src/entry-points/playwright.ts`](../src/entry-points/playwright.ts) and [`core/src/entry-points/wdio.ts`](../src/entry-points/wdio.ts) are the entry points; the `NativeTypes` registry, `NativeArguments` and `NativeOptions` are in [`core/src/types.ts`](../src/types.ts), each derived from the framework's own test type in its driver. Each runner's example project is under [`examples/`](../../examples/).
