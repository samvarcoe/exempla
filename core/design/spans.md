# Spans

## Motivation

The execution record observes the test function. Anything else a run does is invisible to it, and a team analysing a failed run has to reconstruct it from the runner's console.

Setup and teardown written in hooks leave nothing on the record:

```typescript
feature('checkout', ({ scenario }) => {
    before(async () => {
        await startPaymentStub();              // throws: every scenario beneath reads `inconclusive`, with no cause on the record
        logger.info('Payment stub started');   // lands in the run's logs, with nothing tying it to this feature
    });

    afterEach(async () => {
        await resetBasketStore();              // how long this took, 100 times over, is nowhere
    });

    scenario('Returning customer checks out with a saved card', async ({ given }) => { /* ... */ });
});
```

- **A scenario the framework never runs carries no cause.** The report says `inconclusive` and nothing else. Why is in the runner's output, which a record read later or elsewhere does not have.
- **Setup logs lose their context.** A log from a feature's hook lands in the run's logs beside every other feature's.
- **Setup time is invisible.** A slow feature cannot be told from slow setup.

Inside the test the record is complete but undivided. An end-to-end scenario signs in, fills a basket and checks out. When it fails or runs slow, the execution carries one interval, one error and one undivided list of logs. Which step failed, and which step took the time, is left to the stack trace and the timestamps.

The gap widens once a specification runs on more than one runner. The record is Exempla's own, written the same way everywhere, so any part of a run's story that only the runner's channels carry reads differently per runner.

## Story: Spans

As a tester, I want to name a piece of work wherever it runs, so that its timing, logs and failure are on the record and I can trace what happened in a run, around and within its tests

### Acceptance Criteria

- AC1: A span changes nothing about the work it wraps: the work's result, its error and the status of any test it runs in are what they would be without the span
- AC2: A span refuses, before its work runs, a label that is not a non-empty string, and a call while a feature or rule callback registers

### Notes

- **Label**: the user's name for the work, a string neither empty nor whitespace only. A grouping key, not an identity: repeats are expected.
- A span's events, scope and logs are on the record by [Complete Record](./execution-record.md#story-complete-record) and [Every Fact in Its Scope](./execution-record.md#story-every-fact-in-its-scope). The report presents them by [Every Diagnostic in Its Entry](./acceptance-report.md#story-every-diagnostic-in-its-entry)

### Specifications

| Requirement | Test |
|---|---|
| [`spans.feature`](../requirements/spans.feature) | [`spans.spec.ts`](../tests/acceptance/specs/spans.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Exempla observes only what it is handed | The test function and work handed to `span` are on the record; hooks stay the framework's, unwrapped | The user decides what is worth tracing, and hooks keep their own arguments, timeouts and semantics on every runner. Rejected: wrapping the framework's hook API, which couples core to every framework's hook surface. Rejected: hook functions of Exempla's own on the callbacks, a second hook API that every driver must carry, every test pays for and every user must learn |
| Spans decide no status | `span` records and rethrows; a throw reaches whatever called it (AC1) | A span is a lens on the run, not a test. Rejected: a span failure as its own status, which gives the report a second source of statuses beside the test function |
| A span wraps work inside a hook, never the hook | `before(() => span(...))`, not `before(span(...))` | Frameworks inspect the function they are given: Mocha counts its parameters, Vitest and Playwright read its destructuring to inject fixtures. A wrapper hides both. Rejected: a hook-shaped `span` overload, which works on no runner the same way |
| A span attaches to the scope it came from | Each callback's `span` is bound to its scope, wherever it is called ([Every Fact in Its Scope](./execution-record.md#story-every-fact-in-its-scope) AC2) | The user states where the work belongs, and the statement holds on every runner and under concurrent execution. Work in a hook has no execution, and no framework says at run time which suite a hook belongs to; the callback knows at registration. Rejected: attaching to wherever the span runs, which leaves a native hook's work on the run with no way to place it |
| Spans in `beforeEach` and `afterEach` hooks stay on the feature or rule | A feature's or rule's `span` in a `beforeEach` or `afterEach` attaches to that feature or rule, not the test the hook serves | The hook runs in the suite that declares it, outside the test. The span's instant, process and thread place it against the execution beside it. Rejected: resolving the served test, which needs the hook's context passed in and is wrong under concurrent execution when read ambiently |
| A span hands out its children | A span's callback receives `span`, and only spans from it are its children (Every Fact in Its Scope AC3) | Nesting is stated where it is written, as attachment is for scopes, so nothing looks up what is running around it, and readers who know spans expect them to nest. Rejected: any span called inside an open one becoming its child, which contradicts Every Fact in Its Scope AC2 when a rule's span is called inside a test's. Cost: the work receives `{ span }`, a trap for a function passed by reference |
| No package-level `span` | Every span comes from a callback; a helper takes one as a parameter | A span's scope is always visible at its call site. Rejected: a root export resolving its scope at run time, as the logger does, which lands on the run inside a feature's hook, the main use case. Cost: work in root hooks and setup files cannot be spanned |
| `span` mirrors its work | Synchronous work gets a synchronous span; a promise is followed | A span that always returned a promise turns a synchronous throw in an unawaited span into an unhandled rejection, and the test passes (AC1). Rejected: an always-async `span`, simpler to type |
| Refused during registration | A `span` called while a feature or rule callback registers throws, naming where to call it | Registration reruns in every worker that loads the file, Mocha's suite callbacks cannot await, and the feature's interval would open at collection time. Rejected: allowing it with no rule, which records work that runs once per load as if it ran once per feature |
| Named `span` | The helper is `span`; the feature is Spans | Rejected: `step` (Gherkin steps), `task` (Vitest's test), `block` (the `blocked` status), `phase` (the Given phase), `trace` (which promises Playwright's trace viewer) |

## Out of Scope

- **Attributing a `beforeEach` or `afterEach` hook's span to the test it serves.** Addable as an optional argument without breaking anything.
- **Mirroring spans into a runner's own step reporting**, such as Playwright's `test.step`: per runner, for the runner's integration.
- **Spans at run level**, for root hooks and setup files. Addable later as an export bound to the run.

## Source

[`core/src/execution.ts`](../src/execution.ts) holds `spanIn`, the span every callback hands out. [`core/src/registration.ts`](../src/registration.ts) binds the feature's and rule's spans and refuses them during registration. [`core/src/report.ts`](../src/report.ts) reads span entries and derives a feature's or rule's interval from the executions and spans it contains. [`utils/logger/src/index.ts`](../../utils/logger/src/index.ts) stamps `spanId` on the envelope.
