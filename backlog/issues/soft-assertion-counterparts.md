# A failed soft assertion is claimed to count as a throw, and one scenario shows it

*Raised 2026-10-26 in the design of the [mirrored specification layout](../../docs/reference/configuration.md#the-mirror), which it is not part of. The reorganisation of core's design docs by feature deferred it.*

## Symptom

[Every Check Counts](../../core/design/test-api.md#story-every-check-counts) AC1 promises that a failed soft assertion after the precondition is met fails the test "as a throwing check does". One scenario demonstrates it: *Soft assertion failing after the precondition is met*, read through the runner, the record and the report.

The thrown failure is specified across several stories, and none has a soft twin:

| Feature file | Scenario |
|---|---|
| `test-api/runners-own-tests.feature` | *Failing test* |
| `test-api/parameterised-scenarios.feature` | *Scenario with a failing example* |
| `execution-record/complete-record.feature` | *Failing scenario*, *Test throwing an Error with a cause and own properties* |
| `acceptance-report/one-answer-per-scenario.feature` | *Failing scenario* |
| `acceptance-report/one-answer-for-the-specification.feature` | *Parameterised scenario with a failing and a passing example* |

So "as a throwing check does" holds where the one scenario looks, and is unspecified everywhere else.

## Contract at stake

Every Check Counts AC1: the report never contradicts the test the tester wrote, however the check that failed was written.

## Likely fix

A soft-assertion scenario beside each thrown one it should mirror, in Every Check Counts' feature file, under [core's convention](../../core/README.md#feature-files) that the record and the report own their shapes.

- **Decide which thrown scenarios need a twin.** A thrown failure inside a span ends the span's work, while a soft one is thrown only at the test function's boundaries, so *Span throwing in a test* has no direct counterpart.
- **Hold on every runner that offers soft assertions,** vacuously elsewhere, as the existing scenarios do.

## Done when

It is designed, specified and built as a feature, against Every Check Counts.
