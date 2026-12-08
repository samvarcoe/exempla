# Claim runs that execute each scenario once per browser

*Raised 2026-10-16 while integrating WebdriverIO, when claiming a multi-capability run turned out to need the mixes [agreement beyond retries](./agreement-beyond-retries.md) leaves unclaimed. Widened to Playwright projects on 2026-10-21.*

## Problem

Two runners execute a scenario more than once by design, typically once per browser:

- A WebdriverIO project runs every spec file once per capability, each in a worker of its own.
- A Playwright configuration with several `projects` runs every test once per project.

That is the case the report's *Status by agreement* was designed for ([acceptance report](../../core/design/acceptance-report.md)).

Neither is claimed, and each runner's guide states that Exempla supports one capability or one project. Every WebdriverIO fixture declares one capability ([adapters](../../adapters/README.md), *WebdriverIO runs every test file once per capability*), no Playwright fixture declares `projects`, and no scenario holds a run across several. So a consumer's multi-browser run reaches the report unexamined: two passing executions, or a pass beside a declared skip, are mixes no scenario claims.

`specFileRetries` is the same shape from another direction: the testrunner reruns a whole file in a new worker after a failure, so every scenario in it, passing ones included, gains an execution.

## Decisions

Each capability's run of a scenario is one execution in the scenario's set; nothing records which capability produced it. The report models a record as a set of executions without lineage, and a capability is the kind of lineage no runner states uniformly. Cost: a capability-specific failure is told apart only by its error.

A scenario that fails on one browser and passes on the others reads `unstable`: it held in some executions and not others. Settled 2026-10-21: a claim that holds only on some browsers is unstable in the same sense a flaky one is, so no new status is needed. Checked on Playwright 1.63.0 with three projects: the run opens once, and each project adds one execution per scenario.

## Questions for the design phase

- **Playwright projects.** Whether the WebdriverIO decision above carries over: each project's run of a scenario one execution, with no lineage.
- **Which mixes to claim.** The rows [agreement beyond retries](./agreement-beyond-retries.md) lists, served by real records from a multi-capability project.
- **The fixtures.** A project with two capabilities repeats every verdict in the evidence, so the scenarios read the record, and the hazard in the adapters README narrows to every project but this one.
- **`specFileRetries`.** Whether it is claimed in the same slice, refused, or stated in the guide as the testrunner's own.
- **The capability or project on the envelope.** Whether a stable source exists for its name as a diagnostic, never as a join key.
