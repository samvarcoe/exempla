# HTML report: a tag filter

*Raised 2026-12-08, when 0.9 was narrowed to the [HTML report](../../tools/html-report/design.md)'s status filter.*

## Problem

A page renders everything its run selected. A stakeholder who owns one area, such as `@payments`, reads the whole specification to find it, and the run's status and counts speak for every area at once.

## Settled positions

- **The tag filter narrows the specification,** where the status filter narrows the view:

  | Filter | Narrows | Effect |
  |---|---|---|
  | Tag | The specification | Acts as a tag expression does, over the report's requirements set, with the tag cascade applied. Roll-ups and counts are re-derived. A feature or rule left with nothing disappears |
  | Status | The view | Hides entries only. Every status and count stays as the report gives it |

- **A hash parameter** carries the tag filter, beside the status filter's, in the [filter state format](../../docs/reference/html-report.md#the-status-filter):

  ```
  #feature:Checkout/scenario:Card%20declined?status=failed,blocked&tag=%40payments
  ```

- **The roll-up rule stays in core.** Re-deriving under a tag filter needs only "the most severe among its children", because executions and examples carry no tags, so agreement never re-runs. The Node-side generator emits core's severity order into the page.
- **Scenarios pin a roll-up that the filter changes.** Re-deriving is the page's one piece of script with real logic, and mutation testing does not reach the page's script.

## Why it waits

A run narrowed by the tag expression already gives a page over one area, with its roll-ups and counts. The parameter is additive to the hash format the status filter settles, so it can follow the preview without breaking a link.

## Questions for the design phase

- Whether the control takes a full tag expression or a choice among the tags the report holds.
- How the page shows that its statuses and counts are re-derived, and no longer the report's.

## Done when

It is designed, specified and built as a feature, as a story in the [HTML report design](../../tools/html-report/design.md).
