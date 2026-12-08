# Say how much of the specification a run demonstrated, beside whether anything contradicted it

*Raised 2026-10-12 in the discussion behind blocked fails natively, and split out of it on 2026-10-14. An idea.*

## Problem

`skipped` ranks below `passed`, so a run with passing tests and declared skips reads `passed`. Ranking `skipped` above `passed` would make such a run read `skipped`, which also feels wrong. The tension comes from asking one status to answer two questions:

1. Did anything that ran contradict the specification?
2. How much of the specification was demonstrated?

## Idea

`status` answers the first question alone, with the order unchanged, and a second field at each level answers the second, for example `demonstrated: 'all' | 'partial' | 'none'`. It is not a count, so it stays inside the report's *no aggregates* decision. A gate then chooses its strictness in one line, and "passed, with known omissions" is something the report says rather than rounds away. `unbound` and a narrowed run ([every entry above](../../docs/reference/acceptance-report.md#every-entry-above)) would feed the same field.

## Done when

It is designed, specified and built as a feature, or the idea is rejected with a reason recorded in the [acceptance report design](../../core/design/acceptance-report.md).
