# Run under Vitest's default hook order, so a project needs no `sequence.hooks: 'list'`

*Raised 2026-10-11.*

## Problem

Vitest runs after-hooks in reverse registration order by default (`'stack'`). Exempla refuses a run that is not set to `sequence.hooks: 'list'` ([supported runners](../../core/design/supported-runners.md), *After-hooks in registration order are a runner requirement*): the test-ended hook must run before every after hook, the project's own included, or a test function the framework abandoned can conclude while they run and read `passed`.

The requirement costs every Vitest project a setting it would not otherwise have, and it changes the order of the project's own after-hooks from what Vitest's documentation describes.

## Question

Can the Vitest driver place the test-ended hook so Vitest's default order works?

Every suite callback passes through `driver.suite`, so the driver could register the test-ended hook before the callback under `'list'` and after it under `'stack'`, and core keeps one mode. `'parallel'` stays refused.

## To find out

- Spike it on every Vitest variant, with after-each hooks registered in the feature and in a rule.
- Cost: Vitest conformance under both orders in `driver.feature`.

## Done when

Either the driver places the callback under both orders, the refusal narrows to `'parallel'` and the [Vitest guide](../../docs/guides/vitest.md) drops the setting; or the spike fails and the reason is recorded against the supported runners decision.
