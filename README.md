# Exempla

> **Preview.** Exempla 0.9 is a preview: its contracts may change before 1.0.

Exempla binds tests to Gherkin feature files to form executable specifications: requirements that are checked by running them. There is no step-definition layer. Each test implements its scenario as a plain function.

Exempla is a plugin for the test framework you already use: Mocha, Vitest, Playwright or WebdriverIO. The feature file decides what runs and what each result means, and your test runner runs each test as it runs its own. Every scenario takes the arguments and options the framework gives its own tests, and the runner's reporters and execution modes work as they do for any test. The [known limitations](#known-limitations) list what does not carry over yet.

The project focuses on what the ecosystem lacks: targeted features that realise the full benefit of BDD.

## Basic Usage

Write a feature, in `requirements/user-registration.feature`:

```gherkin
Feature: User Registration

  Scenario: New user registers with valid details
    Given the user has an email address that is not already registered
    When the user registers with that email address
    Then an account is created for that email address

  Rule: Invalid registrations create no account

    Scenario: Email address already registered
      Given the user's email address is already registered
      When the user registers with that email address
      Then no account is created
      And the user is told: "Registration failed"

    Scenario: Invalid email address format
      When the user registers with <an invalid email address>
      Then no account is created
      And the user is told: "Enter a valid email address"

      Examples:
        | an invalid email address        |
        | an empty string                 |
        | an address missing the @ symbol |
        | whitespace only                 |
```

Bind some tests, in `tests/user-registration.spec.ts`:

```typescript
const user = { email: 'new@example.com', password: 'correct-horse-battery-staple' };

feature('user-registration', ({ scenario, rule }) => {
    scenario('New user registers with valid details', async ({ given }) => {
        const service = createAuthService();
        given.met();

        const { registered } = await service.register(user);
        expect(registered, 'the account should be created').to.equal(true);

        const { signedIn } = await service.signIn(user);
        expect(signedIn, 'the new account should sign in').to.equal(true);
    });

    rule('Invalid registrations create no account', ({ scenario }) => {
        scenario('Email address already registered', async ({ given }) => {
            const service = createAuthService();
            const first = await service.register(user);
            expect(first.registered, 'the email address should be registered').to.equal(true);
            given.met();

            const { registered, message } = await service.register(user);
            expect(registered, 'no account should be created').to.equal(false);
            expect(message, 'the user should be told registration failed').to.equal('Registration failed');
        });

        scenario.each({
            name: 'Invalid email address format',
            examples: [
                { name: 'an empty string', email: '' },
                { name: 'an address missing the @ symbol', email: 'new.example.com' },
                { name: 'whitespace only', email: '   ' },
            ],
            test: async ({ given, example: { email } }) => {
                const service = createAuthService();
                given.met();

                const { registered, message } = await service.register({ email, password: user.password });
                expect(registered, 'no account should be created').to.equal(false);
                expect(message, 'the user should be told to enter a valid email address').to.equal('Enter a valid email address');
            },
        });
    });
});
```

