# Test API

## Motivation

Gherkin requirements are valuable: structured, human-readable, and precise enough to enforce programmatically. The step-definition layer Cucumber traditionally puts between Gherkin and test code is not; the full argument is in the [Design Philosophy](../../docs/design-philosophy.md). Exempla discards that layer for a direct binding. Each test file declares the feature file it implements, and each `scenario()` call maps to a scenario name in it. Exempla parses the Gherkin, validates the binding, and registers the tests with the test framework. There is no glue code, no shared state and no indirection.

Without Exempla, the alternative is plain framework suites with no structural link to requirements: nothing connects a test to a requirement, stops its name drifting, or checks the requirement exists. [Binding validation](./binding-validation.md) closes that gap. The test API turns the binding into executed tests. The test is still a plain function and the requirement is still a Gherkin file; Exempla enforces the link between them.

A test library that dictates how its tests are executed forfeits the ecosystem its users already rely on. Reporters, IDE integrations, CI tooling, watch modes and parallelisation are all features of the test runner, not of the specification layer. Exempla is a plugin for the team's own test framework rather than a replacement for its runner. So a suite built on it runs wherever that runner runs: sequentially, in parallel across workers, from the CLI, or inside an IDE. That only holds if Exempla's own machinery makes no assumptions the execution model breaks. Parallel mode runs each spec file in an isolated worker with no shared memory, so nothing in the registration or reporting path can depend on in-process shared state.

A binding needs only names: the test file names its feature file, and each test names its scenario. Nothing in that link asks a test file to look like the feature file it implements. Bound by names alone, each test file would take whatever layout its author chose, and every test would still answer to its requirement. The reader pays for that freedom. The requirement, its test and the runner's output would each be laid out differently, so moving between them means rebuilding one from another.

So the test file takes the feature file's shape: `feature()` for the feature, `rule()` for each rule, `scenario()` for each scenario. It also takes the feature file's place: the test file sits at the feature file's path below the test root, and `feature()` names that path. The author already holds that shape from writing the requirement, so it takes no learning, and the runner's output reads the same way.

The Gherkin `Rule` keyword names a business invariant: a statement about what must always be true across a class of situations. Scenarios grouped under a rule are concrete examples that verify the invariant holds. The rule supplies context that individual scenario titles don't need to repeat, and the grouping communicates at a glance which behaviours belong together and why. The primary value of rules lives in the requirements layer: coherence, comprehension, and the discipline of stating invariants explicitly.

Without a `rule()` primitive in the test code, those benefits stop at the feature file. The test side is flat, with scenarios that belong to different business rules registered at the same level:

```gherkin
Feature: User Registration
    Scenario: New user signs up with valid details

    Rule: Invalid inputs are rejected before any resources are created
        Scenario: Empty email address
        Scenario: Email already registered
```

```typescript
feature('user-registration', ({ scenario }) => {
    scenario('New user signs up with valid details', async ({ given }) => {
        given.met();
        // ...
    });

    // These two scenarios belong to a business rule,
    // but nothing in the test code expresses that relationship
    scenario('Empty email address', async ({ given }) => {
        given.met();
        // ...
    });

    scenario('Email already registered', async ({ given }) => {
        given.met();
        // ...
    });
});
```

The feature file says "these scenarios prove the same invariant." The test code says "these are three tests at the same level." The grouping is lost, and with it the coherence benefits that rules provide in the requirements.

Mirroring the rule structure on the test side preserves those benefits where they matter next:

- **Test output.** Results grouped by business rule. When a scenario fails, the rule name in the test output immediately communicates which invariant is violated, not just which test broke.
- **Collective scope.** Related scenarios share a framework suite, giving them a natural boundary for shared hooks and setup.
- **Navigation.** The test file's shape matches the feature file's shape. Moving between the two is immediate: no mental reconstruction of which scenario belongs to which rule.
- **Structural validation.** Binding validation can enforce that scenarios are registered under the correct rule. A test registered at the wrong structural level is caught.

