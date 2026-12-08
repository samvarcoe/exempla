# Reporters

## Motivation

Every runner reports a run in its own vocabulary: its own state names, its own console format, its own idea of what identifies a test. A suite that checks Exempla's claims against the runner has to read what the runner reports. Reading each runner's output directly means one parser and one state mapping per runner, spread across every spec that asserts on a runner's verdicts, and a claim that holds on one runner has to be re-expressed to hold on the next.

Exempla's claims about registration and execution are the runner's facts to state: whether a test that skipped itself ran, whether a filtered rule registered a suite, what a failing test failed with. Checking those against Exempla's own execution record would be Exempla judging itself.

A reporter per runner, registered the way a consumer registers any reporter, writes the runner's verdicts in one shared vocabulary. Semantically identical facts arrive syntactically identical, so a spec asserts one expectation on every runner, and a runner is certified when the suites pass over its reporter.

## Story: Evidence

As a contributor, I want what each runner reports of its run, in one vocabulary, so that Exempla's claims about registration and execution are checked against the runner rather than against itself

### Acceptance Criteria

- AC1: Every test the runner reports appears in the evidence exactly once
- AC2: Each verdict carries the test's path, its name, its state, and the runner's stated reason: a failed test's message, or the reason a skipped test's skip was given
- AC3: A verdict's state is the state the runner itself assigned; nothing is inferred, derived, or supplied for a test the runner did not report
- AC4: The vocabulary distinguishes a skipped test from a test that ran and failed
- AC5: The vocabulary is shared across every runner, and each runner's mapping into it is a declared code contract
- AC6: The evidence carries the runner's verdicts and nothing else: no timing, no output, nothing about hooks
- AC7: A hook produces no verdict of its own, whether it passes or fails
- AC8: An error the runner reports outside any test produces no verdict, and reaches the harness with the runner's stated reason

### Specifications

| Requirement | Test |
|---|---|
| [`evidence.feature`](./requirements/evidence.feature) | [`evidence.spec.ts`](./tests/acceptance/specs/evidence.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Three states | A verdict is passed, failed or skipped, and each reporter maps its runner's own state names onto them by name | Three is the finest grain every runner states: Mocha's reporter events state no more. Rejected: a richer vocabulary, such as Playwright's `timedOut`, which some runners could never report |
| Errors outside any test are handed to the harness | Such an error travels beside the verdicts, never as one (AC8) | The runners state these errors in different shapes, and most give them no title and no place in the suite tree. A verdict for one would carry a title and a path the reporter invented, which breaks AC3. Cost: the evidence says nothing of such a run, since `runTests` rejects instead |
| The WebdriverIO reporter writes verdicts only | Its harness reads errors outside any test from the testrunner's log | The testrunner tells its reporters none of these errors. Rejected: a worker service added at launch to relay a load failure to the reporter. It would be a fourth piece of test infrastructure, and still could not see a worker a signal killed, which only the launcher logs. Cost: the harness depends on the wording of the testrunner's log |
| What the runner reports for a test it never ran is the runner's | The evidence claims nothing beyond AC1 and AC3 of a test the framework never ran because a hook failed | The runners report differently on such a test, so any one shape needs inference on the other runners, which breaks AC3. Nothing reading the evidence needs one. Rejected: claiming any of the runners' shapes, which lists their behaviours without ruling anything out |
| A reason is only what the runner states | A failed verdict carries the runner's stated message as its reason, and a skipped one its skip's reason, or none (AC2) | The runners state a thrown value with no message differently, so the evidence claims such a test only as failed. A reason the reporter composed would be the reporter's words, not the runner's. Rejected: claiming a reason for such a value, which needs a different expectation per runner. Cost: a reporter that crashed on such a value outside any test would also reject `runTests`, so no scenario tells the two apart |
| The reporter is mutation tested | The adapters mutation run mutates the reporters beside the drivers; the harnesses are in no `mutate` list | The reporter is the oracle every suite asserts through: one that quietly mapped failed to passed would make hundreds of scenarios pass vacuously. A harness that misreads a run fails every suite that drives it outright. Rejected: mutating the harnesses too, which measures only how well the adapters suite covers them. Cost: no harness is proved free of surviving mutants |
| The reporter is test infrastructure | No reporter is published; of the adapters module, only the driver ships | The suites prove the acceptance report against the runner, so a consumer has no need of the evidence. Rejected: publishing each runner's reporter under its own subpath, which makes it and its schema versioned public surface for a reader who wants the report anyway. Cost: a consumer who wants the runner's verdicts in one vocabulary writes their own reporter |

## Out of Scope

- **Further runners.** Each joins with a reporter of its own on the same evidence contract.

## Source

The reporters are [`src/<runner>/evidence-reporter.*`](./src); [`src/index.ts`](./src/index.ts) is the evidence schema every reporter emits. The harness that reads the evidence back is [harness](../harness/design.md).
