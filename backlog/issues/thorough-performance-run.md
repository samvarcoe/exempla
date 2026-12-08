# A thorough performance run beside the push gate

*Raised 2026-10-12, when the drift gate was loosened to stay reliable on every push.*

## Problem

The push gate trades sensitivity for reliability: three rounds inside a ±5% tolerance, on three runner variants. A gate that fails unchanged code gets bypassed, and on the reference machine in everyday use a gated mean spreads across about 4% between invocations. So a regression smaller than the tolerance passes the push that causes it, and is caught only once later drift takes the total past the tolerance. The other runner variants are measured on demand and never gated.

## Direction

A second, slower run away from the push path: many more rounds, every runner variant, and the tighter tolerance its sample size can hold. It catches what the push gate cannot, without adding friction to commits and pushes.

## To decide

- **When it runs.** Scheduled on the reference machine, before a release, or by hand. The verdict holds on the reference machine only, so CI's runners cannot host it ([performance design](../../tests/performance/design.md#design-decisions), *One reference machine*).
- **Its rounds and tolerance.** Measured, so that its false-failure rate is as low as the push gate's while its tolerance is tighter.
- **An expectation per variant.** Only the three gated variants have one.
- **What a failure does.** Blocks a release, or opens an investigation.

## Done when

A run off the push path measures every runner variant against an expectation of its own, inside a tolerance tighter than the push gate's, and when it runs and what its failure does are settled.
