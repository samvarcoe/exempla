# Minor product gaps

*Found 2026-10-21 in a project review. Small enough to bundle; split any item out when it is picked up.*

## Vitest `projects` is unsupported but not refused

The [Vitest guide](../../docs/guides/vitest.md) rules out a configuration with several `projects`, but nothing enforces it. `configureVitest` runs once per project and opens the run each time. That breaks the principle in the [supported runners design](../../core/design/supported-runners.md): a configuration Exempla cannot honour must refuse the run, not run it wrongly. `sequence.hooks` is already refused in the same hook.

**Done when** a configuration with more than one project is refused at startup by a scenario in [supported runners](../../core/requirements/supported-runners/), with a message naming the setting.

## Tags on `Examples:` sections are silently ignored

Tag filtering evaluates the tags a scenario inherits from its feature and rule, plus its own (`utils/gherkin/src/index.ts`). Tags on an `Examples:` section are never read, so `@wip Examples:` rows still run. Cucumber honours them, and the [configuration reference](../../docs/reference/configuration.md) and [Gherkin reference](../../docs/reference/gherkin.md) do not mention the difference.

The [configuration reference](../../docs/reference/configuration.md#tag-filtering) states that they are not read.

**Done when** Examples tags are honoured or refused when a feature file is read. Honouring them is a behaviour change, so it starts from a design document. If they are honoured, remove the configuration reference's sentence.

## The configuration file loads differently across runners

Exempla imports the configuration file with Node's `import()`. Playwright and WebdriverIO register loader hooks that transform TypeScript, so syntax Node cannot strip, such as an `enum`, loads under those two and fails under Mocha and Vitest. The [configuration design](../../core/design/configuration.md) wants a file that works on one runner to work on all, and records this as the cost.

**Done when** the file loads the same on every runner, through a scenario in [configuration](../../core/requirements/configuration/), or a design decision accepts the difference.

## `mocha --forbid-pending` fails every run with an unimplemented scenario

Mocha registers each `(no test)` placeholder as a pending test, so `--forbid-pending` fails any run whose feature files lead their tests (verified on Mocha 11.7.6). The [test API reference](../../docs/reference/test-api.md#scenarios-with-no-test) promises that an unimplemented scenario is never a failure, and the [Mocha guide](../../docs/guides/mocha.md) does not mention the flag.

**Done when** the Mocha guide names the flag as incompatible, or a design decision changes how a placeholder registers.
