# Precondition Validation

## Motivation

In specification-by-example, the Given phase of a scenario establishes the world the test operates in. When a precondition is not met, the test is invalid: the behaviour under test cannot be meaningfully exercised or asserted. The claim gets no answer, which is distinct from the system contradicting it.

The specification is a graph of behaviours, and upstream behaviours have their own tests. When a precondition fails, the correct response is to **block** the downstream test rather than report its claim as contradicted. Cascading failures from one broken behaviour bury the signal under noise.

A run answers two questions, and each has its own channel:

- **Which claims hold?** The [acceptance report](./acceptance-report.md) answers this, and `blocked` is one of its statuses: a claim with no answer because its setup broke.
- **What happened during the run?** The test runner answers this. Its status for each test and its exit code are what CI, the console and every reporter read, and a runner has no notion of blocked.

A blocked test takes the runner status that tells the truth about the run. Setup broke, so the test fails with what setup threw, as any test would. Exempla's distinction is additive: the report reads the claim `blocked`, and a log line names the block on the console, so a reader can tell broken setup from broken behaviour at a glance.

Without a first-class primitive, setting broken setup apart from broken behaviour takes a hand-written try/catch in every scenario:

```typescript
scenario('New user signs up with valid details', async (_, context) => {
    let user;

    try {
        user = await userAPI.register();
        expect(user.status, 'An active user should have been created').equals('ACTIVE');
    } catch {
        console.log('Skipping the test because it failed to create an active user');
        context.skip();
    }

    // exercise and assert...
});
```

The pattern is verbose and error-prone, its skip lets broken setup pass the run, and it pushes authors toward ad-hoc logging that varies in quality. One primitive that every scenario uses the same way does better.

The error path covers preconditions that fail unexpectedly. A second class is conditional by design: scenarios that only apply when some environmental condition holds: a feature flag enabled, a sandbox reachable, a capability present on the platform under test. The author fully anticipates the condition, yet has no honest way to express it:

```typescript
scenario('Payment is retried through the fallback provider', async ({ given }, context) => {
    const flags = await featureFlags.fetch();
    if (!flags.fallbackProvider) {
        context.skip();    // the runner shows the test skipped, and nothing records why
    }
    given.met();
    // ...
});
```

The framework's skip states that the test did not run, not why its claim does not apply. Mocha's takes no reason, and Vitest's and Playwright's make one optional. A deliberate skip deserves a primitive that records both that it was deliberate and why, the same way on every runner.

## Story: Precondition Validation

As a tester, I want a concise primitive for precondition validation, so that following best practice is easy, consistent and noise-free

### Acceptance Criteria

- AC1: A scenario whose precondition is met runs its behaviour phase
- AC2: A throw before the marker blocks the test
- AC3: A throw after the marker fails the test through the framework's normal failure path
- AC4: A scenario that never calls the marker fails as a framework error
- AC5: A second marker call in the same scenario fails as a framework error
- AC6: A met precondition is recorded at debug level
- AC7: A failed precondition is logged at error level
- AC8: The failed-precondition message names the blocked status
- AC9: The failed-precondition message includes the thrown value, whether or not it is an Error
- AC10: Each example of a parameterised scenario has an independent precondition lifecycle, so one example's status leaves the others unaffected
- AC11: A blocked test fails on the runner with the thrown value, so broken setup fails the run
- AC12: A failed soft assertion before the precondition is resolved blocks the test, as a throwing check in setup does, whether the precondition is then declared met or unmet

### Specifications

| Requirement | Test |
|---|---|
| [`precondition-validation/precondition-validation.feature`](../requirements/precondition-validation/precondition-validation.feature) | [`precondition-validation/precondition-validation.spec.ts`](../tests/acceptance/specs/precondition-validation/precondition-validation.spec.ts) |

## Story: Declared Unmet Preconditions

As a tester, I want to declare that a precondition does not hold, so that conditional scenarios skip with an explicit reason instead of a misleading error

### Acceptance Criteria

