# Decide what an expected failure means for a scenario

*Found 2026-10-28 in a project review, while listing where the report and the runner disagree. Investigate and decide; no direction is settled.*

## Problem

A scenario's test can be registered as an expected failure: `test.fail()` or `testInfo.fail()` on Playwright, `test.fails` or the `fails` option on Vitest. The runner inverts the result, passing the test when it throws and failing it when it returns.

Exempla reads the test by its checks alone ([every-check-counts.feature](../../core/requirements/test-api/every-check-counts.feature), *Expected failures are read by their checks alone*). So the report and the runner disagree in both directions:

| The test function | The runner | The report |
|---|---|---|
| A check fails | passed | `failed` |
| Every check passes | failed | `passed` |

Vitest's `skip` and `todo` options sit beside it: the test never starts, so the runner prints it skipped while the report reads it `inconclusive`. Both are cases of the contested decision that native options pass through as given ([contested decisions](../contested-decisions.md)).

## Options

- **Refuse expected failures.** A scenario claims its behaviour holds, so a test registered to fail contradicts the claim. Vitest's option is refused at registration. Playwright's call is turned into a failure in the test function, as a framework's skip after the marker is ([precondition validation](../../core/design/precondition-validation.md#design-decisions)).
- **Overwrite the framework's expectation**, so the runner reads the test by its checks as the report does. The author's `test.fail()` then silently does nothing.
- **Leave it as specified.** The report states the claim's truth and the runner states the author's expectation. The guides already say so.

For the `skip` and `todo` options: refuse them at registration, or read them as a declared unmet precondition, though no execution opens for a test that never starts.

## To find out

- How projects use expected failures in practice: known bugs held open, or something else a scenario could express another way, such as leaving it failing or unimplemented.
- Whether the record format must change, which is cheapest before 1.0.

## Done when

A decision is recorded in the [test API design](../../core/design/test-api.md), and the contested decision on native options is reaffirmed or reversed with it. A change in behaviour starts from a design document.