When multiple scenarios share the same Given/When/Then structure but differ only in which logical branch they exercise, duplicating the full scenario creates maintenance burden and obscures the shared pattern. Gherkin addresses this with a parameterised scenario: the shared structure is written once, and an `Examples:` table names the classes of input that exercise it.

```gherkin
Scenario: Invalid collection name
    Given there are no existing collections
    When the user attempts to create a collection with an <invalid name>
    Then the name is rejected

    Examples:
      | invalid name                  |
      | Name with special characters  |
      | Name exceeds maximum length   |
      | Empty name                    |
```

The test code needs an equivalent mechanism. Without one, the test file must either duplicate the test function across three `scenario()` calls (mirroring the feature-file duplication) or extract a helper and call it three times, hiding the shared structure behind indirection. `scenario.each()` lets authors define the structure once and supply the concrete values per example.

Exempla registers every test on the framework itself, so it decides what the consumer's function receives. Without native arguments, a scenario's test function receives Exempla's helpers and the framework's per-test context, and nothing else the framework offers at registration or as an argument reaches it.

A Playwright team writes its tests against fixtures:

```typescript
test('New user signs up with valid details', async ({ page }, testInfo) => {
    await page.goto('/register');
    // ...
});
```

The same test as a scenario has no `page`. Playwright sets up only the fixtures a test function's first parameter destructures, and the function it sees is Exempla's, not the consumer's:

```typescript
scenario('New user signs up with valid details', async ({ given, span }) => {
    // no page, browser or request: the team launches and tears down a browser by hand,
    // losing Playwright's per-test isolation, tracing and video
});
```

The same gap opens on every framework that takes something at registration:

- **Fixtures.** Playwright's built-in fixtures, and custom fixtures on Playwright and Vitest, are chosen by the function's signature.
- **Registration options.** Vitest fixes a test's timeout and retries when it is registered, so a scenario can take only the project-wide setting.

Hooks have no such gap. They are the framework's own, registered natively, so they already receive everything the framework hands a hook.

A runner a team cannot use at full power is a runner they will not adopt Exempla on. The [driver design](../../adapters/driver/design.md) makes the runner the team's choice, made for the system rather than for Exempla; native arguments make that choice cost nothing. Every scenario gets the full power of the framework's own tests, under the execution model the specification shapes: the specification owns what runs and what its result means, and the framework owns how each function runs ([driver](../../adapters/driver/design.md), AC4).

A scenario's test is the author's own code, written with the framework's own checks, so a check the framework counts must count for the claim too. Not every check throws. A soft assertion records its failure and lets the test run on, so one run reports every mismatch. It is a standard pattern: Vitest offers `expect.soft`, and Playwright's docs teach it for checking a page in one pass:

```typescript
scenario('User submits an address missing the @ symbol', async ({ given }) => {
    await registrationPage.load();
    given.met();

    const response = await registrationApi.submit({ email: 'foo.example.com' });
    expect.soft(response.status).toBe(422);
    expect.soft(response.body.code).toBe('INVALID_EMAIL');
    expect.soft(await accounts.count()).toBe(0);
});
```

Read only from what throws, every check above can fail and the test function still completes: the runner fails the test while the report reads the claim `passed`. The author did everything right, and the report contradicts the test they wrote. A soft assertion in setup has the same gap: a throwing check there blocks the test, and a soft one lets the test run on against a world that was never established.

The binding also decides how a run presents. If registration followed the test file's call order, a test file written out of order would produce a run that reads differently from the feature file it implements: a second ordering of the same scenarios, authored by nobody. The specification is the single source of truth for what the system does, so it is also the single source of the run's shape.

Binding validation is deliberately uni-directional: a test without a requirement fails the run, but a scenario without a test is permitted, so specifications can be written ahead of their implementation. That keeps the feature file usable as a planning tool, and it makes the planned work invisible. Without placeholders, a scenario with no test appears nowhere: not in the console, not in the report. The run says nothing about the difference between "verified" and "never checked".

