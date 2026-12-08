# Performance Tests

## Motivation

A test suite's runtime is dominated by the tests themselves: driving browsers, calling services, touching real systems. Managing the test lifecycle costs little by comparison. The runner's own mechanics add an overhead too small to feel, and users rightly take that for granted. Exempla adds work to those mechanics: it parses feature files, validates the binding, and writes every log and span to the execution record. That work costs a fraction of a millisecond per test, even at its heaviest use, which is negligible beside a test that drives a real system. It should stay that way.

Nothing in the codebase would notice if it stopped. No single change makes a runner slow. Overhead accretes a few microseconds at a time across parsing, validation and recording, and the first place it would be felt is a consumer's suite.

The performance suite guards against that drift. It benchmarks Exempla against the runner alone on a worst-case load: the same tests run on both, and the Exempla side uses every facility at every site that offers one. The suite fails when Exempla's overhead moves from the value recorded on a reference machine. Running it, its parameters and its conventions are in the [Testing Guide](../README.md#performance-tests).

## Story: Overhead regressions are caught before they ship

As a contributor, I want Exempla's overhead over its runner alone benchmarked on a worst-case load and gated against drift, so that a performance regression surfaces on the push that causes it rather than in a consumer's suite

### Acceptance Criteria

- AC1: The suite fails when Exempla's overhead over the baseline, the same load on the same runner without Exempla, drifts materially from its recorded expectation, in either direction
- AC2: The measured load is a worst case: every Exempla facility is used once at every site that offers it, while the baseline runs the same tests, hooks and console output without Exempla
- AC3: The measured load exercises every status and the reporting pipeline
- AC4: Each execution style is gated on at least one runner variant: tests serial in one process, files spread across processes, and tests interleaved within a process; any selection of variants can be measured on demand
- AC5: The results state the absolute times measured, Exempla's cost per test, and the machine they were measured on
- AC6: The sample size is adjustable per run without changing the gated defaults
- AC7: The measured load is stamped at run time from hand-built, checked-in template fixtures; no generated copies are checked into the repository
- AC8: The fixture templates are validated before any measurement, and every measured run must execute the expected number of tests

### Specifications

| Requirement | Test |
|---|---|
| none: the performance suite is the executable evidence (see "Executable evidence" in Design Decisions) | [`tests/performance/`](./) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Drift is the only gate | A two-sided tolerance around a recorded expected overhead per gated variant (AC1) | Exempla's cost per test is small beside any real test function, so no ceiling on the ratio describes what a consumer feels: any number would be a guess. What can be guarded is that the cost does not grow unnoticed. Two-sided, so an improvement is banked by lowering the expectation in the same change. Rejected: an overhead budget, a round number with no consumer behind it that bites only near its own boundary |
| A relative tolerance | Drift is measured against the expected runtime ratio, Exempla's time over the baseline's, not in points of overhead | Timing noise is a share of each side's runtime, so a ratio's spread grows with the ratio itself. A relative tolerance keeps the false-failure rate the same however heavy the load. Rejected: a fixed tolerance in points, which tightens as the load grows heavier until noise alone fails it |
| Gate on a ratio | Overhead over a baseline of the same load on the same runner | The machine's state on the day, thermal or background load, moves both sides together, so the ratio holds where wall clock wanders. Rejected: a gate on Exempla's absolute time, which moves with every Node, runner or OS update that both sides share |
| One reference machine | Expectations are recorded on one development machine, and the performance gate runs there, on push | Drift precision needs stable hardware, and the expected overhead moves with the machine: Exempla's CPU-bound work scales differently across hardware from the costs both sides share. Rejected: gating on CI, whose runner fleet varies between machines. Cost: a regression specific to another platform goes unguarded, and replacing the machine means recalibrating every expectation |
| Every facility at every site | Each site a consumer writes code in logs once and runs its work in a span, and each span logs and nests one span (AC2) | Exempla advocates a style of testing, so the load uses that style at its heaviest. A typical density would be a guess about consumers' suites; the heaviest use is defined by the API. A nested span is a site too, so nesting stops one level deep. Rejected: a typical density, which has no evidence behind it and moves with whoever guesses next |
| The two sides do the same consumer work | Every test, hook and log runs on both sides; on the baseline side a log is a console write, and spans run on Exempla's side only | Tests, hooks and console output are what a suite does on any runner, so they belong on both sides of the ratio. Capturing a log, timing a span and writing the record are what Exempla adds, so they are billed to Exempla. Rejected: a silent, hookless baseline, which bills ordinary console and hook cost to Exempla |
| Trivial test functions | The load's tests do no work of their own | Real suites are dominated by test execution, which dilutes overhead below perception. Empty test functions expose the mechanics fully, so a regression shows at its largest |
| No tag-expression mode | Filtering is not timed separately | Every scenario is evaluated against the tag expression, the default one included, so the default run already pays for filtering. A dedicated mode would measure the same code again |
| One gated variant per execution style | `mocha:serial`, `mocha:parallel` and `vitest:concurrent` are gated (AC4) | Exempla's own paths differ by execution style: one process, a record written by several processes, interleaved tests. A second runner in the same style measures mostly the same core paths again. Rejected: every variant gated, minutes more per push for diminishing returns. Cost: a regression confined to an ungated variant's adapter path surfaces only when someone measures it |
| Hand-built templates | The load is stamped from checked-in templates (AC7) | A template is first-class code: type-checked and linted. The validation runs prove on every run that the two sides match in behaviour (AC8), a stronger guarantee than matched generation. Rejected: emitters that build the load as strings, which hide it from review and tooling |
| The performance gate reads the mean | Mean overhead across the rounds | Iteration noise is one-sided, which argues for the median. Across repeated gated runs, though, the mean gave the tighter series. Rejected: the minimum, which underestimates costs that recur |
| Rounds interleave the variants | One invocation measures every selected variant, one pair of runs per variant per round | A development machine in use is disturbed for seconds or minutes at a time. Interleaved, a disturbance lands on one sample of each variant rather than on every sample of one. One that outlasts the invocation still moves the means. Rejected: an invocation per variant, which clusters each variant's samples in time. Rejected: the runner-variant interface, which runs its variants one after another |
| A coarse, reliable gate | A few rounds by default, raised per run (AC6), inside a tolerance wider than everyday noise | A gate that fails unchanged code gets ignored. On the reference machine in everyday use, a gated mean wanders between invocations by more than extra rounds average away. Rejected: more rounds inside a tighter tolerance, which slows every push and still fails unchanged code. Cost: a smaller regression passes until later drift takes the total past the tolerance |
| A discarded warm-up | One untimed round precedes the measured ones | The load is generated fresh on every invocation, so the first run after it is cold: the machine is still reacting to the new files. The disturbance lands unevenly on the two sides and biases the mean. Rejected: more iterations, which dilute the cold run rather than remove it. Cost: one more pair of runs per invocation |
| One Exempla template, a baseline per runner | The Exempla template runs unchanged on every runner; each runner has a baseline in its framework's own API | The Exempla side is what a consumer writes on any runner, so one template keeps the measured load identical across runners. Its hooks register through the harness. The baseline has no portable form |
| Executable evidence | The suite itself, with no feature file | The suite's commitments are about test infrastructure. A feature file would claim product behaviour that no acceptance test exercises, and the binding check holds every feature file to a mirrored spec. The support matrix takes the same position |

## Out of Scope

- Profiling, tracing, or finding *where* overhead lives: the suite passes or fails, and investigation is manual.
- Historical tracking, dashboards or trend storage: the performance gate and the git history of the recorded expectations cover regression detection.
- Memory or resource measurement: wall-clock overhead only.
