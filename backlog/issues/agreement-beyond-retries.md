# Specify a scenario's status over executions no retry produces

*Deferred 2026-10-09 while planning the run status: the mixes below are out of scope in `one-answer-per-scenario.feature` until a claimed run produces them.*

## Problem

A scenario's status is the agreement of its executions, and a declared skip abstains ([acceptance report](../../core/design/acceptance-report.md), *Status by agreement*). The design's motivating case is a matrix: one scenario run once per browser.

No claimed run executes a scenario more than once except to retry a failed execution. WebdriverIO capabilities and Playwright projects both do, but no fixture runs either. So the specification claims the rule only over the mixes a retry leaves, each starting from a failure. These mixes stay unclaimed:

- two passing executions, which read `passed`
- two skipped executions, which read `skipped`
- a skipped execution beside a passing one, which reads `passed`
- a record that stops in one execution of several

The reader may already derive them correctly, but no scenario holds it to them. The [acceptance report reference](../../docs/reference/acceptance-report.md#a-scenario-or-example) already states two of them as contract: every execution skipped gives `skipped`, and a scenario skipped on one browser and passing on the others reads `passed`.

## Where the records come from

A claimed run that executes one scenario several times without a failure first: several WebdriverIO capabilities or Playwright projects ([multi-capability runs](./multi-capability-runs.md)), or a runner option such as Vitest's `repeats` if Exempla adopts it.

## Proposal

Add rows to the agreement Rule's scenarios in `one-answer-per-scenario.feature`, each served by a real record from the new mode, and drop the mixes from the feature's Out of scope note.

## Done when

Every mix above is claimed by a scenario over a real record, or recorded as out of scope with a reason, and the reference states only what is claimed.
