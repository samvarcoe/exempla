# Binding Validation

## Motivation

In a specification-by-example process, the executable specification has two halves: the feature file (what should be true) and the test file (proof that it is true). These halves are only valuable together. A test without a matching requirement is an arbitrary fact: it tells you the system does *something*, not that it does the right thing. A requirement without a matching test is an unverified claim.

Without structural enforcement, the link between the two halves depends on convention and manual discipline. A developer renames a scenario in the feature file; the matching test keeps its old name and continues to pass. A new test is added with a slightly misspelled scenario name; it runs and passes without anyone noticing it validates nothing. The specification appears intact (tests pass, feature files read well) but the structural link is an illusion.

```typescript
// A plain framework suite: no structural link to requirements
describe('User Registration', () => {
    it('User signs up with valid details', async () => {
        // This test has no connection to any feature file.
        // If the scenario was renamed to "New user signs up with
        // valid details", this test continues to pass, silently
        // disconnected from the specification.
    });
});
```

Exempla closes this gap at registration. Each test file declares the feature file it implements, and every scenario name in the test code must match a scenario in that feature file. A mismatch is caught before any test in the file runs, and fails the run.

The correspondence must reach every level the test code mirrors. If Exempla could not see the examples in the feature file, the alignment between the table rows and the `scenario.each()` entries would be kept by hand. That is a hole in Exempla's central promise, tests validated against requirements, at exactly the level parameterised scenarios serve. The parser delivers the table rows on every scenario, so Exempla validates each `scenario.each()` entry against them, extending binding validation from the scenario down to the example.