- AC1: A scenario can declare its precondition unmet with a stated reason, at any point during setup
- AC2: A declaration stops the test immediately: nothing after the call runs
- AC3: The stated reason is captured in the execution record, logged at warn level
- AC4: A declared skip is recorded distinctly from an errored setup: the declaration is on the record with its reason, and an errored setup is a throw stamped in the Given phase ([execution record](./execution-record.md))
- AC5: Declaring unmet after the precondition has been declared met is a framework error
- AC6: Examples of a parameterised scenario declare independently: one example's declaration leaves the others unaffected
- AC7: A declaration after a failed [soft assertion](./test-api.md#story-every-check-counts) blocks the test rather than skipping it
- AC8: A framework's own skip before the marker is a declaration, with the reason the framework was given, or a fixed reason naming `given.unmet()` where it was given none
- AC9: A framework's own skip after the marker is a framework error, and fails the test on the runner as in the report

### Specifications

| Requirement | Test |
|---|---|
| [`precondition-validation/declared-unmet-preconditions.feature`](../requirements/precondition-validation/declared-unmet-preconditions.feature) | [`precondition-validation/declared-unmet-preconditions.spec.ts`](../tests/acceptance/specs/precondition-validation/declared-unmet-preconditions.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| A phase marker | Setup is flat code ended by one call, `given.met()` | Fixtures stay ordinary `const`s in scope for the behaviour phase, and type narrowing flows through normal control flow. Rejected: a setup callback, which nests setup in one expression and couples fixtures to its return value. Rejected: paired `given.start()` and `given.end()` markers, which open a zone before setup with no semantics of its own |
| Named `given.met()` | The marker states that the precondition has been met | It is called once the setup is done, and with no setup it reads as trivially met. Rejected: a bare `given()`, which claims the precondition before it exists |
| A throw before the marker blocks | The claim reads `blocked`, not `failed` (AC2) | A broken precondition makes the test invalid, not the behaviour broken, and the upstream behaviour has tests of its own. Blocking stops one broken behaviour cascading into failures that bury the signal. Cost: a bug in an in-process helper during setup reads `blocked` in the report, not `failed` |
| A blocked test fails on the runner | The runner fails a blocked test with the thrown value (AC11) | The runner's status says what happened during the run, and broken setup is something going wrong. Exempla's distinction is additive: the record, the report and the log carry it, and the artefacts the framework owns stay as it makes them. Rejected: the runner's skip, which states the test was meant not to run, so a run with every setup broken exits 0. Rejected: an error labelled as a block, which rewrites a framework-owned artefact |
| Exactly one marker | A test calls `given.met()` exactly once (AC4, AC5) | Every test then declares where its Given phase ends, at the cost of a line even in a scenario with no setup. Rejected: an optional marker, whose omission is silent. Rejected: several calls, which would end one Given phase several times |
| Blocked setup is logged at error level | The thrown value is logged at error level, after a message naming the block (AC7, AC8) | The runner reports a blocked test as it reports any failure, so the log is what the console shows of the block, and error is the default console level. The message does not say "error", since any value can be thrown. Rejected: leaving the console to the runner, where broken setup reads as broken behaviour |
| A blocked test is retried | The runner's retries apply to a blocked test as to any failure | Broken setup is often an environment flake, and the report reads a block beside a pass as `unstable`, which is the honest answer. Rejected: exempting blocked tests from retries, which needs retry control on every runner and hides a flaky environment |
| `given` groups the markers | Exempla's parameter carries `{ given: { met, unmet } }` | The two markers read as one vocabulary, and the helpers object, the only channel into a test function, keeps a sparse top level. Rejected: `met` and `unmet` as top-level helpers |
| A deliberate skip is `given.unmet(reason)` | The negative marker sits beside `given.met()`, its reason mandatory | Recording why is the primitive's purpose, and the marker reads the same on every runner. Rejected: the framework's own skip as the only way to decline, which leaves the reason optional, and absent on Mocha. Rejected: throwing a sentinel, which reports as breakage what the author fully expected |
| A framework's skip before the marker is a declaration | It reads `skipped`, as `given.unmet()` does (Declared Unmet AC8) | The runner prints the test skipped, so any other status has the report read red where the runner passed. A conditional skip such as Playwright's `test.skip(browserName === 'webkit', reason)` is idiomatic. Rejected: refusing it, which does not stop a skip in a `catch` hiding broken setup, since `given.unmet()` in the same `catch` does the same |
| A framework's skip after the marker fails on the runner | Core refuses it in the test function, so the runner fails the test (Declared Unmet AC9) | The marker declares the precondition holds, so a later skip contradicts it or shows the test ran in an order its author did not anticipate. Either way it is a mistake, refused as `given.unmet()` is after the marker. Rejected: leaving the runner to print it skipped, so the runner and the report disagree |
| The framework's reason, or a fixed one | A skip given no reason records a fixed one that names `given.unmet(reason)` (Declared Unmet AC8) | A declaration keeps one shape on the record however it was made, and the fixed reason tells a reader how to give a real one. Rejected: marking the declaration's source on the record, a format change no reader needs. Rejected: refusing a skip with no reason, which refuses every skip on Mocha |
| A declared skip logs at warn | The reason is logged at warn level (Declared Unmet AC3) | Nothing went wrong, so the reason sits below error. Cost: warn sits below the default console level, so the reason reaches the terminal only at a lowered level, or through the record |
| A failed soft assertion before a declaration blocks | A declaration after a failed soft assertion throws the failure instead of skipping (Declared Unmet AC7) | A declaration says the claim does not apply; it cannot undo a check that already failed in setup. Rejected: `skipped`, which hides a failed check behind a declaration and lets it pass the run |

## Out of Scope

- **`when` and `then` markers.** The behaviour phase has one error semantic, fail on throw, so markers inside it would be ceremony.
- **An option to report a blocked test as skipped on the runner.** A configuration that lets broken setup pass the run serves no one until a tester asks for it.
- **A framework's skip in a hook.** It stops the test before its function runs, so the scenario reads `inconclusive` ([acceptance report](./acceptance-report.md#design-decisions)).

## Source

[`core/src/execution.ts`](../src/execution.ts) holds `runScenarioTest`, which runs the test function, keeps the phase, settles a framework's skip through the driver, and logs, records and rethrows a Given-phase throw. The `given` markers' types are in [`core/src/types.ts`](../src/types.ts).
