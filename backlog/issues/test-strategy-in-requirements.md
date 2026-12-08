# Test strategy framed as behaviour in the requirements

## Symptom

Some scenarios state how their test detects a fault rather than the behaviour the reader wants. The Given describes the fixture's self-check, and the Then reports the check's outcome as a proxy for the claim:

- `adapters/driver/requirements/driver.feature`, *Hooks resolving their test*: "a before-each hook, a test-ended hook and an after-each hook that each throw unless they resolve to the test they serve … Then every test is reported as passed"
- `adapters/harness/requirements/harness.feature`, *Test functions reading their test's name*: "each test's function throws unless the harness names the test it serves … Then every test is reported as passed"

## Contract at stake

The [mission](../../README.md#mission)'s expressive freedom: the requirement never bends to suit the test. A reader learns the test's mechanism and has to infer the behaviour it stands for, and a test that observes the behaviour another way no longer matches its scenario.

## What it needs

- A sweep of every feature file for the same framing, beyond the literal "throws unless": a Then that reports a verdict as a proxy for the claim, or a Given that describes what a fixture checks
- Each hit restated as the behaviour, e.g. "Then each hook is handed the test it serves", with the self-checking fixture kept as the test's strategy
- Renamed scenarios carry their tests in the same edit

## Done when

No scenario's steps describe how its test detects a fault.