A run can only account for what its tests read. `feature()` reads the feature file it binds, so a scenario with no test is visible as [a test that does not run](./test-api.md#story-scenarios-without-a-test). A feature file no test binds is never read at all. It appears nowhere: not in the console, not in the report, not as an error. A project two files into its specification looks finished after one:

```
requirements/
├── user-registration.feature     bound by tests/user-registration.spec.ts
└── password-reset.feature        no test file yet
```

```
  User Registration
    ✔ New user signs up with valid details

  1 passing (5ms)
```

Nothing in that output says a second file exists. The gravest gap a specification can carry, requirements with no tests at all, is the one the run cannot show. The file is also never parsed, so a syntax error in it waits until someone binds it, and a feature name it shares with another file collides only on the day both are bound.

No mechanism the run has can see a file nothing names. The remedy is a declaration: the project states its requirements set once, in the configuration file, and the run reads the whole requirements set when it opens. The declaration does for files what the feature file does for scenarios. Binding a file outside the requirements set fails, as a test with no scenario does. A file no test binds is on the record from the run's first moment, as an untested scenario is. The declaration is documented in the [configuration reference](../../docs/reference/configuration.md#specification).

A declared requirements set still leaves the file level short of the rule every level below it keeps. Nothing declares where the tests live, so nothing knows which test file answers for which feature file:

- **A feature with no test file looks like one this run skipped.** `checkout/payment.feature` has no test file, and its scenarios read `unbound`. So do the scenarios of a feature whose test file the runner was simply not pointed at. A stakeholder reading the report cannot tell missing work from a narrow run.
- **Two test files can answer one feature.** Two files binding one feature file are refused only when one process loads both. On a runner that spreads files across workers, the same pair is refused in one run and passes in the next.
- **Finding a feature's test means searching.** Any test file anywhere may bind it.

Claims and checks correspond one to one, so the natural shape for an executable specification is two trees that mirror each other. Each feature file's test file sits at the same path below the test root as the feature file sits below the requirements root: `docs/product/requirements/checkout/payment.feature` pairs with `tests/acceptance/checkout/payment.spec.ts`, and the two share `checkout/payment`. Either file is found from the other by position. Exempla makes that the one layout. The configuration declares the specification once, as its requirements and its tests, and Exempla holds the two trees in step:

- **Each test file names the path the two share,** `feature('checkout/payment', …)`, and any other path is refused as the file loads.
- **A test file with no feature file at its mirrored path fails the run as it opens,** before any test executes.
- **A test file binds one feature,** so a second `feature()` call in it is refused.
- **A feature with no test file reads `unimplemented` in every run,** and one whose test file the run did not reach reads `unbound` ([acceptance report](./acceptance-report.md#story-every-scenario-accounted-for)).

No check depends on which process loads which file, so each gives the same answer on every runner.

Keeping the trees in step is upkeep of the specification, not a burden imposed on it. When a requirement changes, its test must change with it, whatever the layout. Moving a test file with its feature file is the same work at the file level. What Exempla resists is requirements shaped to serve the test infrastructure, and the mirror never asks that: requirements lead, and tests follow.

A test can also match its scenario and still bind nothing. Exempla matches a feature's or a rule's tests once, as its callback returns. Without a guard, a call that arrives later goes unread. Its test never runs, the run passes, and its scenario reads `unimplemented`.

TypeScript accepts both slips that cause it. In the first, a rule's callback uses the feature's `scenario`. Rule callbacks run after the feature's own tests are matched, so the feature's list is never read again:

```typescript
feature('user-registration', ({ scenario, rule }) => {
    // The rule's own scenario is never destructured, so this closes over the feature's.
    rule('Invalid registrations create no account', () => {
        // The feature's tests were matched before this callback ran: this test never runs.
        scenario('Email address already registered', async ({ given }) => { /* … */ });
    });
});
```

In the second, the callback is `async`. An async function returns a pending promise to its caller at its first `await`, and the rest of its body runs later. Exempla calls the callback without awaiting it, as a framework calls a suite callback, so it matches the tests at that first `await`:

```typescript
feature('password-reset', async ({ scenario }) => {
    // The callback returns here, and Exempla matches this feature's tests: none yet.
    const accounts = await loadAccounts();

    // This runs once loadAccounts() resolves, too late to be matched: its test never runs.
    scenario('Requesting a reset link', async ({ given }) => {
        const account = accounts.find((x) => x.verified);
        given.met();

        await requestResetLink(account.email);
        /* … */
    });
});
```

Nothing in either run would say a test was written and lost. So Exempla refuses a call made after its callback returns, and a callback that returns a promise.

## Story: Every Test Answers to a Requirement

As a stakeholder, I want every test matched to a requirement, at every level from the feature file down to the example, so that a passing test always demonstrates a claim in the specification

### Acceptance Criteria

- AC1: Scenarios in a test file that do not match a scenario name in the declared feature file are rejected, plain or parameterised
- AC2: A test file binds only the feature file at its mirrored path, exactly as written: any other path, a leading `./` or the requirements suffix included, is refused as the file loads, naming the mirrored path to write in its place
- AC3: A test file in the test set with no feature file at its mirrored path fails the run when the entry point loads, before any test executes, naming every such file and the feature file each needs
- AC4: Every example must match a row in the scenario's Examples table: an example without a matching row is rejected
- AC5: A plain call against a scenario with Examples rows is rejected
- AC6: A parameterised call against a scenario without Examples rows is rejected
- AC7: A parameterised scenario with no examples is rejected
- AC8: A rule whose name matches no rule in the feature file is rejected
- AC9: A scenario inside a rule that matches no scenario under that rule is rejected
- AC10: A scenario that exists only inside a rule cannot be registered at the top level
- AC11: A binding from a test file outside the declared test set is rejected as the file loads, naming the file and the declaration; a file that binds nothing is not Exempla's to check
- AC12: A test file outside the test set is refused as such, whatever path it binds

### Specifications

| Requirement | Test |
|---|---|
| [`binding-validation/every-test-answers-to-a-requirement.feature`](../requirements/binding-validation/every-test-answers-to-a-requirement.feature) | [`binding-validation/every-test-answers-to-a-requirement.spec.ts`](../tests/acceptance/specs/binding-validation/every-test-answers-to-a-requirement.spec.ts) |

## Story: One Test per Requirement

As a stakeholder, I want each requirement implemented by at most one test, so that each claim has one answer, never two that can disagree

### Acceptance Criteria

- AC1: A scenario is implemented by at most one call, across both call forms: duplicate scenario names within a test file are rejected
- AC2: Duplicate example names within a parameterised scenario are rejected
- AC3: Registering more than one rule with the same name is rejected
- AC4: A test file binds one feature file: a second `feature()` call is refused whatever it binds, and the file runs none of its tests

### Notes

- No feature file is answered by two test files, whichever processes load them: any test file but the one at its mirrored path is refused for naming it (Every Test Answers to a Requirement AC2)

### Specifications

| Requirement | Test |
|---|---|
| [`binding-validation/one-test-per-requirement.feature`](../requirements/binding-validation/one-test-per-requirement.feature) | [`binding-validation/one-test-per-requirement.spec.ts`](../tests/acceptance/specs/binding-validation/one-test-per-requirement.spec.ts) |

## Story: Requirements Lead Tests

As a stakeholder, I want a requirement with no test yet to be permitted, so that requirements can be agreed ahead of the tests that check them, without failing the run

### Acceptance Criteria

- AC1: Scenarios present in the feature file but not implemented in the test file are permitted
- AC2: Rows without a matching example are allowed, mirroring scenario-level validation
- AC3: A feature file no test binds is not an error: the run proceeds and the file is validated like any other

### Specifications

| Requirement | Test |
|---|---|
| [`binding-validation/requirements-lead-tests.feature`](../requirements/binding-validation/requirements-lead-tests.feature) | [`binding-validation/requirements-lead-tests.spec.ts`](../tests/acceptance/specs/binding-validation/requirements-lead-tests.spec.ts) |

## Story: Requirements Checked Before Any Test Runs

As a tester, I want the run to know its whole specification from the start, so that a defect anywhere in it fails the run before any test executes, whether or not a test binds the file

### Acceptance Criteria

- AC1: Every project declares its specification, as its requirements set and its test set; a run cannot be configured without both
- AC2: A declaration that matches no file fails the run when the entry point loads, naming the declaration
- AC3: A problem in the requirements set, a feature file that fails to parse or a feature name duplicated across files, fails the run at configuration, before any test executes, naming the file
- AC4: With no tag expression set, a requirements set that declares no scenario fails the run when the entry point loads, naming the declaration
- AC5: Each declaration names one root and one suffix, as `<root>/**/*<suffix>`; a declaration of any other shape fails the run when the entry point loads, naming the declaration

### Specifications

| Requirement | Test |
|---|---|
| [`binding-validation/requirements-checked-before-any-test-runs.feature`](../requirements/binding-validation/requirements-checked-before-any-test-runs.feature) | [`binding-validation/requirements-checked-before-any-test-runs.spec.ts`](../tests/acceptance/specs/binding-validation/requirements-checked-before-any-test-runs.spec.ts) |

## Story: No Test Dropped

As a tester, I want every test I register to run or be refused, so that a test I wrote is never silently lost

### Acceptance Criteria

- AC1: A scenario, parameterised scenario or rule registered after its feature's or rule's tests have been matched is rejected
- AC2: A scenario registered inside a rule's callback through the feature's `scenario` is rejected, and the error names the rule whose own `scenario` to use
- AC3: A feature or rule callback that returns a promise is rejected as the test file loads, whether or not it registered every test before its first await
- AC4: Each rejection names the scenario or rule that was registered, and the test file
- AC5: A refused callback's refusal is the error reported, whatever the callback does after its first await

### Specifications

| Requirement | Test |
|---|---|
| [`binding-validation/no-test-dropped.feature`](../requirements/binding-validation/no-test-dropped.feature) | [`binding-validation/no-test-dropped.spec.ts`](../tests/acceptance/specs/binding-validation/no-test-dropped.spec.ts) |

## Story: Refusals Name the Fix

As a tester, I want every binding refusal to say what is wrong and which file to open, so that a broken binding is fixed from its error alone

### Acceptance Criteria

- AC1: Each validation error identifies the file to open to resolve it: the test file for a declaration error, the feature file when the feature file itself is at fault
- AC2: Values thrown by user code that are not Error instances propagate unchanged

### Specifications

| Requirement | Test |
|---|---|
| [`binding-validation/refusals-name-the-fix.feature`](../requirements/binding-validation/refusals-name-the-fix.feature) | [`binding-validation/refusals-name-the-fix.spec.ts`](../tests/acceptance/specs/binding-validation/refusals-name-the-fix.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Linked by scenario name | A test names the scenario it implements, as written in the feature file | The name is what stakeholders and developers both read, so the link is visible on both sides. Rejected: linking step by step through step definitions, the glue layer the [Design Philosophy](../../docs/design-philosophy.md) rejects |
| Names match exactly | A test's name must equal its scenario's name, and a `feature()` path its mirrored path, character for character | A name that differs is a mismatch to catch, not to accept. Rejected: normalised matching (case, whitespace, a leading `./`), which papers over real drift and makes the rule harder to predict |
| One refusal for every mismatched path | Every path but the mirrored path is refused with one error, naming the mirrored path beside the path written (Every Test Answers to a Requirement AC2) | Both paths side by side show the likeliest slips at a glance: the requirements suffix, and a path from the working directory. Rejected: a refusal of its own for a path carrying the suffix, a second message for a case the first already shows |
| Validated from test to requirement | A test with no counterpart fails the run, and a requirement with no test is allowed (Every Test Answers to a Requirement AC1, Requirements Lead Tests AC1) | Requirements can be written first and implemented one test at a time, so the feature file stays a planning tool, and planned work shows as [`unimplemented`](./acceptance-report.md#story-every-scenario-accounted-for). Rejected: requiring every scenario to be implemented, which makes a feature file written ahead of its tests an error |
| Scenarios match within their scope | A rule's scenarios match only that rule's scenarios in the feature file, and top-level scenarios only top-level ones (Every Test Answers to a Requirement AC9, AC10) | Gherkin allows one scenario name in two rules, so a scenario's scope is part of its identity. Rejected: matching a name anywhere in the file, which is ambiguous for repeated names and lets the test file's shape drift from the feature file's |
| Feature names are unique across the specification | A feature name declared in more than one file fails the run as it opens, naming every file (Requirements Checked Before Any Test Runs AC3) | A feature name is what stakeholders read and refer to, so two features with one name in one specification is a defect in the specification, whatever their paths. Refusing it keeps every name in the requirements set unambiguous, which in turn lets a feature be addressed by name, like every scope below it ([execution record](./execution-record.md)). Rejected: identifying a feature by its path, which tolerates the ambiguity and keys one level by path where every other is keyed by name. Cost: features in separate areas that would share a name take distinguishing names |
| The call form follows the rows | `scenario()` for a scenario without Examples rows, `scenario.each()` for one with them (Every Test Answers to a Requirement AC5, AC6) | A plain test against a parameterised scenario ignores its rows, and a parameterised test against a plain one invents rows. Rejected: either form for either scenario, which lets the mirror between rows and examples break silently |
| `<problem> [<path>]` | Every validation error is one line: the problem, then the file to open in brackets | A reporter, CI annotation or notification surfaces the first line, so the problem leads, and a long path wraps or truncates instead of it. Rejected: leading with the path, which buries the diagnostic where visibility is tightest |
| Errors name paths from the working directory | Every refusal gives each path as the terminal and the editor resolve it | An error is read at the moment of opening the file it names. Rejected: paths below their roots, which the reader must prefix before opening anything |
| The abort is file-wide | A binding mismatch fails the run, and its file runs none of its tests, on every runner | A broken binding leaves its own claims unanswered and invalidates no other feature's, and the failed run keeps a partial green run from reading as a pass. Rejected: a run-wide abort, which on runners that load files in workers needs the workers to coordinate, and races tests already running. Cost: on Mocha parallel, Vitest and WebdriverIO, other files' tests still execute beside the failure |
| Non-Error throws pass through | A thrown value that is not an `Error` propagates unchanged, without the file path (Refusals Name the Fix AC2) | The path is appended to an `Error`'s message. Rejected: wrapping the value in an `Error` to carry the path, which changes what the consumer's code threw |
| The specification is declared, not discovered | One `specification` option holds a glob for the requirements set and one for the test set | Without a declaration, a file no test binds is invisible, and nothing says which test files the specification holds. Rejected: deriving either set from registrations, which cannot see a file the run did not load. Rejected: flat `requirements` and `tests` options, which leave the pair unstated and spread the mirror checks across two options |
| Required, not optional | A configuration without both declarations fails when the entry point loads (Requirements Checked Before Any Test Runs AC1) | An optional declaration is two behaviour modes in core, one of which keeps the blind spot, and the report would be complete only for projects that opted in |
| One root and one suffix per tree | Each glob is `<root>/**/*<suffix>`, with a literal root and suffix (Requirements Checked Before Any Test Runs AC5) | The path below the root, less the suffix, pairs a feature file with its test file, so each tree needs exactly one of each. Rejected: any glob, whose brace alternatives give one tree several roots, or two files one mirrored path. Cost: one specification cannot span several roots, so shared requirements become a specification of their own |
| A file outside the test set is refused first | Whatever it binds (Every Test Answers to a Requirement AC12) | A binding's path is checked against its test file's mirrored path, and a file outside the test set has none. Moving the file into the set is the first fix, and its path is checked once it is there. Rejected: checking such a file's path against the requirements set alone, a second path check with rules of its own. Cost: a file with both faults takes two runs to clear |
| The root is required and the suffix non-empty | `**/*.spec.ts` and `tests/**/*` are refused | A glob rooted at the working directory sweeps `node_modules` into the set, and an empty suffix makes every support file a test file. Both trees may share one root, since their suffixes keep them apart. Rejected: accepting both, which a project meets as failures far from the declaration that caused them |
| Node's own glob engine | `fs.globSync` walks each set and `path.matchesGlob` checks a file's membership | One implementation walks and matches, so the read and the membership check never disagree about a pattern, and the package carries no glob dependency. Rejected: a separate walker and matcher, such as tinyglobby and picomatch, a second engine beside the runtime's |
| The mirror is the one layout | Each test file sits at its feature file's path below the test root, and no other layout is accepted | Either file is found from the other by position. A feature with no test file becomes a fact the run can check, not an inference from which files it loaded. Rejected: a loose mode beside the mirror, which doubles the semantics of every check and every documentation page. Cost: moving or renaming a feature file moves its test file |
| One binding per feature by construction | A second binding of a feature is a mismatched path in its own file (Every Test Answers to a Requirement AC2) | Two files in the test set cannot share a mirrored path, so every check gives the same answer whichever process loads which file. Rejected: a per-process claim on each feature, which on a runner that spreads files across workers refuses a pair in one run and passes it in the next. Cost: one feature's tests cannot be split across files to parallelise by file |
| Orphans fail the run as it opens | A test file with no mirrored feature file is checked across the whole test set before any test executes (Every Test Answers to a Requirement AC3) | The launching process sees both trees, so a half-done move fails the run whichever files the runner was pointed at. Rejected: refusing each orphan as its file loads, which passes a narrower run and hides the drift |
| A late call is refused | A call after its scope's tests were matched throws (No Test Dropped AC1) | Matching once, as the callback returns, is what lets the walk register tests in feature-file order and abort the file whole. Rejected: matching each late call as it arrives, which would register into a suite the framework may already have collected |
| Any returned promise is refused | A callback is refused on returning a promise, not on its late calls (No Test Dropped AC3) | The return is the one moment every runner lets Exempla check synchronously. A late call's throw lands in a promise nothing awaits, so it cannot fail the file. Cost: an async callback that registers everything before its first await is refused too |
| Refused at runtime, not compile time | Feature and rule callbacks stay typed to return `void` | The refusal holds on every run, whatever compiles the test file. Rejected: an `undefined` return type, which fails `async` at compile time but also refuses a callback already typed `() => void` |
| A refused promise is silenced | Nothing a refused callback throws after its first await is reported (No Test Dropped AC5) | The refusal names the fix. An unhandled error after it points at a symptom, and can crash the runner before the refusal is reported. Cost: a real error after the await stays hidden until the callback is made synchronous |
| The wrong scope has its own error | The feature's `scenario` inside a rule's callback is reported as the wrong scope, not as late (No Test Dropped AC2) | The call sits inside a callback as written, so "after the callback returned" would misdirect. The fix is the rule's own `scenario`, so the error names the rule. Rejected: one late-call error for every case |

## Out of Scope

- **Cross-file validation beyond the layout.** Each test file is validated against its own feature file. Across files, only the mirror and feature-name uniqueness are checked, as the run opens.
- **Listing feature files no test binds in the run's console output.** The snapshot puts such a file on the record; nothing prints it, since no test registers for it.
- **Several specifications in one run.** One declaration per run; a project that wants a subset runs a subset of test files or filters by tag. A list of pairs would extend the option without breaking the single form.
- **Specifications reached through symlinks.** A binding matches each file by its resolved path, never its real path.
- **Failing the run on feature files no test binds.** A strictness gate is a downstream policy, as it is for unimplemented scenarios; the report carries what CI needs to enforce one.

## Source

[`core/src/registration.ts`](../src/registration.ts) validates and registers every binding: the test set, a second `feature()` call and the mirror, then each name. It refuses a late call or a callback that returns a promise. [`core/src/declarations.ts`](../src/declarations.ts) checks each declaration's shape, walks the files it matches, checks a file's membership, and maps a file to its mirrored path. [`core/src/config.ts`](../src/config.ts) refuses orphans as the run opens, and [`core/src/requirements-set.ts`](../src/requirements-set.ts) reads the requirements set.
