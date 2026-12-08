# Run the acceptance and mutation suites on macOS in CI

*Carried over from the open questions of integrating the runners, unscheduled.*

## Symptom

In CI, the acceptance and mutation jobs for `adapters`, `core` and `utils` run on Linux alone. On macOS they run only locally, on the development machine, and the packaging grid is the only CI exercise of that platform ([support matrix](../../tests/packaging/design.md)). So a macOS break in the driver, the harness or core shows up only when someone runs the suites there.

## To find out

- Whether each module's suites pass on a CI macOS runner as they stand.
- What the extra legs cost in CI time, across every runner variant.

## Done when

The suites run on macOS in CI, or the [support matrix design](../../tests/packaging/design.md) records why local runs and the packaging grid are enough.
