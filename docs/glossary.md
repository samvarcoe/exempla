# Glossary

The terms Exempla gives its own meaning. Requirements, tests, code and docs use each one in the sense defined here.

Terms from Gherkin, the test runners and plain English keep their standard sense and have no entry. Contributor vocabulary lives in the README of the module that owns it.

| Term | Meaning |
|---|---|
| Acceptance report | The run read back from its execution record, in the shape of the requirements. Every feature, rule, scenario and example has an entry with a status, and the run has one status of its own. `acceptanceReport(path)` returns it; the run never writes it. See the [acceptance report reference](./reference/acceptance-report.md). |
| Bind | A `feature()` call binds a test file to the feature file at its mirrored path, and each `scenario()` call in it binds a test to a scenario. |
| Binding validation | The check, when a test file loads, that it binds the feature file at its mirrored path and that each test matches its scenario in that feature file. A mismatch fails the run, and the test file runs none of its tests. A scenario with no test is not a mismatch: it reads `unimplemented`. |
| Blocked | The status of a claim the run could not exercise. The test function threw, or held a failed soft assertion, before `given.met()`. The runner fails the test, so broken setup fails the run. |
| Console level | The logger setting that decides which log events also print to the console, set with `logger.setConsoleLevel()`. It never filters the execution record, which carries every log event. |
| Coordinates | The feature, rule, scenario and example an event belongs to. Every event carries all four as names, with `null` for any that does not apply. All four `null` means the event belongs to the run as a whole. |
| Execution | One run of a scenario's test. A retry is another execution, so a scenario can have several, each with its own status. |
| Execution record | The JSON Lines file a run writes to `executionRecordFile`. It holds every fact the run observed, one event per line, appended as it happens by every process of the run. See the [execution record reference](./reference/execution-record.md). |
| Inconclusive | The status of a claim the run left unanswered. Its test began and never ended, as when the framework times it out. Or its test never began, though a test file binds its feature file: a failing hook can stop the framework running the scenarios beneath it. Never a passing status. |
| Marker | The `given.met()` call. It ends the test's **Given phase**, which establishes the scenario's precondition, and begins its **behaviour phase**, which exercises the behaviour under test. Every test calls it exactly once. |
| Mirrored path | The path a test file and its feature file share below their roots, less their suffixes: `checkout/payment` pairs `docs/product/requirements/checkout/payment.feature` with `tests/acceptance/checkout/payment.spec.ts`. A test file names its mirrored path in its `feature()` call. |
| Native arguments | Everything the test framework hands a native test function: Mocha's context on `this`, Vitest's context, or Playwright's built-in fixtures and `testInfo`. A scenario's test function receives them in the same positions, with `given`, `span` and, for an example, `example` added to the first argument. |
| Native options | What the test framework takes when it registers a test, such as Vitest's `timeout` and `retry` or Playwright's tags and annotations. A scenario passes them to the framework unchanged. Mocha takes none. |
| Requirements root | The directory the requirements declaration names before its `/**/*`, as `docs/product/requirements` in `docs/product/requirements/**/*.feature`. Every file in the requirements set sits below it. |
| Requirements set | Every feature file `specification.requirements` matches. The run validates the whole set when it opens, whether or not a test file binds each file, and records it as the snapshot. |
| Skipped | The status of a claim the test declined before `given.met()`, by calling `given.unmet(reason)` or the framework's own skip. Nothing else is skipped. |
| Span | A piece of work named with `span(label, work)`, on the record with its interval, how it ended and the log events written in it. Each feature callback, rule callback and test function hands out its own `span`, which attaches to that feature, rule or execution wherever it is called. See the [test API reference](./reference/test-api.md#spans). |
| Test root | The directory the test declaration names before its `/**/*`, as `tests/acceptance` in `tests/acceptance/**/*.spec.ts`. Every file in the test set sits below it. |
| Test set | Every test file `specification.tests` matches. Only a test file in the test set may bind a feature file. |
| Unbound | The status of a claim whose test file exists but the run bound nothing from it. The run did not load the file, the file threw as it loaded, or it never calls `feature()`. A feature, rule or run reads `unbound` when nothing beneath it was demonstrated, nothing was declined, and a claim beneath it is unbound. Never a failure: a run narrowed to some test files reads the rest `unbound`. |
| Unimplemented | The status of a claim with no test: a scenario its test file has no test for, or every scenario of a feature with no test file at its mirrored path. It reads the same in every run, whichever test files the run loaded. In a loaded test file, the runner lists such a scenario as a test it does not run, titled `(no test)`. Never a failure: requirements may lead their tests. |
| Unstable | The status of a claim that held in some executions and not others, such as a test that fails and then passes on retry. A feature, rule or run reads `unstable` when a claim beneath it does and none reads worse. Never a passing status, whatever the runner's retry policy concluded. |
