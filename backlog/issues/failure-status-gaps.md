# Failure phases with no acceptance-report scenario

*Found 2026-10-06 while adding "Where a failure lands" to `docs/reference/acceptance-report.md`. The reference table holds only the rows a scenario pins; these are the rest.*

Each runner guide's *When something fails* section says what a failure in each phase reads as, but no feature file in `core/requirements/acceptance-report/` pins the status for these:

| Phase that fails | Reads, per the guides or the code | Nearest scenario today |
|---|---|---|
| A spec file throwing as it loads, before `specification()` | `unbound`: the feature has no `binding` event | *Scenario in a file no loaded test file binds* pins the mechanism, not this cause |
| A spec file throwing at top level after `specification()` | probably `inconclusive` on Mocha, since the suite callbacks have run; not verified | none |
| A suite callback throwing something other than a validation failure | `inconclusive`: `runCallback` turns any throw into the `binding` event's `failure` | none, not even on the record |
| An after-all hook throwing | every scenario keeps the status its executions decided | the record only (`execution.feature`); the rule is in `one-answer-per-scenario.feature`'s Notes |
| The other scenarios of a suite after an `afterEach` hook fails, on a runner that abandons the suite (Mocha) | `inconclusive`, no execution | none: every fixture has one scenario |
| A process dying before it reaches a scenario | `inconclusive` where a test binds the scenario, `unbound` where none does, since the `binding` event precedes the death; not verified | *Process dying during the scenario* pins only the scenario the process dies in |

## Failures before the feature is known

A failure that stops a test file before its feature is known leaves no `binding` event, so the feature it meant to bind reads `unbound`, as if no test file existed. Only the runner's exit code shows it, and that code also goes non-zero on any failing test. So a run with failing tests cannot be read for coverage without checking the runner's output for load errors.

Two of these failures are Exempla's own refusals, raised in `specification()` with the test file in hand:

- a feature file path that names no file
- a feature file outside the requirements set

Recording each as a run-level event carrying the test file and the error would put them on the report. A test file throwing on import before `specification()`, and a worker dying before it loads a file, would still show only in the exit code. The change narrows the gap without closing it.

## Next

In the feature files: decide which of these the acceptance report should claim, add the scenarios, then add their rows to the reference's table. The run-level refusal event starts from a design document, since it adds a record kind.
