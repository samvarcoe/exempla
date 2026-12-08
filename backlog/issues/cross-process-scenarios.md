# Cover how files spread across processes and how long a session lives

*Found 2026-10-21 in a project review.*

## Problem

The variant matrix runs every scenario in every execution mode, but each scenario runs one small fixture in one fresh run. No scenario varies which process loads which file, or keeps a session alive across reruns. A claim that holds in one process can then pass on a parallel variant where it is false.

## Shapes with no scenario

| Shape | Defect it hides |
|---|---|
| A process that lists or dry-runs without executing | [Processes other than a test run](./processes-other-than-a-test-run.md) |
| A watch session that reruns | [Processes other than a test run](./processes-other-than-a-test-run.md) |
| A record whose only line is torn | Raw `TypeError` ([minor implementation defects](./minor-implementation-defects.md)) |

Each issue above adds its own scenario. This issue is the audit that finds the rest.

## Audit

For every scenario whose claim is "the run refuses X" or "the record holds Y", ask whether X or Y can arise across files, workers or reruns, and whether the fixture lets it. Add a fixture with two or more files where it can.

## Done when

The audit is recorded here or in the [testing guide](../../tests/README.md), and every refusal claim it found single-process has a multi-file scenario or a stated limit.
