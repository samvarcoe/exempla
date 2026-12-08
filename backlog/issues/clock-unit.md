# A `utils/clock` unit, so a consumer's fake clock never reaches the record

*Found 2026-10-07 in a project review. Before 1.0: no status or order depends on it.*

## Problem

The logger stamps every event with the live `Date.now()` (`utils/logger/src/index.ts`, `stamp`). A consumer test that fakes the clock, with `vi.useFakeTimers()` (which fakes `Date` by default) or a Sinon clock, stamps the record with fake instants for as long as the fake is installed. That reaches:

- every event's `timestamp` on the record, the run event's included if the fake is installed in the launching process;
- the acceptance report's execution `start` and `end`, and so any duration a consumer derives from them;
- feature and rule intervals;
- log entry timestamps.

Statuses and order are unaffected: neither reads a timestamp ([acceptance report reference](../../docs/reference/acceptance-report.md#intervals)).

The runners are already immune: they keep their own references to the real timers, which is why the suites use latches rather than fake clocks for runner timeouts ([Testing](../../tests/README.md)). Exempla should be immune in the same way.

## Why a load-time capture alone is not enough

Capturing `Date.now` when the logger loads would make Exempla immune, but it would also break Exempla's own tests. `core/tests/acceptance/fixtures/support/setup.ts` imports `#exempla` before installing its Sinon clock, so the capture would take the real `Date` and the fixtures' `reportingClock.tick()` would no longer reach the record. The logger's `capture` and `control-surface` specs fake `Date` the same way. Reordering every setup so the fake installs before Exempla loads depends on module load order per runner, the Vitest main process included, and is fragile.

The fixtures need a seam of their own, distinct from the global `Date` a consumer fakes.

## Proposal

A `utils/clock` unit, shaped like the logger:

- **`now()`**: the clock every Exempla module reads. It returns the installed test clock's time when one is installed, else a real `Date.now` captured when the module loads.
- **`clockControl`**: package-internal, never exported from the package root, as `loggerControl` is. It installs and removes a test clock: any object with `now()`.
- **State on the global object**, under `Symbol.for('exempla.clock')`, not in module state. A process can load more than one copy of a module (the mutation bridge's override and the fixture setup's load guard exist for this reason), and Vitest reloads modules per test file under isolation. Every copy must read the one installed clock. A consumer cannot reach the symbol by accident.
- **Scope is `now()` only.** Exempla schedules no timers today; add more when something needs it.

The logger's stamp reads `now()`. The core fixture setup and the logger specs install a standalone `{ now, tick }` clock through `clockControl` instead of faking the global `Date`, so the fixtures no longer differ from a consumer's run in that respect.

## Touches

- `utils/clock/`: `design.md`, a requirements feature, specs, all under the binding check.
- `utils/stryker.config.json`: add the unit. The real-clock capture is a module-scope expression, so the activation-boundary rules in the testing guide apply.
- `package.json`: a `#utils/clock` import alias and the `files` allowlist; the packaging artefact suite's expected manifest.
- `utils/logger/src/index.ts`: the stamp reads `now()`; `capture.spec.ts` and `control-surface.spec.ts` move to `clockControl`.
- `core/tests/acceptance/fixtures/support/setup.ts` and the fixtures reading `reportingClock`: install through `clockControl`.
- `core/requirements/`: a scenario as the regression test, on every runner variant: a test function that fakes the clock (`vi.useFakeTimers()` on Vitest, a Sinon clock on Mocha) leaves the record's timestamps real.
- Design docs: narrow the "manipulated clock" caveats to what still holds.
- `core/design/acceptance-report.md`, Out of Scope, *Aggregates and counts*: record the reasons durations are withheld, and review the decision (see Durations below).

## Durations

The acceptance report computes no duration at any level. Its design records this only as "readers compute them from the arrays", which is the consequence rather than the reason. The reasons, as discussed on 2026-10-07:

1. **The instants are not trustworthy.** A consumer's fake clock stamps the record. This issue removes that reason.
2. **A scope's duration is ambiguous.** A feature or rule interval runs from the earliest start among the executions and spans it contains to the latest end. Under parallel or sharded runs that is the elapsed wall-clock span, not time spent in the scope, and the two can differ widely. An execution's interval has no such ambiguity. This reason survives the clock unit.

When this issue lands:

- Rewrite the Out of Scope line to name the reasons. Suggested wording: "No entry carries a count, a pass rate or a duration. A scope's duration is withheld because its interval spans processes, so its length is elapsed time rather than time spent. Readers compute what they need from the arrays."
- Decide whether execution and span entries gain a duration, now that reason 1 is gone. Scope durations stay out for reason 2.
- Until it lands, the limitation note in the acceptance report reference's [Intervals](../../docs/reference/acceptance-report.md#intervals) section covers durations consumers derive themselves.

## Out of scope

- Timers, durations or any clock API beyond `now()`.

## Done when

It is designed, specified and built as a feature: the unit is specified, implemented and mutation tested, the logger stamps through it, the fixtures and logger specs no longer fake the global `Date`, the regression scenario passes on every runner variant, the limitation note is removed, and the acceptance report design names its reasons for withholding durations, with the execution-duration question decided.
