# HTML report: a log level control

*Raised 2026-12-08, when 0.9 was narrowed to the [HTML report](../../tools/html-report/design.md)'s status filter.*

## Problem

The page shows every log, whatever its level. Exempla's own entries are `debug`, so a tester reading a scenario's logs finds their own lines among the framework's.

## Settled positions

- **A control in the sticky header** sets the lowest level the page shows.
- **Logs at `info` and above by default,** so Exempla's `debug` entries are one click away.
- **A hash parameter** carries the level, beside the status filter's, in the [filter state format](../../docs/reference/html-report.md#the-status-filter). A link without it opens at the default.

## Why it waits

The page is complete without it: every log is there, and the browser's find-in-page reaches them. The parameter is additive to the hash format the status filter settles, so it can follow the preview without breaking a link.

## Questions for the design phase

- Whether the level applies to the run's logs as well as each execution's.
- What a fold of logs shows when the level hides every entry in it.

## Done when

It is designed, specified and built as a feature, as a story in the [HTML report design](../../tools/html-report/design.md).
