# One run per spec: launch a fixture project once and assert every scenario on it

*Raised 2026-10-12, while redesigning native arguments' tests.*

## Problem

Core's acceptance suite launches a runner for almost every scenario: 191 `runTests` calls across 24 spec files, each a fresh runner process with its own startup, configuration load and record. The suite takes about three minutes on the reference machine, and every runner variant multiplies it.

## Idea

Where a spec's scenarios share one configuration, run the fixture project once per runner variant, in a `before`, and have each scenario's test assert its own part of that run: its verdict, its record entries, its trace. The spec still holds one test per scenario. Native arguments' tests partition their fixtures by runner, each validating itself, which suits a shared run, but see the mutation testing limit below.

## Limits

- **Coupling.** A crash, hang or validation abort in one fixture takes down every scenario sharing the run, and the failure must still name the scenario that caused it.
- **Scenarios that need their own run.** Different configuration, environment, tag expression, or a run that is meant to fail as a whole.
- **Isolation under parallel modes.** Scenarios sharing a run share its processes, so fixtures must not depend on running alone.
- **Mutation testing.** The [mutation gate](../../adapters/README.md#mutation-gate) records which tests kill which mutants; a shared `before` runs for any selected test, which blurs that list and may change how many launches a mutant costs. Found on native arguments' spec, which shared one run: under `perTest` coverage the bridge credits a spawned runner's coverage to the test that launched it, so the tests reading the shared run were never selected for the mutants they assert on, and one survived. A run cached across tests also outlives its mutant, since a mutation run executes the loaded suite once per mutant. The spec went back to a launch per test.

## Findings: specs that read a record in process

*Measured 2026-11-03, for the acceptance report's specs and the HTML report's.*

The acceptance report's specs, `spans.spec.ts` and `every-check-counts.spec.ts` read a record in the suite's process. A record written with the bridge off and memoised in the process escapes the mutation limit above: no mutant reaches it, and no test is credited with the writer's coverage. The rule that keeps this sound: a cached record must never be written by the code the spec mutation tests. Specs of code that runs in the spawned runner keep a launch per test.

### What reuse saves

One core run on `mocha:serial`:

| | Launches |
|---|---|
| Every `runTests` call | 489 |
| Calls from the in-process readers | 148 |
| ...of which resolve, so could be cached | 143 |
| Distinct `(project, tests, env)` among those | 107 |
| Distinct `(project, env)` among those | 26 |

- **Removing repeats saves 36 launches, about 7%.** `execution-record/default/tests/passing.spec.ts` alone runs 11 times.
- **The rest needs whole-project runs.** `spans/default`, `acceptance-report/default` and `execution-record/default` account for 64 of the 107 distinct runs.
- **The mutation run saves about 12%.** The 280 `report.ts` mutants take 1,082 of the 9,295 test executions in the last core mutation report. Stryker stops at the first kill, so each mutant runs about four tests.

### What whole-project runs cost

| Variant | One file | `execution-record/default` (58 files) | `spans/default` (42) | `acceptance-report/default` (18) |
|---|---|---|---|---|
| `mocha:parallel` | 0.19s | 0.27s | | |
| `vitest:threads` | 0.36s | 1.2s | | |
| `playwright:parallel` | 0.47s | 2.2s | | |
| `wdio:serial` | 1.3s | 33s | 25s | 11s |
| `wdio:parallel` | 1.3s | 17s | 13s | 6s |

The core suite takes 109s on `wdio:serial` and 111s on `wdio:parallel`, and the in-process readers take 50s of each.

### Obstacles to whole-project runs

- **Fixtures that end the run.** Each hot project holds some, so its whole run rejects:
  - `spans/default`: `registration-feature-span.spec.ts` and `registration-rule-span.spec.ts`
  - `acceptance-report/default`: `throws-as-it-loads.spec.ts` and `process-death.spec.ts`
  - `execution-record/default`: `excluded-with-failure.spec.ts`
- **The fake clock.** A clock fixture refuses to load without `REPORTING_CLOCK_START`, so a whole-project run runs under the clock and freezes `Date` for every other fixture in it. One clock serves a process, so on a serial variant a scenario reading a clock fixture needs that file run alone.
- **WDIO's worker per file.** WDIO's launcher starts a worker for every spec file, so a whole project costs about 0.55s per file on `wdio:serial`. Several reader specs read each hot project, and parallel Mocha spreads them across workers. A cache per process makes each worker pay for the whole project: about 320s of launches on `wdio:serial`, against about 140s today. Sharing records across the run's processes avoids it, as does running single files on WDIO.
- **No global setup under Stryker.** `@stryker-mutator/mocha-runner` 9.6.1 keeps only `rootHooks` from the `require` list and drops `mochaGlobalSetup`. So a record written in global setup is never written in a mutation run.

### Outcome

The acceptance report's specs and the HTML report's keep a launch per scenario. Removing repeats alone saves about 7% of the suite's launches and 12% of the mutation run's test executions. The larger saving needs every obstacle above handled.

## To find out

- Which specs qualify, and the saving measured on one of them across every runner variant.
- How a shared run reports a failure, so the scenario at fault is clear without reading the whole run.
- What the mutation gate's killer lists and run time do with shared runs.

## Done when

The qualifying specs are known, the saving and the cost to diagnosis and mutation testing are measured on at least one, and the shape is either adopted as a suite convention in the [testing guide](../../tests/README.md) or set aside with its reasons.
