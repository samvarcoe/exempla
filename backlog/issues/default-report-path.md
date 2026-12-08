# Consider: `acceptanceReport()` with no path reads the configured record

*Raised 2026-10-29, while settling that the runner's exit code is the run's verdict.*

## Idea

A script that acts on the report ([acting on the status](../../docs/reference/acceptance-report.md#acting-on-the-status)) repeats the configuration's `executionRecordFile` as the argument to `acceptanceReport(path)`. A call with no path could find the configuration file, as the entry point does, and read the record it names.

## Why it waits

The path written out works today. A default is additive, so it can follow once testers have written scripts over the report.

## Questions for the design phase

- What a call with no path does when no configuration file is found, or the file sets no `executionRecordFile`.
- Whether `EXEMPLA_CONFIG` selects the file, as it does for a run ([configuration reference](../../docs/reference/configuration.md)).

## Done when

It is designed, specified and built as a feature, or is rejected with a reason recorded in the [acceptance report design](../../core/design/acceptance-report.md)'s Out of Scope.
