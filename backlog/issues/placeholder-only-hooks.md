# Investigate: does a feature or rule of only placeholders run its hooks?

## Question

When every scenario of a feature or rule is unbound, its tests are all placeholders: pending tests registered so the gap shows. Do the feature's or rule's hooks still run?

No scenario specifies what happens.

## Why it matters

- **Cost and side effects.** A `before` hook that starts a service, seeds a database or opens a browser would do so for a feature with nothing to run.
- **The record.** If the hooks run, a span in them gives the feature or rule an interval, and the report shows a feature that began although none of its scenarios could execute.
- **Runner parity.** Runners may differ on whether a suite holding only placeholders runs its hooks. If they do, the record differs by runner, against the driver design's AC2.

## To find out

For each runner variant, run a feature whose scenarios are all placeholders, with a hook at each scope whose work is in a span, and record:

1. Which hooks run, before-all and before-each.
2. Whether the spans reach the record, and what the report's intervals say.
3. What the runner's evidence says about the feature or rule.

Compare with a rule or feature whose scenarios are all excluded by the tag filter, which `tag-filtering.feature` claims "is not run, its hooks included".

## Done when

The behaviour is known on every runner variant, and either a scenario specifies it (in `test-api/scenarios-without-a-test.feature`, with an AC in the [design](../../core/design/test-api.md#story-scenarios-without-a-test)), or it is recorded in that design's Out of Scope as unclaimed.
