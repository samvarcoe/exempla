# Configuration

## Motivation

Exempla's behaviour is shaped by run-level options: the requirements set, the tag expression and the execution record. Each option's meaning belongs to its own feature ([requirements set](./binding-validation.md#story-requirements-checked-before-any-test-runs), [tag filtering](./tag-filtering.md), [execution record](./execution-record.md)). This feature owns what every option shares: where options are set, when they are validated, and how every process of a run comes to hold the same ones.

A run's results are only trustworthy if they reflect one known configuration. A report that mixes results from two tag expressions is not a record of a run. So the configuration must be fixed once per run, validated before any test file loads, and shared by every process the runner launches.

Without this feature, the project has to guarantee that itself. It must load its options in the runner's main process before any worker exists, then pass them to every worker. No runner offers a query for "am I the main process", so that code has to recognise each runner's workers. On a runner it does not recognise, a worker opens a second run and truncates the record.

What every runner offers instead is a place: where it loads plugins, whose code it runs in the main process before any test file loads anywhere. Mocha's `require` array and Vitest's `plugins` are two such places. Exempla loads there, and finds the configuration file by convention. The main-process moment is then the runner's statement rather than a guess, and the project has no wrong place to load anything.

## Story: Configuration by convention

As a tester, I want Exempla to find my configuration by convention, so that wiring Exempla into a project is one file and one line, with no wrong place to load it

### Acceptance Criteria

- AC1: A run's configuration is one file, found by name in the working directory or at the path `EXEMPLA_CONFIG` names
- AC2: A run with no configuration file fails before any test executes, naming where it looked; an explicit path that names no file fails the same way and never falls back to the conventional names
- AC3: A configuration file that does not export a configuration fails before any test executes, naming the file
- AC4: Wiring a supported runner is one line in the runner's own configuration, plus any setting Exempla requires there, without which the run is refused; the project's hooks are untouched
- AC5: The configuration file is evaluated once per run, in the launching process, whatever the runner's execution mode

### Specifications

| Requirement | Test |
|---|---|
| [`configuration/configuration-by-convention.feature`](../requirements/configuration/configuration-by-convention.feature) | [`configuration/configuration-by-convention.spec.ts`](../tests/acceptance/specs/configuration/configuration-by-convention.spec.ts) |

## Story: Run-scoped configuration

As a tester, I want a central, run-safe place to configure Exempla, so that every result in a run reflects a single, unambiguous configuration

### Acceptance Criteria

- AC1: A run executes under exactly one configuration, fixed before any test file loads in any process
- AC2: A configuration that fails to load or validate opens no run: no test executes and no report is touched
- AC3: Configuration is validated when the run opens: an invalid option value fails before any test runs, naming the configuration file
- AC4: One configuration governs the whole run across processes: every process the runner launches for the run executes under the configuration the launching process opened, without evaluating the file again
- AC5: A run's claim ends with the run: a process launched after a completed run starts a run of its own, never joining the finished one

### Specifications

| Requirement | Test |
|---|---|
| [`configuration/run-scoped-configuration.feature`](../requirements/configuration/run-scoped-configuration.feature) | [`configuration/run-scoped-configuration.spec.ts`](../tests/acceptance/specs/configuration/run-scoped-configuration.spec.ts) |

## Story: Mandatory configuration

As a tester, I want a run that never loaded its configuration to fail at its first binding, so that a wiring mistake is a named error rather than a run that silently executes under defaults

### Acceptance Criteria

- AC1: Every run is opened before its first binding: a `feature()` call in a process with no run fails, naming Exempla's entry point. The message names no runner: the check knows none
- AC2: Which process opens the run is the runner's statement, never Exempla's inference: the runner guarantees that the plugins it loads run in the launching process, and Exempla recognises no runner's worker

### Specifications

| Requirement | Test |
|---|---|
| [`configuration/mandatory-configuration.feature`](../requirements/configuration/mandatory-configuration.feature) | [`configuration/mandatory-configuration.spec.ts`](../tests/acceptance/specs/configuration/mandatory-configuration.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Configured where the runner loads plugins | The entry point evaluates the configuration file when it loads in the launching process; the package exports no configuration call | That is the one place every runner guarantees runs in the main process before any test file loads, so the run is open before any worker exists and no runner marker is needed. Rejected: a public `configure()` call in a setup file, which some runners load in every worker, so Exempla would have to tell a launcher from a worker by runner markers |
| Found in the working directory | Configuration by convention AC1; the names and their order are in the feature file | Every path in the configuration resolves from the working directory, so the file sits beside the paths it names. Rejected: a search up the directory tree, which in a monorepo silently finds a parent package's file. Rejected: an error when several conventional files exist, where the ecosystem's convention is a priority order |
| `EXEMPLA_CONFIG` is the only override | Configuration by convention AC1 and AC2: one path, never a fallback | A fallback would hide a mistyped path behind whatever file the working directory holds. Rejected: a CLI flag, since Exempla has no CLI and the runner's flags are the runner's. Rejected: a directory form, a second resolution rule no layout has asked for |
| A plain object as the default export | `export default { ... } satisfies Configuration`, with no helper from the package | Every runner's own configuration file takes this form. The file needs no runtime import of the package, and TypeScript checking comes from the type that already ships. Rejected: a `defineConfig()` helper, a runtime export whose only behaviour is returning its argument. Rejected: a data-only format such as JSON, which cannot read the environment and needs a loader of Exempla's own |
| Evaluated by Node's own loader | The entry point imports the file with Node's own `import()`, never through the runner's module pipeline | The file names no runner, so a file Node loads unaided loads under every runner. Node strips TypeScript itself, so no loader of Exempla's own is needed. Rejected: the runner's module pipeline, under which a file could work on one runner and fail on another. Cost: Vitest's aliases and plugins do not reach the file, while Playwright's and WebdriverIO's loader hooks do, so syntax Node cannot strip loads only under those two |
| The run travels through the environment | The launching process stamps one `EXEMPLA_*` variable per option, and one for its process id | The environment is the one channel every runner passes to every process it launches, so no per-runner channel is needed. Every copy of the package in a process reads the same values. Rejected: one variable holding every option as JSON, which reads worse in a user's environment |
| A run is live while the process that opened it is | Run-scoped configuration AC5; a process joins the run it inherits only while the process that opened it is alive | An environment outlives its run. A shell that captured one would otherwise join a finished run and ignore its own configuration. The launching process owns the run, so its life bounds the run's. Rejected: telling a worker from a launcher by runner markers, which Mandatory configuration AC2 rules out. Cost: a reused process id makes a finished run's environment look live |
| The run variables are documented as internal | The configuration reference names them with no compatibility promise | Every process of a run, and anything a test spawns, can see them, so users will meet them. Rejected: leaving them undocumented, a de facto surface nobody can point to. Rejected: promising them, which freezes an internal carrier as a contract |
| Per-process setup stays with the runner | The console level, fake clocks and other per-process code go in a file the runner loads in every process, beside the entry point | The configuration file evaluates once by design, and every runner already has a per-process mechanism. Rejected: evaluating the configuration file in every process, which brings back the question of which process opens the run. Cost: a project that sets a console level keeps a one-line setup file |
| Cross-process and wiring claims are carried by the variant matrix | Configuration by convention AC4 and Run-scoped configuration AC4 | Every acceptance scenario launches through the entry point and holds on every variant, parallel ones included. So each option's own scenarios prove that a worker inherits the run, and every scenario proves the entry point. Rejected: scenarios for a worker joining the run, the entry point per runner, or the project's hooks surviving it, which restate the variant matrix |

## Out of Scope

- **Processes other than a test run.** Listing, dry runs, watch, UI and server modes, editor integrations and the runner's other commands each open a run as a test run does, or keep one open across reruns. No runner has a hook in the launching process that fires only when tests will execute, so each process kind needs its own detection or a run per rerun. Each is claimed one at a time: [processes other than a test run](../../backlog/issues/processes-other-than-a-test-run.md).
- **Programmatic runs.** A public run-boundary API, and with it several runs in one process. A run is a process.
- **The entry points.** Each runner's entry point and refusals are in [supported runners](./supported-runners.md).
- **A `consoleLevel` option.** An additive logger change, if wanted.
- **A run launched from inside a test.** The child inherits a live run, and what it does with it is unclaimed. No need has asked for a run within a run.
