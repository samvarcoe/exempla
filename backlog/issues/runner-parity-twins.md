# Core restates the runner's behaviour, and never claims it is left unchanged

## Symptom

Three core scenarios claim that hooks run "in the correct lifecycle phase":

- `requirements/test-api/runners-own-tests.feature`, *Test file with hooks*
- `requirements/test-api/runners-own-tests.feature`, *Hooks inside a rule*
- `requirements/test-api/parameterised-scenarios.feature`, *Scenario with hooks in scope*

Their specs hand-write the framework's own hook order: before all, before each, after each, after all. That order is the framework's behaviour, already pinned by the harness (*Hooks at every scope*) and by the driver's hook-order rules. "Correct" means "whatever this runner does", which is why these specs broke under Vitest's `concurrent` variant and had to be reframed per test when Vitest was integrated.

Meanwhile, the driver design's AC2 promises that "the runner's own verdicts and exit code are what they would be without Exempla in the way", and no feature file states it. The promise has no executable specification.

## Cause

Core had no way to state "the runner does what it would do anyway" except by writing out what one runner does. The Vitest integration found one: twin fixtures, two test suites of the same shape whose specs compare the whole of both runs' evidence and exit codes.

## Contract at stake

- [Driver design](../../adapters/driver/design.md), AC2: the runner's verdicts and exit code are what they would be without Exempla. Unspecified.
- The three scenarios above: their claim is imprecise, and the part of it that is Exempla's is buried under the part that is the framework's.

## What in those scenarios is Exempla's

- A hook declared in a feature's or rule's callback attaches to that suite: a failing before-all in a rule stops only the rule's tests.

Everything else they assert is the framework's order.

## Likely fix

A design pass of its own. Twins compare an Exempla test suite with the same shape registered straight through the bound driver, and assert the runner's verdicts, evidence and exit code are identical.

- An executable claim for AC2's second half, most likely in `test-execution.feature` or a feature of its own
- The three "correct lifecycle phase" scenarios become comparative, keeping hand-written expectations only for the Exempla-specific fact above
- Candidates for the same comparison: *Scenario executed again by the framework* (retries), the timeout and skip verdicts, and placeholders against plain pending tests

## Limits to respect

- **Twins cannot see a driver fault.** Both twins run through the same driver, so a driver fault reads identically on both sides. Driver conformance stays absolute and per runner.
- **Twins say nothing about what Exempla adds.** The execution record, the acceptance report and validation have no "without Exempla" to compare against, and stay hand-specified.

The resulting division:

- conformance proves the driver against the runner
- twins prove Exempla leaves the runner's behaviour unchanged
- absolute core claims prove what Exempla adds