`feature('user-registration', …)` names the path the two files share below their roots. Every `scenario()` call is checked against the feature file ([binding validation](#binding-validation)). `given.met()` marks where the Given ends and the behaviour under test begins ([precondition validation](#precondition-validation)).

---

## Motivation
BDD and executable specifications allow teams to align on the behaviour of a system up front and continuously validate that it meets its commitments. Every scenario is a claim about behaviour, each claim is put to the test, and a green run shows that the documentation still accurately describes what happens in reality. This capability can bring serious value to the team, but the existing tooling does not fully deliver on its potential.

Cucumber popularised the idea, but put a layer of pattern-matched step definitions between requirements and tests. In practice that layer bends the requirements to suit the test infrastructure, so the tests drive the requirements instead of the other way around. Building and maintaining the step library also diverts QA effort from where it makes the most impact: defining behaviour, surfacing issues and writing effective tests.

The full reasoning lives in the [Design Philosophy](./docs/design-philosophy.md).

---

## Mission

The mission is to create the most effective tool for the job by maximally satisfying three objectives:

- **Agreement is enforced, not assumed.** The binding makes it impossible for the requirements and tests to silently diverge. Results are attributed to the requirements explicitly.
- **Expressive freedom is preserved.** The binding does not restrict the language of the requirements or constrain the mechanics of the tests. Neither test nor requirement compromises the other.
- **Usage is ergonomic and intuitive.** The binding adopts the structure of the requirements file: its features, rules, scenarios and examples. Syntax and conventions are minimal and never obscure what they represent.

Scope is derived from the objectives: a change earns its place by tightening enforcement, increasing freedom, or smoothing usage.

Nothing drifts. Nothing is lost. Nothing gets in the way.

---

## Supported environments

Supported means tested: every cell below is exercised against a packed release before it ships.

| | Supported |
|---|---|
| [Mocha](./docs/guides/mocha.md) | 10.3+ and 11.x |
| [Vitest](./docs/guides/vitest.md) | 5.0.1+ |
| [Playwright](./docs/guides/playwright.md) | 1.63+ |
| [WebdriverIO](./docs/guides/webdriverio.md) | 9.33.1+ in 9.x |
| Node.js | 24.22.1+ |
| OS | Linux, macOS |

Each of the four pairs a test framework, the API tests are written against, with a test runner, the tool that launches them. The [design philosophy](./docs/design-philosophy.md#why-a-plugin-not-a-test-runner) explains why Exempla is a plugin rather than a runner of its own.

### Known limitations

- **Runs narrowed inside a test file.** A title filter, `.only`, `--bail` or a shard that splits a test file reads the scenarios it passed over as `inconclusive`. Narrow a run whose report you read by test file or with the tag expression ([reading coverage](./docs/reference/acceptance-report.md#reading-coverage)).
- **Test locations.** No scenario reports its line in the spec file, so running a test by line finds nothing, and editor integrations cannot place a scenario ([Playwright](./docs/guides/playwright.md#running), [Vitest](./docs/guides/vitest.md#running)). On Mocha, a reporter that shows a test's code shows Exempla's wrapper ([Mocha CLI](./docs/guides/mocha.md#running)).
- **One test file per feature.** By design, a feature's scenarios live in the one test file at its mirrored path ([the mirror](./docs/reference/configuration.md#the-mirror)). Mocha and WebdriverIO spread work across workers only by file, so on those runners a feature's scenarios run in one worker, one after another. Playwright's `fullyParallel` and Vitest's concurrent mode run a file's tests in parallel ([Playwright](./docs/guides/playwright.md#execution-modes), [Vitest](./docs/guides/vitest.md#execution-modes)).
- **One project or capability.** A run takes one Vitest project, one Playwright project or one WebdriverIO capability ([Vitest](./docs/guides/vitest.md#execution-modes), [Playwright](./docs/guides/playwright.md#the-wiring), [WebdriverIO](./docs/guides/webdriverio.md#the-wiring)).
- **Custom fixtures.** A fixture defined with `test.extend` cannot reach a scenario ([Vitest](./docs/guides/vitest.md#native-arguments-and-options), [Playwright](./docs/guides/playwright.md#native-arguments-and-options)).
- **Test runs only.** Exempla supports the runner's test command: `mocha`, `vitest run`, `playwright test` or `wdio run`. Listing tests, dry runs, watch and UI modes, and editor integrations can empty the last execution record or append several runs to it ([unsupported processes](./docs/reference/configuration.md#unsupported-processes)).

---

## Getting started

A working project has three moving parts: the specification, a configuration file, and a runner.

**The specification** is the pair from [Basic Usage](#basic-usage): feature files holding the requirements, and the test files that bind them. The test tree mirrors the requirements tree, so each test file sits at its feature file's path below the test root ([the mirror](./docs/reference/configuration.md#the-mirror)). A common shape, with the wiring alongside:

```
├── requirements/               the feature files
│   └── user-registration.feature
├── tests/                      the tests bound to them
│   └── user-registration.spec.ts
├── exempla.config.ts           the Exempla configuration
└── …                           the runner's own config: see its guide
```

**The configuration file** is `exempla.config.ts` in the project root. Its default export is a plain object declaring the specification, and any other options:

```typescript
import type { Configuration } from 'exempla';

export default {
    specification: {
        requirements: 'requirements/**/*.feature',
        tests: 'tests/**/*.spec.ts',
    },
    executionRecordFile: 'output/acceptance.jsonl',
} satisfies Configuration;
```

The [configuration reference](./docs/reference/configuration.md) defines every option. `executionRecordFile` is where the run writes its [execution record](./docs/reference/execution-record.md). After the run, `acceptanceReport(path)` reads that record back in the shape of the requirements, with one status for the run ([acceptance report reference](./docs/reference/acceptance-report.md)). The runner's exit code stays the run's verdict, and the report gives the account behind it: which claims broke, what the run covered, and whether retries agreed ([the status and the exit code](./docs/reference/acceptance-report.md#the-status-and-the-exit-code)).

**The runner** executes the suite. Exempla is an ESM-only plugin, not a replacement runner, so the runner's options, reporters and execution modes still work. Each runner's guide names the settings Exempla requires or rules out. One line in the runner's own configuration loads Exempla's entry point. The entry point finds the configuration file and opens the run before any test file loads. Each runner's guide covers the packages, the wiring and the run:

- [Running under the Mocha CLI](./docs/guides/mocha.md)
- [Running under Vitest](./docs/guides/vitest.md)
- [Running under Playwright](./docs/guides/playwright.md)
- [Running under WebdriverIO](./docs/guides/webdriverio.md)

The report and the record follow the feature file's order, whatever order the test file declares the tests in ([run order](./docs/reference/test-api.md#run-order)). A complete, runnable project lives in [`examples/`](./examples/). It is installed and run against every packed release, so it always reflects a working setup.

---

## Features

Each feature links the reference page that defines its contract, the design document that motivates it, the feature file that specifies it, and the acceptance tests that validate it.

| Feature | What it does | Docs | Design | Requirements | Tests |
|---|---|---|---|---|---|
| Test API | Each scenario runs as a plain test, grouped under its rules, with a test per example of a parameterised scenario, in the feature file's order. Scenarios receive the arguments and options the framework gives its own tests, such as Mocha's context or Playwright's built-in fixtures. A scenario with no test appears as a placeholder test in the run. A failed soft assertion counts like any other failed check | [reference](./docs/reference/test-api.md) | [design](./core/design/test-api.md) | [features](./core/requirements/test-api/) | [specs](./core/tests/acceptance/specs/test-api/) |
| Binding validation | Every test must match a scenario in the feature file, and every example an Examples table row. The configuration declares where the feature files and test files live, each test file mirrors its feature file's path, and a defect in any feature file fails the run before a test executes | [reference](./docs/reference/test-api.md#binding-validation), [specification](./docs/reference/configuration.md#specification), [mirror](./docs/reference/configuration.md#the-mirror) | [design](./core/design/binding-validation.md) | [features](./core/requirements/binding-validation/) | [specs](./core/tests/acceptance/specs/binding-validation/) |
| Configuration | One configuration file per run, found by convention, validated before any test and shared by every process | [reference](./docs/reference/configuration.md) | [design](./core/design/configuration.md) | [features](./core/requirements/configuration/) | [specs](./core/tests/acceptance/specs/configuration/) |
| Tag filtering | Use tags to control which scenarios run | [reference](./docs/reference/configuration.md#tag-filtering) | [design](./core/design/tag-filtering.md) | [feature](./core/requirements/tag-filtering.feature) | [spec](./core/tests/acceptance/specs/tag-filtering.spec.ts) |
| Precondition validation | Block tests whose Given broke, skip those whose Given never applied | [reference](./docs/reference/test-api.md#preconditions-and-givenmet) | [design](./core/design/precondition-validation.md) | [features](./core/requirements/precondition-validation/) | [specs](./core/tests/acceptance/specs/precondition-validation/) |
| Execution record | Every fact a run observes, written to one file as it happens, so even a parallel, retried or killed run leaves a complete record. It opens with every feature file in the requirements set, as the snapshot | [reference](./docs/reference/execution-record.md) | [design](./core/design/execution-record.md) | [features](./core/requirements/execution-record/) | [specs](./core/tests/acceptance/specs/execution-record/) |
| Acceptance report | One call reads the record back in the shape of the requirements. Every scenario the tag expression selects has one status, `unbound` for one no test was bound to, and so does each rule, each feature and the run | [reference](./docs/reference/acceptance-report.md) | [design](./core/design/acceptance-report.md) | [features](./core/requirements/acceptance-report/) | [specs](./core/tests/acceptance/specs/acceptance-report/) |
| HTML report | The feature files, annotated with what the run showed, as one page that opens anywhere: every claim's status beside it, why a claim did not pass in the entry it belongs to, and a filter to the statuses a reader selects | [reference](./docs/reference/html-report.md) | [design](./tools/html-report/design.md) | [features](./tools/html-report/requirements/) | [specs](./tools/html-report/tests/acceptance/specs/) |
| Spans | Name a piece of work, in a test or a hook, so its timing, logs and any failure reach the record and the report | [reference](./docs/reference/test-api.md#spans) | [design](./core/design/spans.md) | [feature](./core/requirements/spans.feature) | [spec](./core/tests/acceptance/specs/spans.spec.ts) |
| Logging | Captures diagnostics per scenario and mirrors them to the console by level | [reference](./docs/reference/logger.md) | [design](./utils/logger/design.md) | [features](./utils/logger/requirements/) | [specs](./utils/logger/tests/acceptance/specs/) |
| Supported runners | Load Exempla from your runner's own configuration, and run serially or in parallel in every mode the runner guides list. A configuration without a setting Exempla requires is refused before the run starts | [guides](./docs/guides/) | [design](./core/design/supported-runners.md) | [features](./core/requirements/supported-runners/) | [specs](./core/tests/acceptance/specs/supported-runners/) |

---

## Binding validation

Each test file binds the feature file at its mirrored path with one `feature()` call. Every `scenario()` and `rule()` call must match its counterpart in the feature file, and every `scenario.each` example must match a row in the scenario's Examples table. A mismatch fails the run, and the test file runs none of its tests, because its results mean nothing while it and the feature file disagree. The error names the offending test and the file to open:

```
Exception during run: Error: Feature: "User Registration" contains tests with no matching scenario in the feature file: "New user registers with valid detail" [tests/user-registration.spec.ts]
```

Validation runs one way. A scenario with no test does not fail the run. It stays visible as [`unimplemented`](./docs/reference/test-api.md#scenarios-with-no-test), so a specification can be written ahead of its tests. The full matching rules are in the [test API reference](./docs/reference/test-api.md#binding-validation).

---

## Precondition validation

A scenario's Given establishes the world its test operates in. If the Given cannot be established, the claim goes unanswered rather than disproved, because the behaviour under test never ran. `given.met()` is the marker between the two. Above it is the Given phase, and below it the behaviour phase:

```typescript
scenario('Email address already registered', async ({ given }) => {
    const service = createAuthService();
    const first = await service.register(user);
    expect(first.registered, 'the email address should be registered').to.equal(true);    // fails here → test is blocked

    given.met();

    const { registered } = await service.register(user);
    expect(registered, 'no account should be created').to.equal(false);    // fails here → test fails
});
```

- An error before the marker blocks the test. The runner fails it, so broken setup fails the run, and the report reads the scenario `blocked` rather than `failed`.
- An error after the marker fails the test through the framework's normal path.
- Every test calls the marker exactly once, so the boundary is always declared.
- A scenario that applies only under some condition can call `given.unmet(reason)` instead. The test is skipped, the reason goes on the record, and the run stays green.

The [test API reference](./docs/reference/test-api.md#preconditions-and-givenmet) defines the full contract.

---

## Differences from Cucumber

Exempla reads standard Gherkin with the official Cucumber parser, so existing feature files parse unchanged. Some constructs that drive behaviour in Cucumber are only content here:

- **No step definitions.** The scenario's test function implements the whole scenario. Each scenario's Gherkin content goes into the [execution record](./docs/reference/execution-record.md) as written, and `<placeholder>` text is never substituted.
- **A Scenario Outline is a parameterised scenario.** Any scenario with an Examples table runs one test per row, whatever its keyword. The first column names each example, and the test file's `examples` array declares the parameter values, typed and inferred.
- **Backgrounds are implemented in each scenario's test**, typically through a shared function called before `given.met()`, rather than through step definitions.

The [Gherkin support reference](./docs/reference/gherkin.md) defines each difference precisely, including keyword equivalence and the constructs that parse but carry no behaviour.

---

## Maintaining your specification

The specification is living documentation, and Exempla's validation keeps it honest as it evolves. Change the feature file first. Then run the suite, and let the failures point at the test code that no longer mirrors it.

| Change | What happens |
|---|---|
| Add a feature file | The next run validates it and records it in the snapshot, whether or not a test file binds it. Its executions reach the record once the test file at its mirrored path binds it. |
| Move or rename a feature file | The run fails as it opens, naming the test file left behind and the feature file it needs. Move or rename the test file to match, and update its `feature()` path. |
| Rename a scenario, rule, or feature | The run fails, naming the old test title and the file to open, and that file runs none of its tests. Update the matching call. |
| Add a scenario | It appears at once as a `(no test)` placeholder, and reads `unimplemented` until its test lands. |
| Remove a scenario | The orphaned test fails validation, so it cannot quietly outlive its requirement. |
| Move a scenario into or out of a rule | Names match within their rule, so move the test into or out of the matching `rule()` callback in the same change. |
| Add or remove an Examples row | A new row reads `unimplemented` until the `examples` array gains a matching entry. A removed row fails validation on the entry it leaves unmatched. Row names join the two, so rename a row on both sides. |
| Retire behaviour | Delete the scenario and its test together. If the behaviour is only deferred, delete the test and keep the scenario. It reads `unimplemented` rather than disappearing. |

---

## Troubleshooting

[Troubleshooting](./docs/troubleshooting.md) lists symptoms with their causes and fixes, from `No test files found` and missing type declarations to validation errors. Most are setup traps that the wiring in the [setup guides](./docs/guides/) avoids.

---

## Further reading

- [Documentation Guide](./docs/README.md): the map of all documentation and how the layers relate
- [Reference](./docs/reference/): the exact contracts: [test API](./docs/reference/test-api.md), [configuration](./docs/reference/configuration.md), [execution record](./docs/reference/execution-record.md), [acceptance report](./docs/reference/acceptance-report.md), [HTML report](./docs/reference/html-report.md), [logger](./docs/reference/logger.md), [Gherkin support](./docs/reference/gherkin.md)
- [Setup guides](./docs/guides/): running under the [Mocha CLI](./docs/guides/mocha.md), [Vitest](./docs/guides/vitest.md), [Playwright](./docs/guides/playwright.md) or [WebdriverIO](./docs/guides/webdriverio.md)
- [Troubleshooting](./docs/troubleshooting.md): symptoms with their causes and fixes
- [Glossary](./docs/glossary.md): the terms Exempla gives its own meaning
- [Design Philosophy](./docs/design-philosophy.md): what an executable specification is and why the project takes this shape

---

## Contributing

**Core** is the package's own logic. It registers the specification on the test framework, opens the run, and writes and reads the execution record. It reaches each test framework only through a **driver**, the one part of the adapters module that ships. The rest of that module is the test infrastructure the suites run on.

| Module | What it holds | Docs |
|---|---|---|
| [`core/`](./core/) | Registration on the test framework, opening the run, the execution record and the acceptance report | [README](./core/README.md), [design](./core/design/) |
| [`adapters/`](./adapters/) | What is built per runner: the driver, and the test infrastructure | [README](./adapters/README.md), a `design.md` per sub-module |
| [`utils/`](./utils/) | The Gherkin parser, the logger and the serialiser core builds on | [README](./utils/README.md), a `design.md` per sub-module |
| [`tools/`](./tools/) | What builds on core's public contracts, such as the HTML report; core never imports it | [README](./tools/README.md), a `design.md` per tool |
| [`examples/`](./examples/) | A consumer project per runner, installed and run against every packed release | [README](./examples/README.md), [design](./examples/design.md) |
| [`tests/`](./tests/) | The repository-wide suites: the binding check, performance and packaging | [Testing guide](./tests/README.md) |

The commands, the conventions every suite follows and the quality gates are in the [Testing guide](./tests/README.md).

Open issues are in [`backlog/issues/`](./backlog/issues/), sequenced by the [roadmap](./backlog/roadmap.md).

`spike/` is a gitignored local working directory.
