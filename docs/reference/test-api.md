# Test API

The contract for writing acceptance tests: the `feature()` function, the calls available inside it, and the rules Exempla enforces as tests load and run. Run-level options are in [Configuration](./configuration.md), and what Exempla reads from a feature file is in [Gherkin support](./gherkin.md).

## `feature()`

Binds the test file to the feature file at its mirrored path. Call it once at the top level of the test file:

```typescript
// tests/user-registration.spec.ts
import { feature } from 'exempla';

feature('user-registration', ({ scenario, rule, span }) => {
    // scenario(), scenario.each(), rule() and spans
});
```

The first argument is the test file's **mirrored path**: the path it shares with its feature file below their roots, with neither root nor suffix. Each test file sits at its feature file's path below the test root ([the mirror](./configuration.md#the-mirror)). With `requirements/**/*.feature` and `tests/**/*.spec.ts` declared:

| Test file | Feature file | `feature()` names |
|---|---|---|
| `tests/user-registration.spec.ts` | `requirements/user-registration.feature` | `'user-registration'` |
| `tests/checkout/payment.spec.ts` | `requirements/checkout/payment.feature` | `'checkout/payment'` |

- The path must equal the mirrored path, character for character. Any other path, `./user-registration` and `user-registration.feature` included, fails the test file as it loads, and the error names the path to write: `feature() should name "user-registration" instead of "user-registration.feature"`.
- A test file makes one `feature()` call. A second fails the test file as it loads, whatever it names, and the file runs none of its tests.
- The test file must be in the [test set](./configuration.md#test-set). A test file outside it fails as it loads, whatever path it names.
- Feature names are unique across the requirements set. Two features with one name make the specification ambiguous to everyone who reads it, so two files declaring one name fail when the run opens. Because the name is unique, binding validation and every event's coordinates identify a feature by name, as they do a rule or a scenario.
- A feature file with no test file is still validated with the requirements set, and its content is in the [snapshot](./execution-record.md#the-snapshot). Its scenarios read `unimplemented`. Binding the file, even before any test is written, puts its `binding` event and its executions on the record ([scenarios with no test](#scenarios-with-no-test)).
- Hooks work inside the feature callback and inside `rule()` callbacks, scoped to the suite they are declared in. That covers `beforeEach` and `afterEach`, plus Mocha's `before` and `after` or Vitest's and Playwright's `beforeAll` and `afterAll`. A hook's work is on the record when it runs in a [span](#spans) ([work in hooks](./execution-record.md#work-in-hooks)). [Where setup belongs](#where-setup-belongs) says what goes in them.
- The feature callback and every `rule()` callback register synchronously, so neither can be `async`. Async work goes where the framework awaits it: infrastructure in a hook, and per-test state in the test function ([where setup belongs](#where-setup-belongs)).

## `scenario()`

Implements one scenario. The title must match the scenario in the feature file, within the same feature or rule:

```typescript
scenario('New user registers with valid details', async ({ given }) => {
    const service = createAuthService();
    given.met();

    const { registered } = await service.register(user);
    expect(registered, 'the account should be created').to.equal(true);
});
```

The test function receives the test's [native arguments](#native-arguments-and-options), and Exempla's helpers join its first parameter:

- `given`: the precondition markers, `met()` and `unmet()`. See [Preconditions](#preconditions-and-givenmet).
- `span`: names a piece of work on this execution. See [Spans](#spans).

An optional argument between the name and the function passes the test's [native options](#native-arguments-and-options): `scenario(name, options, testFunction)`.

A test function may be synchronous or async, and Exempla awaits it either way. Its type is exported as `ScenarioTestFunction`, for writing a shared test function as a helper.

## `scenario.each()`

Implements a parameterised scenario: one test per example, with the parameters' types inferred:

```typescript
scenario.each({
    name: 'Invalid email address format',
    examples: [
        { name: 'an empty string', input: '' },
        { name: 'an address missing the @ symbol', input: 'foo.example.com' },
        { name: 'whitespace only', input: '   ' },
    ],
    test: async ({ given, example }) => {
        // one run per example, `example.input` typed from the examples array
    },
});
```

- `name` must match a scenario in the feature file that has an Examples table.
- Each example's `name` must match a row in that table, by its first column. Parameter values are declared here, not parsed from the table ([Gherkin support](./gherkin.md)).
- `test` receives what a `scenario()` test function receives, plus the example's row as `example` in its first parameter. The helpers' type is exported as `ExampleHelpers<T>`, and the function's as `ExampleTestFunction<T>`.
- `options`, optional, passes [native options](#native-arguments-and-options) to every example's test. One value governs them all.
- The generated tests nest in a suite named after the scenario and run in the Examples table's row order.

## `rule()`

Mirrors a Gherkin `Rule:`, creating a nested suite in the framework. Scenarios under the rule in the feature file must be implemented inside the rule's callback:

```typescript
rule('Invalid registrations create no account', ({ scenario }) => {
    // scenarios in this rule's scope
});
```

The callback receives `scenario` and the rule's [`span`](#spans).

Scenario names match within their feature or rule. Moving a scenario into or out of a rule in the feature file means moving its test into or out of the matching `rule()` callback.

Exempla matches a feature's or rule's tests when its callback returns. So register a callback's tests synchronously, and in a rule's callback, with the `scenario` that callback receives. Anything else is refused ([binding validation](#binding-validation)).

## Native arguments and options

A scenario's test function receives the framework's **native arguments**: everything it hands a native test function, each in the position the framework gives it. Exempla's helpers join the framework's first argument. A scenario also takes the framework's **native options**, which reach the framework as given.

```typescript
// Mocha: the context is bound to `this`, as in a native test
scenario('Bulk import completes', async function ({ given }) {
    this.timeout(120_000);
    // ...
});

// Vitest: the helpers join Vitest's context, and native options sit between the name and the function
scenario('Bulk import completes', { timeout: 120_000, retry: 2 }, async ({ given, onTestFinished }) => {
    onTestFinished(() => importQueue.drain());
    // ...
});

// Playwright: the helpers join Playwright's fixtures, named in a destructured first parameter, and `testInfo` follows
scenario('Bulk import completes', { annotation: { type: 'issue', description: 'IMPORT-42' } }, async ({ given, page }, testInfo) => {
    testInfo.setTimeout(120_000);
    // ...
});
```

| Runner | Native test | Scenario | Native options |
|---|---|---|---|
| [Mocha CLI](../guides/mocha.md#native-arguments-and-options) | `async function () { this.timeout(…) }` | `async function ({ given }) { this.timeout(…) }` | None: set timeouts and retries through `this` |
| [Vitest](../guides/vitest.md#native-arguments-and-options) | `async ({ expect, onTestFinished }) => …` | `async ({ given, span, expect, onTestFinished }) => …` | Vitest's `TestOptions`, such as `timeout` and `retry` |
| [Playwright](../guides/playwright.md#native-arguments-and-options) | `async ({ page }, testInfo) => …` | `async ({ given, span, page }, testInfo) => …` | Playwright's test details: `tag` and `annotation` |
| [WebdriverIO](../guides/webdriverio.md#native-arguments-and-options) | `async function () { this.timeout(…) }` | `async function ({ given }) { this.timeout(…) }` | None: it runs Mocha, so set timeouts and retries through `this` |

- **Reserved names.** In the first parameter, `given` and `span` belong to Exempla, and so does `example` in an example's test function.
- **Mocha's context is `this`**, so an arrow function has none, as in native Mocha. There is no `done` callback, because Exempla awaits the promise a function returns.
- **Prepared by the framework's own rule.** A framework that prepares native arguments on demand, as Playwright prepares fixtures, prepares every one the test function names. A form the framework refuses in a native test, such as a first parameter Playwright cannot read names from, is refused in a scenario too.
- **The framework's behaviour.** What the native arguments and options do is up to the framework, never Exempla. Each runner's guide covers its own.
- **Typed by the entry point** named in the project's tsconfig `types`, as the framework types a native test. `NativeArguments` is the native test function's parameter list, empty on Mocha, and `NativeOptions` is its options. With no entry point named, the first parameter holds only Exempla's helpers, and `this` and `NativeOptions` are `unknown`. With several named, each is the union of theirs.
- **Hooks are the framework's own.** They receive what the framework hands a hook, and Exempla adds nothing. A [span](#spans) puts a hook's work on the record.
- **The framework's skip is a declaration.** Before `given.met()`, `this.skip()` on Mocha, `skip()` on Vitest and `testInfo.skip()` on Playwright declare the precondition unmet, as [`given.unmet(reason)`](#declaring-a-precondition-unmet) does.

Every native option reaches the framework as given. These warrant care:

| Option | Caution |
|---|---|
| `skip`, `only`, `todo`, `tags`, and Playwright's `tag` | They decide what runs, which is the specification's job: use Gherkin tags and the [tag expression](./configuration.md#tag-filtering). A scenario the framework never starts reads `inconclusive` in the report |
| `fails`, and Playwright's `fail` annotation | The report reads the scenario's checks, not the expectation. A failing check reads `failed` while the runner reports the test passed. A test whose checks all pass reads `passed` while the runner fails it |
| `repeats` | Runs a passing scenario more than once. The report's [scenario status](./acceptance-report.md#a-scenario-or-example) is specified only for the executions a retry produces |
| `concurrent` | Applies the concurrent execution mode to one test, but Exempla supports concurrency only for the whole run ([execution modes](../guides/vitest.md#execution-modes)) |

The full behaviour is specified in [native-tests.feature](../../core/requirements/test-api/native-tests.feature).

## Where setup belongs

Put setup where its failure should show. The record carries the test function, and any work run in a [span](#spans) ([work in hooks](./execution-record.md#work-in-hooks)).

The framework awaits both places, so setup in either may be async. The feature and rule callbacks only register, and cannot be.

| Setup | Written in | A throw | On the record |
|---|---|---|---|
| Per-test state a scenario depends on, whether or not the feature file states it | the test function, above [`given.met()`](#preconditions-and-givenmet) | blocks the scenario: it reads `blocked`, with the cause on its execution | inside the execution, in the Given phase |
| Infrastructure the scenarios run on: a stub, a service, a store reset | a hook: `beforeEach` and `afterEach`, and Mocha's `before` and `after` or Vitest's and Playwright's `beforeAll` and `afterAll` | is the framework's to handle. A failing setup hook stops the framework running the scenarios beneath it, which read `inconclusive` with no execution. So does the framework's skip in a hook, though the runner prints the scenarios skipped: declare a skip in the test function, with [`given.unmet(reason)`](#declaring-a-precondition-unmet) | nothing of its own. Wrapped in a span, the work is on the record, cause included |

```typescript
rule('Account owners recover locked accounts by email', ({ scenario, span }) => {
    let mailCatcher: MailCatcher;

    before(() => span('Start the mail catcher', async () => {    // infrastructure: a throw stops the rule's scenarios running
        mailCatcher = await startMailCatcher();
    }));

    scenario('Requesting a reset link', async ({ given, span }) => {
        const inbox = mailCatcher.inbox();
        const account = await registeredAccount(span, inbox);     // per-test state: a throw blocks the scenario
        await lockedAccount(span, account);
        given.met();

        await account.service.requestResetLink({ email: account.user.email });
        const mail = await inbox.nextMail();
        expect(mail.to, 'the email should go to the account owner').to.equal(account.user.email);
    });
});
```

- **Checks belong in the test function.** A scenario's status is read from what throws in its test function alone, a failed [soft assertion](#soft-assertions) included. A check in a hook reaches the runner's result and exit code, but not the report. So does an assertion count (`expect.assertions`, `expect.hasAssertions`), which the framework checks after the test function returns.
- **After hooks run after the test ends.** A failing after hook leaves the status of the scenario it followed standing. Each [runner's guide](../guides/) says what the runner does with the rest of the suite.
- **Logs follow the work.** A log in a test function lands on its execution, and a log in a span lands on the span. A log in a hook's work outside a span lands on the run. See [Logger attribution](./logger.md#attribution).

What the record holds around hooks is specified in [execution-record/every-fact-in-its-scope.feature](../../core/requirements/execution-record/every-fact-in-its-scope.feature). How the report reads a scenario a hook stopped running is in [every-scenario-accounted-for.feature](../../core/requirements/acceptance-report/every-scenario-accounted-for.feature).

## Spans

`span(label, work)` names a piece of work, in a test or a hook. Its interval, its logs and any error it throws go on the [execution record](./execution-record.md#the-events) and into the [acceptance report](./acceptance-report.md#the-shape).

```typescript
feature('user-sign-in', ({ scenario, rule }) => {
    scenario('User returns with an active session', async ({ given, span }) => {
        const { service, session } = await span('Sign in', () => signedInAccount());   // on this execution
        given.met();

        const { signedIn } = await service.resume(session);
        expect(signedIn, 'the returning user should be signed in').to.equal(true);
    });

    rule('Account owners recover locked accounts by email', ({ scenario, span }) => {
        before(() => span('Start the mail catcher', async () => {   // on the rule
            mailCatcher = await startMailCatcher();
        }));
        after(() => span('Stop the mail catcher', () => mailCatcher.stop()));   // on the rule

        // ...
    });
});
```

```typescript
type SpanFunction = <T>(label: string, work: (helpers: SpanHelpers) => T) => T;
type SpanHelpers = { span: SpanFunction };
```

Every callback hands out a `span` bound to its own feature, rule or execution. The span attaches there, wherever it is called:

| Handed out by | Attaches to |
|---|---|
| the feature callback | the feature |
| a `rule()` callback | the rule |
| a `scenario()` or `scenario.each()` test function | the execution |
| the work of a span | that span, as its child |

- **Where it came from, not where it runs.** A feature's span called inside a test attaches to the feature. A span called while another span is open is that span's child only if that span's work handed it out. In a `beforeEach` or `afterEach` hook, a feature's or rule's span attaches to that feature or rule, once per test, never to the test the hook serves.
- **Work inside a hook, never the hook.** Write `before(() => span(...))`, not `before(span(...))`, because frameworks inspect the function a hook is given.
- **Returns what the work returns.** Synchronous work gets a synchronous span, which returns the work's value or throws. Asynchronous work gets the promise at once, settling when the work does.
- **Changes nothing about the work.** A thrown value is recorded and rethrown untouched, so the test, the hook and the framework see what they would without the span. A span decides no status.
- **Ends as a test function does:** its work returned, called `given.unmet()`, or threw.
- **Logs** written while a span is open land on that span alone. See [Logger attribution](./logger.md#attribution).
- **Each call is a separate span.** A span in an `afterEach` is on the record once per test, each with its own `spanId`, interval, logs and error. The label groups them, as an OpenTelemetry span name does, but identifies none.
- **The label** is a string, neither empty nor whitespace only. Any other value fails the call before the work runs: `A span's label must be a non-empty string, received: [label]`.
- **Not while the callback runs.** A feature's or rule's span called directly in the callback, as the callback declares its tests, throws: `span("[label]") was called while the feature callback registers: call it in a hook or a test [test file path]`.
- **It records its own work, not the framework's result.** When a timeout cuts a test short, the work in its spans runs on. Each span ends late, reading as returned, or never, leaving a `null` end. Inside a test, `abandoned` on the execution's [`test-ended` event](./execution-record.md#the-events) shows the cut.
- **Not handed out** to root hooks and setup files, which run outside any `feature()`.

### Helpers and nesting

The work receives a `span` of its own, whose spans are its children. A helper takes a `span` from its caller, so it is written once and attaches wherever its caller's span does:

```typescript
import type { SpanFunction } from 'exempla';

export const lockedAccount = (span: SpanFunction, account: Account) =>
    span('Lock the account', async () => {
        const { message } = await failSignIn(account, 3);
        expect(message, 'the third failed attempt should lock the account').to.equal('Account locked');
    });

export const receivedResetLink = (span: SpanFunction, account: Account, inbox: Inbox) =>
    span('Receive a reset link', async ({ span }) => {
        await lockedAccount(span, account);                                       // child of Receive a reset link
        await account.service.requestResetLink({ email: account.user.email });
        return linkIn(await inbox.nextMail());
    });

// in a test: on the execution
await lockedAccount(span, account);
```

Because the work receives `{ span }`, a function passed by reference receives it too: `span('Stop the mail catcher', stopMailCatcher)` calls `stopMailCatcher({ span })`. Pass an arrow unless the function is written to take it.

What `span` does with its work is specified in [spans.feature](../../core/requirements/spans.feature). What the record carries is in [complete-record.feature](../../core/requirements/execution-record/complete-record.feature) and [every-fact-in-its-scope.feature](../../core/requirements/execution-record/every-fact-in-its-scope.feature), and how the report presents it in [every-diagnostic-in-its-entry.feature](../../core/requirements/acceptance-report/every-diagnostic-in-its-entry.feature).

## Preconditions and `given.met()`

Every test has one **Given phase**: the setup that establishes the world the scenario needs, its [Background](./gherkin.md#backgrounds) included. `given.met()`, the marker, ends it and begins the **behaviour phase**. Put the marker wherever setup truly finishes.

```typescript
scenario('Email address already registered', async ({ given }) => {
    const service = createAuthService();
    const first = await service.register(user);
    expect(first.registered, 'the email address should be registered').to.equal(true);    // throws here → the test is blocked
    given.met();

    const { registered } = await service.register(user);
    expect(registered, 'no account should be created').to.equal(false);                    // throws here → the test fails
});
```

- An error before `given.met()` **blocks** the test. The runner fails it with the thrown value, as it fails any test, so broken setup fails the run. The execution's [`test-function-ended` event](./execution-record.md#the-events) carries the value in the `given` phase, so the report reads the scenario `blocked`. An error-level log event names the block on the console.
- An error after `given.met()` **fails** the test through the framework's normal failure path.
- The call is mandatory, exactly once per test. Omitting it fails the test with `given.met() was not called during test`; a second call fails it with `given.met() may only be called once per test`.
- Where the marker falls is yours to get right. Exempla enforces the count and nothing more. Setup that runs after the marker is part of the behaviour phase, so its errors fail the test rather than blocking it.

### Declaring a precondition unmet

`given.unmet(reason)` declares that the world the scenario needs does not exist. The test is skipped with the stated reason. The record shows the test ended `given-unmet` rather than threw, so the skip reads as deliberate, not broken. Use it for scenarios that apply only under some condition of the environment, such as a feature flag, a reachable sandbox or a platform capability:

```typescript
scenario('Payment is retried through the fallback provider', async ({ given }) => {
    const flags = await featureFlags.fetch();
    if (!flags.fallbackProvider) {
        given.unmet('fallback provider flag is disabled in this environment');
    }
    given.met();

    // action and assertion
});
```

- The reason is mandatory. The execution's [`given-unmet` event](./execution-record.md#the-events) carries it, and a warn-level log event records it: `Test skipped because the test precondition was declared unmet: <reason>`. Warn sits below the default [console level](./logger.md#recording-and-mirroring), so the report always carries the reason, but the console shows it only at a lowered console level.
- The call never returns: its return type is `never`. TypeScript narrows through a `never` call only when the callee has an explicit type, which a destructured `given` lacks. Where the code after the call relies on that narrowing, write `return given.unmet(reason)`.
- It is valid anywhere before `given.met()`. After the marker it is a framework error: `given.unmet() may not be called after given.met()`.
- The call works by throwing. Setup that catches broadly, such as a helper wrapping its work in a catch-all, swallows the declaration, and the test carries on.

The framework's own skip declares the precondition unmet too, wherever `given.unmet()` would:

- It is `this.skip()` on Mocha and WebdriverIO, `skip()` on Vitest, and `test.skip()`, `testInfo.skip()` or their `fixme` forms on Playwright.
- The record carries the reason the skip was given. A skip given none, as every skip on Mocha is, records a fixed reason: `native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests`.
- After the marker it is a framework error, which fails the test on the runner too: `A native skip may not be called after given.met()`.

Each runner's guide covers its skip ([Mocha CLI](../guides/mocha.md#native-arguments-and-options), [Vitest](../guides/vitest.md#native-arguments-and-options), [Playwright](../guides/playwright.md#native-arguments-and-options), [WebdriverIO](../guides/webdriverio.md#native-arguments-and-options)).

The runner's console does not tell a blocked test from a failed one. Mocha prints a skipped test as pending, as it does scenarios with no test, and Vitest, Playwright and WebdriverIO print it as skipped. The [execution record](./execution-record.md#reading-the-record) carries the distinction.

The full behaviour is specified in [precondition-validation/](../../core/requirements/precondition-validation/).

### Soft assertions

A soft assertion, such as `expect.soft` on Vitest, Playwright or WebdriverIO, records its failure and lets the test function run on, so one run reports every mismatch. Exempla counts a failed soft assertion as a check that threw. It throws the failure at the next `given.met()` or `given.unmet(reason)` call, or as the test function returns, so it reads as a throw at that point would.

```typescript
scenario('Email address already registered', async ({ given, expect }) => {
    const service = createAuthService();
    const first = await service.register(user);
    expect(first.registered, 'the email address should be registered').toBe(true);
    given.met();

    const { registered, message } = await service.register(user);
    expect.soft(registered, 'no account should be created').toBe(false);
    expect.soft(message, 'the user should be told registration failed').toBe('Registration failed');
});
```

| The soft assertion fails | Exempla throws it | The scenario reads |
|---|---|---|
| Before `given.met()` or `given.unmet(reason)` | At the call, so nothing after it runs | `blocked` |
| After `given.met()` | As the test function returns | `failed` |
| Before the test function throws | With the throw | By the phase of the throw |
| Before the framework cuts the test function short | Never | `inconclusive` |

- A single failed check is thrown as itself. Several, a throw included, are thrown together as one `AggregateError`, `[count] failed checks`, holding each in the order it failed. The runner fails the test, and the execution's [`test-function-ended` event](./execution-record.md#the-events) carries what Exempla throws.
- Only soft assertions made in the test function count. One in a hook stays out of the status, as a throwing check there does. A retried test is not charged with an earlier execution's failures.
- A soft assertion left unawaited, which settles after the test function returns, misses every call. It counts only on the runner.
- Mocha's ecosystem offers no soft assertions, so a Mocha test fails only by throwing.
- On WebdriverIO, a failed `expect.soft` fails a scenario, but the testrunner passes a native test with one ([WebdriverIO guide](../guides/webdriverio.md#when-something-fails)).

Claims: [every-check-counts.feature](../../core/requirements/test-api/every-check-counts.feature) for how a failed soft assertion counts. One that fails before the precondition is resolved is in [precondition-validation/](../../core/requirements/precondition-validation/) for the runner's result, [execution-record/complete-record.feature](../../core/requirements/execution-record/complete-record.feature) for the record, and [one-answer-per-scenario.feature](../../core/requirements/acceptance-report/one-answer-per-scenario.feature) for the report.

## Binding validation

As each test file loads, before any of its tests executes, Exempla checks that the test file mirrors the feature file:

- The test file makes one [`feature()`](#feature) call, naming its mirrored path.
- Every `scenario()` and `rule()` title must match its counterpart in the feature file, within the same feature or rule.
- Every `scenario.each` example's `name` must match a row in the scenario's Examples table. A row with no matching example has no test.
- A scenario's Examples table fixes its call form. A scenario with rows is implemented with `scenario.each()`, and one without rows with `scenario()`. The wrong form is a mismatch.
- No two scenarios in a test file may share a name, whichever call form each uses. A duplicate is a mismatch.
- Every feature and rule callback registers synchronously. A callback that returns a promise, `async` included, is a mismatch. Its async work belongs in a hook or the test function ([where setup belongs](#where-setup-belongs)).
- Every `scenario()`, `scenario.each()` and `rule()` call is made while its own callback runs. A call from a test or a hook throws there, failing that test or hook. A call from another rule's callback, or the feature's `scenario` called inside a rule's callback, is a mismatch.

A mismatch fails the run, and the test file runs none of its tests. Whether other files' tests run depends on where the runner loads files:

| Runner | Other files' tests |
|---|---|
| Mocha serial, Playwright | None execute: files load before any test runs, and the failure ends the run |
| Mocha parallel, Vitest, WebdriverIO | Still run, in the workers that load them |

The error names the offending test. The message states the problem first and ends with the test file to open, in brackets:

```
Exception during run: Error: Feature: "User Registration" contains tests with no matching scenario in the feature file: "New user registers with valid detail" [tests/user-registration.spec.ts]
```

Validation runs one way. A scenario, rule or example with no matching test does not fail the run. It reads `unimplemented` instead, as a [scenario with no test](#scenarios-with-no-test), so a specification can be written ahead of its tests. The full matching rules are specified in [binding-validation/](../../core/requirements/binding-validation/).

## Run order

Vitest and Playwright run and print tests in the feature file's order, whatever order the test file declares them in.

Mocha, and WebdriverIO, which runs Mocha, differ in one respect. Mocha runs a suite's own tests before its child suites, and a parameterised scenario is a child suite. So its group runs and prints after the plain scenarios in its feature or rule. Within each group, feature-file order holds, and a parameterised scenario's tests run in its Examples table's row order.

The [execution record](./execution-record.md) and the [acceptance report](./acceptance-report.md#the-shape) follow the feature file on every runner. The snapshot is in feature-file order, and every event is addressed by coordinates rather than by position.

Writing tests in feature-file order keeps the two files easy to read side by side. The order they are written in never changes the run.

## Scenarios with no test

Where a test file binds the feature file, every scenario with no matching test becomes a placeholder test the framework does not run. It sits in its feature-file position, titled with a `(no test)` suffix.

- A parameterised scenario with no test gets one placeholder per Examples row, nested in a suite named after the scenario. A partly implemented one gets a placeholder for each row with no example, beside the implemented tests, in the table's row order.
- A rule with no `rule()` call has its suite created by Exempla, holding a placeholder per scenario.
- [Tag filtering](./configuration.md#tag-filtering) applies to placeholders exactly as to tests, so an excluded scenario leaves no trace.

In the execution record, these scenarios are in the `binding` event's `unimplemented` set ([execution record](./execution-record.md#the-events)).

A runner's console summary counts placeholders among the tests it did not run. Read coverage from the [acceptance report](./acceptance-report.md#reading-coverage), which reads such a scenario `unimplemented`, distinct from a skipped one.
