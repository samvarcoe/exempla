# Find where a span's cost lives, and what it would take to cut it

*An investigation, raised 2026-10-11 while measuring the performance suite's [worst-case load](../../tests/performance/design.md).*

## Problem

Spans are what Exempla advocates for setup and teardown, so a suite written in that style spans every hook at every level. Each span is a measurable share of the run's overhead.

Measured on `mocha:serial` (100 files, mean of two runs of three iterations, on the development machine):

| Load shape | Overhead |
|---|---|
| 16 spanned hooks per file, about 3.6 spans around each executed test | 66.7% |
| The same hooks, with no spans | ~43.6% |
| No healthy hooks on either twin | ~37.7% |

Spans account for about 23 points: roughly 350ms over about 32,600 spans, or about 11µs per span. That cost scales with how heavily a suite uses spans, not with how many tests it has.

The record's writes look like the bulk of it. On `mocha:parallel` with the worst-case load (every site logging and spanning, 100 files), Exempla's overhead fell from about 1.6s to about 0.25s with `executionRecordFile` unset, against a native twin of about 1.3s.

## What a span does today

`spanIn` (`core/src/execution.ts`) does the following for each span:

- Draws a `randomUUID()` for its id.
- Enters a new logger scope through `loggerControl.runInScope`, spreading the scope context.
- Emits `span-started` and `span-ended`. Each is its own `fs.writeSync` of a `JSON.stringify`'d line (`utils/logger/src/index.ts`), stamped with the timestamp, pid and thread.

## To find out

- **Where the 11µs goes.** Profile a span-dense load and split the cost between the id, the scope entry, serialisation and the syscalls, since the record's writes look like the largest share.
- **What each option saves, and what it costs the record.** The record's promise is that a killed run still leaves a complete record. The report reads a span with no concluded event as cut short (`end: null`), and a feature or rule with such a span as never finished (*An open span leaves its scope open* in the [acceptance report design](../../core/design/acceptance-report.md)). Any option that delays or drops `span-started` must keep that signal or say what replaces it.

## Options to evaluate

- **Cheaper ids.** A per-process counter, prefixed with pid and thread, in place of `randomUUID()`.
- **Cheaper writes.** Fewer bytes per line, or a cheaper serialisation path for the fixed-shape span events.
- **Buffered writes.** Hold events in memory and flush at a boundary such as the test settling. This saves syscalls but loses whatever is buffered when the process dies.
- **One event per span.** Write a single event on conclusion that carries the start instant. This halves the writes but loses the record of a span that was open when the process died.

## Done when

The cost of a span is broken down by component, each option has a measured saving and a stated effect on the record's guarantees, and either a change is proposed in a design document or the current cost is accepted with its rationale in the [spans design](../../core/design/spans.md).
