# Tell a scenario a narrowed run passed over from one it lost

*Raised 2026-10-22 in the design of [unbound scenarios](../../core/design/test-api.md#story-scenarios-without-a-test).*

## Problem

A run narrowed inside a test file it loads leaves the scenarios it passes over bound and unanswered. A title filter, `.only`, `--bail`, or a shard that splits a file each does this. Every scenario passed over reads `inconclusive`, which outranks `passed`, so the report of a run that went exactly as intended reads red.

A run narrowed by test file has no such problem. A feature whose test file it did not load reads `unbound`, which is true of it.

## Contract at stake

"Every status names a distinct state of the claim" ([One Answer per Scenario](../../core/design/acceptance-report.md#story-one-answer-per-scenario) AC2). `inconclusive` pools a scenario the runner was told not to run with one whose answer was lost, such as a test stopped by a failing hook. A reader cannot tell a deliberate narrowing from a broken run, while the runner passes the run as intended ([the status and the exit code](../../docs/reference/acceptance-report.md#the-status-and-the-exit-code)).

## Questions for the design phase

- Whether the record can observe that the framework deselected a test, on every runner. *The report takes no scope* rejects reading the runner's file filter, which no runner exposes uniformly; a test the framework never starts may be observable another way.
- What a deselected scenario reads: a status of its own, or `inconclusive` with the distinction carried elsewhere on the entry.
- How it meets [focus tag](./focus-tag.md), which would give a developer a tag-based way to run one scenario, and [demonstrated coverage](./demonstrated-coverage.md), which a narrowed run would feed.

## Spike first

The gap is a title filter or `.only`. Two other narrowings read `inconclusive` for reasons already accounted for:

- **`--bail`** fails the run on the runner, so `inconclusive` for the scenarios it skipped agrees with the verdict.
- **A shard that splits a test file** leaves each shard's report holding only its part, which is the out-of-scope *merging shard reports*.

Two routes, each to be checked on every runner variant:

- **Observe the deselection.** Record that the framework chose not to run a test, on every runner. Unverified leads: Vitest may expose task modes to a `beforeAll`; Mocha removes `.only` exclusions from the suite tree before the run, but holds its grep in private state; Playwright filters in the main process, and each worker sees only its share.
- **Observe the stop.** Read a bound test that never started as a status that does not outrank `passed`, unless the record shows what stopped it, such as a failing hook. The framework's skip in a hook leaves no evidence, so it would drift from its `inconclusive` reading (*A test stopped before its function ran is `inconclusive`*).

## Done when

It is designed, specified and built as a feature, or is rejected with a reason recorded in the [acceptance report design](../../core/design/acceptance-report.md).
