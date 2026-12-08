# Gate a Playwright variant on the performance suite

*Raised 2026-10-15 while integrating Playwright, when gating `playwright:fully-parallel` turned out to need a decision about the load.*

## Problem

The [performance suite](../../tests/performance/design.md) gates one variant per execution style. Playwright's `fully-parallel` mode is a style no gated variant covers: one file's tests spread across processes, so a scope is entered once per worker and one file's record is written by several processes. Playwright's twins are built and measurable on demand, but no Playwright variant is gated.

The worst-case load cannot run on Playwright at the gated scale. Playwright replaces its worker after every failed test (1.63.0), and the load holds 27 failures per file (AC3), so both twins spend most of their time restarting workers.

Measured on the reference machine, one round of 5 files (500 tests):

| Variant | Vanilla | Exempla | Overhead | Per test |
|---|---|---|---|---|
| `playwright:parallel` | 23.4s | 26.6s | 13.9% | 6.5ms |
| `playwright:fully-parallel` | 21.6s | 24.4s | 13.0% | 5.6ms |

At about 43ms per test, the gated scale of 100 files takes about seven minutes per run, past the suite's five-minute liveness timeout and far beyond what a push gate can afford. The Mocha and Vitest variants take about two to five seconds at that scale.

The per-test cost is two orders of magnitude above the other runners' microseconds. It probably lives in the worker restarts: each new worker loads the configuration, and with it Exempla's entry point, again. That cost is Exempla's on Playwright whatever the load, so it is worth knowing apart from the gate.

## Questions for the design phase

- **The load on Playwright.** Whether Playwright runs the same template at a smaller scale, calibrated there, or a load with fewer failures per file, which breaks the twins' shared template and AC3's every outcome state.
- **What the gate guards.** A ratio dominated by worker restarts guards the restart path more than the per-test paths the other gates cover. Whether that is the regression worth catching on Playwright.
- **Where the per-restart cost goes.** What a worker's load of the entry point costs, and whether any of it can be skipped in a worker that inherits the run.
- **Push time.** What a fourth gated variant may add to the pre-push hook.
