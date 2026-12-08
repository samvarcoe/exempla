# Support processes other than a test run, one use case at a time

*Raised 2026-10-28, from a survey of every runner while designing a fix for listing, which emptied the record. It absorbs the Vitest watch mode defect. Cleave a use case off into an issue of its own when it is ready for design.*

## Problem

Exempla supports one kind of process: an invocation of the runner's test command, `mocha`, `vitest run`, `playwright test` or `wdio run` ([one run per process](../../docs/reference/configuration.md#one-run-per-process)). Every other process that loads the runner's configuration opens a run as a test run does, or keeps one open across reruns. It can then empty the execution record or append to it.

Verified on Mocha 11.7.6 and 10.3.0, Vitest 5.0.2, Playwright 1.63.0 and WebdriverIO 9.32.0, the processes split three ways.

**A process that runs no test opens a run, and empties the record.**

| Runner | Processes |
|---|---|
| Playwright | `test --list`, `clear-cache`, `merge-reports -c`, the test server's start-up, so opening a project in the VS Code extension |
| Mocha | `--dry-run`, serial or parallel, including `dry-run: true` in `.mocharc` |
| Vitest | `list`, `--mergeReports`, `--standalone`, `--listTags`, `--clearCache`, `--typecheck.only`, `bench`, `createVitest()` from the Node API, and the VS Code extension's discovery and collection, so opening or editing a test file |
| WebdriverIO | `mochaOpts.dryRun`, on the command line or in the configuration |

**One long-lived process hosts several runs under one opening.**

| Runner | Processes | Effect |
|---|---|---|
| Playwright | The test server behind every VS Code run, `--ui`, watch mode, `run-test-mcp-server` | Every run and listing appends under the first `run` event |
| Vitest | Watch mode, the extension's continuous run | Every rerun appends. Editing `vitest.config.ts` restarts and reopens |
| WebdriverIO | `--watch` | Every rerun appends, and no launcher hook sees it |
| Mocha | `--watch` | Reruns run no test, because the reload does not extend to ES modules |

Appending merges executions from separate runs: a scenario that failed, then was fixed in the session, reads `unstable`. The snapshot is the one taken at the opening, stale once a feature file changes.

**A real run that executes nothing still replaces the record.** That holds for a filter matching nothing, an empty shard, `--changed` with nothing changed, and a test file that throws as it loads. It is right: the record describes the run that happened. Any fix for the first two kinds keeps it.

## Constraints on a fix

- **No runner has a hook that fires only when tests will execute.** No launching-process hook on any runner fires exactly then:
  - Playwright's `globalSetup` fires with zero tests, and at UI and extension start-up. A reporter's `onBegin` fires under `--list`.
  - Mocha's `mochaGlobalSetup` runs under `--dry-run`.
  - Vitest's `onTestRunStart` fires for merge-reports.
  - WebdriverIO's `onWorkerStart` fires per worker, concurrently.

  The first reliable signal is a test starting in a worker. Opening the run there needs the coordination *Writers never coordinate* rejects ([execution record design](../../core/design/execution-record.md#design-decisions)). So each process kind needs its own detection, or a per-run opening.
- **Bindings arrive before any test starts.** A listing that does not open the run must also write nothing. It still stamps the run, because test files load under it and `feature()` needs one.
- **Detection signals differ.** These are clean:
  - Playwright's `--list` and its subcommand, in `process.argv`;
  - WebdriverIO's `config.mochaOpts.dryRun`, in `onPrepare`;
  - Vitest's config fields, such as `mergeReports`, in `configureVitest`.

  These need more:
  - Mocha's `.mocharc` dry run is visible only through the private `mocha/lib/cli/options`.
  - `vitest list` is visible only in `process.argv`.
  - The Node API, and the Vitest extension's discovery, are invisible at the entry point: the extension creates discovery and run processes identically.
- **Several runs per process reverses a recorded decision.** The [configuration design](../../core/design/configuration.md#out-of-scope) holds that a run is a process. Vitest's `onTestRunStart`, Playwright's test server requests, and WebdriverIO's watch reruns are the per-run moments to weigh. Whether a plugin can attach `onTestRunStart` is unverified.
- **Refusing Vitest watch mode breaks the extension.** The extension sets `watch: true` in every process, normal runs included, so a refusal keyed on `config.watch` stops it working at all.

## Neighbouring gaps

- **Editor trees.** The Mocha, Vitest and WebdriverIO extensions find tests by a static parse of `describe` and `it`, so no scenario appears in their trees. Locations are [test locations](./test-locations.md)'.
- **The Mocha Test Explorer adapter.** It loads the `require` list but never calls a root hook plugin's function. So the run never opens, and every test file throws the no-run error.
- **`vitest doctor`.** It runs the suite 15 times, each run replacing the record.

## Claims to restore

A use case that lands moves out of the configuration reference's *Unsupported processes* and the guide openings that name it.

## Done when

Each use case is cleaved off and is designed, specified and built as a feature, or is declared permanently unsupported in the configuration design's Out of Scope.