Every scenario is a claim about behaviour, and a green run is supposed to mean the documentation still describes reality. A suite covering two of a feature file's six scenarios prints two ticks and reads exactly like a finished feature:

```
  User Registration
    ✔ New user signs up with valid details
    ✔ User submits an email that is already registered

  2 passing (5ms)
```

Nothing in that output says four claims were never exercised. The only way to see the gap is to diff the feature file against the test file by hand, or to build a coverage tool that parses the feature files again beside the report. An unverified claim you cannot see is worse than a missing feature: it looks like a verified one.

Registration already parses the feature file, matches each definition to its test, and walks the definitions in order, so every scenario with no test bound to it is known, with its position in the file, before any test runs. Surfacing it makes the run and its report honest about the whole specification: what passed, what failed, what did not run, and what no test was bound to.

## Story: Specification-Shaped Tests

As a tester, I want each test file shaped like the feature file it implements, so that I move between a requirement, its test and its result without translating between them

### Acceptance Criteria

- AC1: A test file binds its feature file by the path the two share below their roots, with neither root nor suffix
- AC2: Each test is reported under its feature's name, with its scenario's name
- AC3: Each rule is a suite of its own, named for the rule, holding its scenarios and its parameterised scenarios' suites, while top-level scenarios sit directly under the feature
- AC4: Each test file sits at its feature file's path below the test root, however deeply nested, and whether or not the two trees share a root

### Notes

- A test registered at a level its feature file does not place it fails [binding validation](./binding-validation.md)

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/specification-shaped-tests.feature`](../requirements/test-api/specification-shaped-tests.feature) | [`test-api/specification-shaped-tests.spec.ts`](../tests/acceptance/specs/test-api/specification-shaped-tests.spec.ts) |

## Story: Runner's Own Tests

As a tester, I want each scenario to run as one of my runner's own tests, so that my runner, its reporters and its execution modes treat it as any other test of mine

### Acceptance Criteria

- AC1: A scenario's test passes, fails or is skipped on the runner as its test function decides
- AC2: The runner's results count every scenario's test, within a test file and across test files
- AC3: Hooks run in their lifecycle phase around a scenario's test, whether declared for its feature or for its rule

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/runners-own-tests.feature`](../requirements/test-api/runners-own-tests.feature) | [`test-api/runners-own-tests.spec.ts`](../tests/acceptance/specs/test-api/runners-own-tests.spec.ts) |

## Story: Every Check Counts

As a tester, I want every check I write with my framework to count for the claim, so that the report never contradicts the test I wrote

### Acceptance Criteria

- AC1: A failed soft assertion after the precondition is met fails the test, as a throwing check does
- AC2: A test's error carries every check that failed in it, soft or thrown, in the order they failed: a sole failure as itself, several together as one error, none left out
- AC3: A test the framework abandons stays `inconclusive`, whatever soft assertions failed in it
- AC4: Only soft assertions made in the test function count: one in a hook, or in an earlier attempt, does not
- AC5: A scenario's status follows its claim, not the framework's expectation for the test: an expected failure whose checks all pass reads `passed`, and one whose check fails, soft or thrown, reads `failed`
- AC6: Soft assertions count on every runner that offers them

### Notes

