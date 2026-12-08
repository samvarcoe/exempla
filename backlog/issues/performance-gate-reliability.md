# Make the performance gate reliable enough to block a push

*Raised 2026-10-15, when the gate blocked the Playwright integration's push on unchanged code and was disabled.*

## Problem

The [performance suite](../../tests/performance/design.md) commits to surfacing a regression on the push that causes it. A gate that fails unchanged code gets bypassed, and then it guards nothing. This one has failed unchanged code often enough to block pushes repeatedly, so it is disabled in the pre-push hook, and nothing runs it until this issue is settled.

An earlier change already widened the tolerance to ±5%, cut the rounds to three and recentred the expectations, after `mocha:parallel` and `vitest:concurrent` each failed about one invocation in ten. The failures have continued.

Measured on the reference machine on 2026-10-15, with its hardware, OS and Node version unchanged since calibration, `vitest:concurrent` against its expectation of 89% overhead:

| Code measured | Overhead | Drift |
|---|---|---|
| `main` | 92.3% to 106.3% across five invocations | +1.7% to +9.2% |
| The Playwright branch | 101.1% to 105.2% across five invocations | +6.4% to +8.6% |
| `main` with the branch's one runtime change on Vitest's path | 97.8% to 101.1% across three invocations | +4.7% to +6.4% |

`main` fails its own gate, and the branch's change measures the same as `main`. The two Mocha variants stayed inside tolerance throughout. The expectation itself has moved: it was set at 84%, and recentred at 89% two days later.

## Questions for the design phase

- **Noise or drift.** Whether `vitest:concurrent`'s mean wanders in spells, as it did when the tolerance was widened, or has drifted upward and needs recentring again, and what tells the two apart without many invocations.
- **What the gate can promise.** Whether a tolerance exists that holds unchanged code on this machine and still catches a regression worth blocking, or whether the gate should warn rather than block.
- **Where it runs.** Whether a push hook on a machine in everyday use is the right place, or a quieter, scheduled run.
- **The variant.** Whether interleaved tests within a process need a variant other than `vitest:concurrent` to be gated.

Until then, the [testing guide](../../tests/README.md#quality-gates) says how to run the suite by hand.
