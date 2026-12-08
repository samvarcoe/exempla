# Export the acceptance report as traces, so observability tools can aggregate runs across an estate

*An idea, raised 2026-10-09 while designing [spans](../../core/design/spans.md). Not yet a brief: it records why the trace-compatibility constraint exists and what meeting it still needs.*

## Opportunity

Teams running many specifications across many repositories want estate-level answers: which scenarios are flaky, where durations are drifting, which setup keeps failing, whose specifications are red. Building that aggregation ourselves is a product of its own. Off-the-shelf observability tools (Grafana, Honeycomb, Datadog and the rest) already do it over OpenTelemetry traces.

The report is already close to a trace. With spans, every entry with an interval has an identity and a parent:

| OpenTelemetry | Exempla |
|---|---|
| Trace | A run |
| Span | Feature, rule, execution, and user spans |
| Parent | Coordinates, for features, rules and executions; the envelope's `spanId` and `executionId`, for spans |
| Span events, logs | Given-met, given-unmet and log events, each naming its container |
| Attributes | Coordinates, tags, metadata, process and thread |
| Status | Exempla's statuses, as an attribute: OpenTelemetry's own status is only ok, error or unset |

## Proposal sketch

An exporter that reads the acceptance report after the run and emits OpenTelemetry trace data.

- **From the report, not the record.** Statuses are derived once, so a trace tool and the report never disagree about a run. The exporter is an ordinary consumer of the public contract, needing no internals, so it could ship separately or be written by anyone.
- **After the run, not live.** The record is the source of truth and holds everything needed; core gains no OpenTelemetry dependency.

## Questions for a future design phase

- **Where it ships**: in the package, as a subpath export, or as a package of its own.
- **Output**: an OTLP file for a collector to ingest, a push to an endpoint, or both.
- **Identity mapping**: execution and span identities into OpenTelemetry's 16-byte trace and 8-byte span IDs, and stable IDs for features and rules derived from their coordinates.
- **Scenarios that never ran**: an `inconclusive` or `unbound` scenario with no execution has no interval, and the report rightly invents none. Zero-length spans carrying their status, attributes on the parent, or omission.
- **Attribute names**: Exempla's own namespace, and whether any OpenTelemetry semantic conventions apply.
- **The run's end**: no event marks it, because no writer knows when the last worker finishes. The exporter infers one, such as the latest end among the features, or leaves the run's root span out.
- **Identity mapping for the run**: `runId` is a UUID, 16 bytes, the size of a trace ID.

## Out of scope

- **Live instrumentation** from inside the run.
- **Metrics and dashboards**: the tools' job.
- **An HTML reporter**: a different consumer of the same report.