- A failed soft assertion before the precondition is resolved blocks the test: [Precondition Validation](./precondition-validation.md) AC12 and [Declared Unmet Preconditions](./precondition-validation.md#story-declared-unmet-preconditions) AC7
- Relies on the driver reading the failures the framework holds: [`driver.feature`](../../adapters/driver/requirements/driver.feature)

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/every-check-counts.feature`](../requirements/test-api/every-check-counts.feature) | [`test-api/every-check-counts.spec.ts`](../tests/acceptance/specs/test-api/every-check-counts.spec.ts) |

## Story: Specification Order

As a test author, I want the run and its report to follow the feature file's order, so that results read like the specification

### Acceptance Criteria

- AC1: Plain scenarios execute in the order they appear in the feature file, regardless of the order of calls in the test file
- AC2: Parameterised scenarios execute in the feature file's order relative to each other
- AC3: Rules execute in the order they appear in the feature file
- AC4: A parameterised scenario's tests execute in its Examples table's row order, regardless of the order of the examples array

### Notes

- Gherkin places a feature's own scenarios before its rules, so rules trailing their sibling scenarios follows the file
- The report follows the feature file's order by [Requirements View](./acceptance-report.md#story-requirements-view) AC1

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/specification-order.feature`](../requirements/test-api/specification-order.feature) | [`test-api/specification-order.spec.ts`](../tests/acceptance/specs/test-api/specification-order.spec.ts) |

## Story: Parameterised Scenarios

As a tester, I want to define a parameterised scenario once and supply its examples in test code, so that I can test multiple variations of the same behaviour without duplicating requirements or test code

### Acceptance Criteria

- AC1: A parameterised scenario generates one test per example
- AC2: Generated tests are grouped in a suite named after the scenario
- AC3: Each test is named after its example
- AC4: The example's parameters are available, fully typed, in the test function
- AC5: A failing example fails only its own test
- AC6: Sibling examples still run
- AC7: Hooks in scope run around each example's test

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/parameterised-scenarios.feature`](../requirements/test-api/parameterised-scenarios.feature) | [`test-api/parameterised-scenarios.spec.ts`](../tests/acceptance/specs/test-api/parameterised-scenarios.spec.ts) |

## Story: Native Tests

As a tester, I want each scenario to take everything the framework gives its own tests, so that each scenario has the framework's full power, as a native test would

### Acceptance Criteria

- AC1: A scenario's test function and an example's test function each receive the native arguments of their test, as the framework hands them to a native test
- AC2: Exempla's helpers join the framework's first argument, under names reserved for them
- AC3: The framework prepares every native argument the test function asks for
- AC4: Native arguments are typed as the framework types them
- AC5: Every native argument keeps the position the framework gives it
- AC6: The native arguments a function asks for are read by the framework's own rule, Exempla's reserved names aside: what the framework would refuse on a native test it refuses here, and what it would accept works
- AC7: `scenario()` and `scenario.each()` accept the native options of a test, and hand them to the framework as given
- AC8: Exempla makes no claim on what a native option does

### Notes

- Native arguments: what the framework hands a native test function
- Reserved names: `given` and `span`, and `example` in an example's test function
- On Mocha, a native test's first argument is the `done` callback, which is not supported, so Exempla's helpers stand alone in the first parameter. The context arrives bound to `this`, as it does natively, so an arrow function has no context
- Per-test context: the framework's object describing the running test (Mocha's context, Vitest's context, Playwright's `testInfo`), one native argument among several
- Native options: what the framework takes when a test is registered. Vitest takes an options argument and Playwright its details
- Mocha takes no native options: a scenario sets `this.timeout()`, `this.retries()` and `this.slow()` on the context, inside its test function
- Relies on the driver calling the test function and reading argument names: [`driver.feature`](../../adapters/driver/requirements/driver.feature)

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/native-tests.feature`](../requirements/test-api/native-tests.feature) | [`test-api/native-tests.spec.ts`](../tests/acceptance/specs/test-api/native-tests.spec.ts) |

## Story: Scenarios Without a Test

As a tester, I want every scenario with no test in its test file shown in the run as a test that does not run, so that the run's own output shows what is not yet verified

### Acceptance Criteria

- AC1: A scenario with no test appears in the run's console output as a test the runner does not run, visibly distinguished from implemented tests
- AC2: A parameterised scenario with no test surfaces every Examples row individually
- AC3: A partially implemented parameterised scenario surfaces its rows with no example alongside its examples
- AC4: A rule with no counterpart in the test file surfaces each of its scenarios as having no test
- AC5: Scenarios with no test hold their feature-file position in the run

### Notes

- The report reads such a scenario `unimplemented` by [Every Scenario Accounted For](./acceptance-report.md#story-every-scenario-accounted-for), and a tag expression filters it by [Tag Filtering](./tag-filtering.md) AC9

### Specifications

| Requirement | Test |
|---|---|
| [`test-api/scenarios-without-a-test.feature`](../requirements/test-api/scenarios-without-a-test.feature) | [`test-api/scenarios-without-a-test.spec.ts`](../tests/acceptance/specs/test-api/scenarios-without-a-test.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Named for the construct it binds | `feature(path, callback)`, as `rule(name, callback)` and `scenario(name, test)` | Every level takes the same shape: a key, then what implements it, in a call named for the Gherkin construct. Rejected: an options object, `{ featureFile, feature }`, which hides the file level's key inside the call's argument, unlike every level below it |
| The test file names its feature file | `feature()` takes its mirrored path, though the layout already fixes it | The key tells the reader which feature the page binds without finding the file in the tree, even with many files open. It gives the outermost call a key, as every construct nested in it has. It is also the reader's first sight of the mirrored path, which keys each feature in the report. Rejected: a bare `feature(callback)` reading the path from the file's location, which also needs the loading file before the suite exists, a moment not every runner exposes. Cost: a move or rename edits the call, though a stale path is refused |
| Keyed by path, not by name | `feature()` takes the mirrored path, where `rule()` and `scenario()` take a name | The path already identifies the feature, so a name would be a second key beside it. Feature names are free text, so as a key they would stretch the opening line and invite slips. Rejected: the feature's name, which every worker would also have to index to its path |
| The path is the part both trees share | `checkout/payment`, with neither root nor suffix (Specification-Shaped Tests AC1) | It reads the same from either file, and resolves from the configuration, so no test file depends on where the runner was launched. Rejected: the path from the working directory, which repeats the requirements root in every test file. Rejected: the path with its suffix, `checkout/payment.feature`, which names one tree's suffix in a key both trees share |
| The test file mirrors the feature file | `feature()`, `rule()` and `scenario()` nest as Feature, Rule and Scenario do | The author already holds the feature file's shape, so a test file in that shape takes no learning, and the runner's output reads like the requirement. Rejected: a binding by names alone, which links every test to its requirement but leaves each test file laid out by its author, so every reader rebuilds the mapping. Cost: tests cannot be grouped other than as the requirements group them |
| The test function types are exported by name | `ScenarioTestFunction` for a scenario's test function, `ExampleTestFunction<T>` for an example's | An author factoring a shared test function into a helper needs a name for its type. Rejected: `TestFunction`, which shadows `Mocha.TestFunction` from `@types/mocha` and invites a silent mis-import |
| The feature callback is synchronous | `feature(path, (helpers: FeatureHelpers) => void)` | Registration does no async work, and a framework such as Mocha calls a suite callback without awaiting it. A synchronous callback has registered every test by the time it returns. Rejected: an async callback, whose tests would register after the framework has collected the suite |
| Plugin, not runner | Exempla loads where the runner loads plugins; it does not replace the runner or wrap its CLI | Users keep their runner's options, reporters and execution modes, and the tools built on the runner stay in reach, since Exempla adds no CLI of its own. Exempla owns how tests are registered, never how they execute. Rejected: a runner or CLI of Exempla's own, which every reporter, IDE and CI integration would then have to support |
| No shared in-process state | Each `feature()` call collects its tests in its own closure | Each call is self-contained, so parallel modes need no coordination between workers. Rejected: a module-level registry spanning files, which a parallel run splits across workers |
| Execution mode proved suite-wide | The acceptance suite runs every scenario in every execution mode, and no scenario names a mode | The commitment is that Exempla behaves identically in every mode, which only running every scenario in every mode proves. Rejected: a scenario per mode, which proves that one scenario in that mode and nothing else |
| A rule is a nested framework suite | Each rule registers a suite through the driver (Specification-Shaped Tests AC3) | The framework already nests suites, so rule grouping in its output, hook scoping and reporter support come with no machinery of Exempla's. Rejected: the rule name as a prefix on each test title, which groups nothing and scopes no hooks |
| Names in the feature file, values in the test | A row's first cell names an example; its values live in the test's `examples` array | The row names are the classes the requirement claims, and they join the two files. Concrete values are instances, which belong in the test. Rejected: values in the table, as Cucumber substitutes them, which puts instances in the requirement and leaves them untyped. Rejected: names only in the test, which leaves the link unenforced |
| `scenario.each(options)` | A method on `scenario`, taking `{ name, examples, test }` | It names the mechanism, one test per entry, after the ecosystem's `test.each`, and adds no top-level export. Rejected: `scenario.outline()`, which names a keyword Exempla treats as equivalent to `Scenario` |
| A suite per parameterised scenario | The examples' tests nest in a framework suite named after the scenario (Parameterised Scenarios AC2) | The framework's nesting is the shape a specification already has, one level deeper: feature, rule, scenario, example. Rejected: flat tests titled `<scenario> - <example>`, whose provenance rests on a convention and whose titles can collide. Cost: a tool that prints a bare test title without its suite shows only the example name |
| Further columns draw no warning | A column beyond the first is carried as content, with neither a warning nor an error | A multi-column table is valid Gherkin, and a further column can carry a per-row contract literal, such as a pinned error message. Rejected: an error, which refuses a valid specification. Rejected: a warning, which fires on every run of a deliberate table and trains readers to ignore the channel |
| Cells are content, not data | No cell of an Examples row beyond its name, no data table and no doc string reaches the test function | Binding matches names, and the rest of the file states the claim, as step text does. Rejected: cells delivered on `example`, a translation layer: cells are strings, so tests convert them, and the converters grow into a shared library. Cost: a value the table states can drift from the one the test declares ([checked example values](../../backlog/issues/checked-example-values.md)) |
| Exempla's helpers join the first native argument | Native Tests AC2 and AC5 | Porting a native test adds names, not parameters: `({ page })` becomes `({ given, page })`. Rejected: a parameter of Exempla's own ahead of the native arguments, which adds a second destructuring to every function using fixtures, and a placeholder to every function using only native arguments. Cost: the helpers' names are reserved, and where the framework reads fixture names, the helpers must be destructured |
| An example's row is `example` in the first parameter | `({ given, example, page })` | The row is Exempla's data, delivered by `scenario.each()`, so it takes a reserved name beside the helpers. Rejected: the row's fields spread into the first parameter, where any field can collide with a helper or a fixture. Rejected: the row as a parameter of its own, which shifts every native argument's position (Native Tests AC5) |
| Native options pass as given, with no claim on what they do | Native Tests AC7 and AC8 | No option can make the report read greener than the truth: a test the framework never starts reads inconclusive, and a throw in the test function reads failed whatever the framework concludes. Rejected: a supported set, claimed or enforced option by option, which specifies the framework's behaviour and keeps every driver tracking its options. Cost: a scenario given `fails` reads failed where the runner reports it passed |
| Mocha's context is bound to `this` | On Mocha, a scenario's test function receives the context as `this`, and no parameter carries it | Mocha hands a native test its context as `this`, so a ported test keeps it there, and Native Tests AC5 holds on Mocha as on every runner. Rejected: the context as a parameter after the helpers, which keeps it within reach of an arrow function but adds a parameter Mocha does not have |
| The driver shapes the test function's arguments | The driver calls the test function with Exempla's helpers and its native arguments in its framework's shape (Native Tests AC2, AC5) | Only the driver knows whether its framework's first argument takes the helpers, as Vitest's context and Playwright's fixtures do, or whether the context is a receiver, as Mocha's is. So core never handles a receiver. Rejected: core shaping the arguments from a description each driver supplies, which teaches core every framework's layout |
| Native arguments and options are typed from the framework's own test type | Each entry point registers its framework's native types in the `NativeTypes` registry, derived from the framework's test type (Native Tests AC4) | A custom fixture then types through the same channel. Rejected: types written out by Exempla per fixture or option, which lag every framework release and cannot cover a consumer's own |
| A failed soft assertion counts as a throw | A failure the framework holds against the test function fails the claim, or blocks it in the Given phase (Every Check Counts AC1, Precondition Validation AC12) | The author wrote a check, the check failed, so the claim does not hold. Rejected: leaving soft assertions to the runner, which has the report read a claim green that its own checks broke. Rejected: an assertion helper of Exempla's own, which asks authors to rewrite checks their framework already offers |
| Thrown at the boundaries | Exempla throws the failures the framework holds at `given.met()`, `given.unmet()` and the test function's return | A failed check then reads exactly as a thrown one, on the record, in the report and on the runner, with no event field or status rule of its own, and the boundary gives it its phase. Rejected: carrying held failures on the `test-ended` event for the report to read beside the test function's facts, a second home for a failure that cannot tell the Given phase from the behaviour phase. Cost: the runner prints each failed soft assertion twice, the copy it holds and the one Exempla throws |
| Held failures, not the framework's status | Exempla reads the failures the framework holds; the framework's status for the test is on neither the record nor the report | Exempla assigns each status on its own terms, from the specification's side: does the claim hold? A framework's status carries notions that are not about the claim, such as an expected failure, and frameworks disagree on it where they hold the same failure. Rejected: the framework's status on the record, reconciled with the test function's facts, which imports each framework's notions and couples the report to them |
| Held failures start with the test function | Only failures the framework holds once the test function starts are read (Every Check Counts AC4) | A check in a hook stays out of the status, as a thrown one does, and a retry does not inherit an earlier attempt's failures. Rejected: every failure the framework holds, which counts a soft check in a before-each hook but not a throwing one |
| A throw carries the failures before it | A test function that throws after failed soft assertions throws them and the throw together (Every Check Counts AC2) | An earlier failed check is often the cause of the throw, so it belongs on the report beside the symptom. Rejected: the throw alone, which can show a symptom and hide its cause. Cost: the runner then receives the aggregate, not the thrown value unchanged |
| Several failures are one `AggregateError` | Several failed checks are thrown as one `AggregateError` (Every Check Counts AC2) | A test function concludes with one error, and the standard type for several keeps each failure whole, on the runner as on the record. Rejected: the first failure alone, which hides the rest. Rejected: a list of errors beside the error, a second place to look for the same answer |
| Registration follows the feature file | Registration walks the feature file's definitions and looks up each binding, so scenarios, rules and Examples rows run and report in the file's order | The run and the report read like the specification. Rejected: the test file's call order, which hands the run's shape to test authorship. Rejected: the report in execution order, which diverges across parallel workers and gives unimplemented scenarios no position at all |
| The order is unconditional | No configuration option | Acceptance tests must not depend on execution order: a suite that does has a latent defect that the file's order surfaces rather than creates. Rejected: an opt-out, which keeps a run shape the specification does not sanction for no identified consumer |
| Mocha's tests-before-suites display stands | Mocha shows a scope's plain tests before its parameterised scenarios' suites; the test API reference documents it and nothing works around it | Mocha runs a scope's tests before its child suites, and no option changes that. Rejected: wrapping each plain scenario in a suite of its own, nesting noise in every reporter. Rejected: advising authors to put parameterised scenarios last, which bends the requirements to the framework |
| A placeholder per scenario with no test | The definition walk registers each scenario with no test as a framework test the framework does not run: pending on Mocha and WebdriverIO, todo on Vitest, fixme on Playwright | It is the framework's own "specified, not implemented", so the console, reporters and IDE integrations show it with no work of Exempla's. Rejected: printing to the console alone, invisible to reporters and the report. Rejected: report entries alone, which leave the console silent |
| Placeholder titles end `(no test)` | Only placeholder titles are decorated; test and suite titles stay verbatim | Undecorated, a placeholder looks like a skipped test in the console. A placeholder appears only in a test file the run loaded, so `(no test)` is always true of it, in plain English. Rejected: `(unimplemented)`, the report's status, which on a test title reads as a claim about the system under test. Rejected: decorating suite titles, since a partly bound scenario's suite holds real tests too |
| Rows surface individually | A row with no example is a placeholder of its own, beside the examples in the scenario's suite (Scenarios Without a Test AC2, AC3) | A test covers a row, and validation checks a row, so the gap shows at the row. Rejected: one placeholder per scenario, which hides which rows are outstanding |
| Always on | No configuration hides placeholders | An off-switch reinstates the silence and splits the report contract: a reader could not trust a report to carry the whole specification. Planned work is hidden per scenario by tagging it and excluding the tag, which leaves a trail in the feature file. Rejected: an opt-out, and separate console and report switches that let the surfaces disagree |

## Out of Scope

- **Cross-file ordering.** Which feature runs first is the runner's test-file order.
- **Failures outside the test function.** A check in a hook, or a failing after hook, reaches the runner and not the scenario's status ([failure status gaps](../../backlog/issues/failure-status-gaps.md)).
- **Assertion counts.** The framework checks `expect.assertions` and `expect.hasAssertions` only after the test function returns, past every boundary, so an unmet count fails the test on the runner while the report reads the status the function earned.
- **Unawaited async soft assertions.** One that settles after the test function returns misses every boundary.
- **Further Examples columns as typed parameters.** Passing per-row contract literals to the test would let the asserted value be the specified value.
- **Example-level hooks.** `beforeEach` and `afterEach` hooks already run around each generated test.
- **Callback-style functions.** Exempla awaits the promise a function returns, so Mocha's `done` callback is not a native argument.
- **Options per example.** One `options` value is handed to the framework for every example of a `scenario.each()`.
- **Custom fixtures** (`test.extend` on Playwright and Vitest). They are native arguments, so they will arrive in the same shape; what remains is handing the extended test to Exempla: [custom fixtures](../../backlog/issues/custom-fixtures.md). Refusing a fixture that claims a reserved name comes with them, since no built-in fixture claims one.
- **WebdriverIO's positional options.** The testrunner's `it` takes `timeout` and `retries` as trailing positional arguments. A scenario on it takes no native options, as on Mocha, and sets both through Mocha's context.
- **Suite options** on `feature()` and `rule()`. They will follow the shape `scenario()` takes: native options between the key and the callback.
- **Feature files with no test file, or whose test file the run did not load.** The [snapshot](./execution-record.md#story-requirements-snapshot) puts them on the record, and the [acceptance report](./acceptance-report.md) reads them `unimplemented` or `unbound`. Nothing prints them in the run, since no test registers for them.
- **The runner's console counts.** The runner pools placeholders with tests that did not run, and Exempla leaves the runner's reporters as they are. The report separates them, so it is where to read them.

## Source

[`core/src/registration.ts`](../src/registration.ts) binds a test file through `feature(path, callback)`, and registers each binding in the feature file's order, and the placeholders. [`core/src/execution.ts`](../src/execution.ts) calls the test function through the driver, and throws failed soft assertions at each boundary, read through `heldFailures` on the [driver contract](../../adapters/driver/src/index.ts). [`core/src/types.ts`](../src/types.ts) holds the `NativeTypes` registry and the scenario types; [`core/src/entry-points/`](../src/entry-points) registers each runner's native types. Calling the test function and reading argument names are members of the driver contract, and each driver's native test type is derived in `adapters/driver/src/<framework>/driver.ts`.
