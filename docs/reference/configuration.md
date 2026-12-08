# Configuration

The contract of Exempla's configuration file: where Exempla finds it, what it exports, how it reaches every process of a run, the specification it declares, and how tag filtering selects scenarios. The full behaviour is specified in [configuration/](../../core/requirements/configuration/), [requirements-checked-before-any-test-runs.feature](../../core/requirements/binding-validation/requirements-checked-before-any-test-runs.feature), [tag-filtering.feature](../../core/requirements/tag-filtering.feature) and [supported-runners/](../../core/requirements/supported-runners/).

## The configuration file

One file holds the whole configuration of a run. Exempla looks in the working directory for `exempla.config.ts`, `exempla.config.js` and `exempla.config.mjs`, in that order, and takes the first it finds.

The file is code, so it may read the environment and compute before exporting. Exempla imports it with Node's own `import()`, so write it in syntax Node loads unaided: JavaScript, or TypeScript that Node can strip. A runner's module aliases and plugins may not reach it. Only its default export is the configuration, a plain object:

```typescript
// exempla.config.ts
import type { Configuration } from 'exempla';

export default {
    specification: {
        requirements: 'requirements/**/*.feature',
        tests: 'tests/**/*.spec.ts',
    },
    executionRecordFile: 'output/acceptance.jsonl',
    metadata: { environment: 'local' },
    ...(process.env.TAGS ? { tagExpression: process.env.TAGS } : {}),
} satisfies Configuration;
```

- `satisfies Configuration` gives a TypeScript project completion and checking. The import is type-only and erased at runtime. A plain-JavaScript project omits both and gets the same validation at runtime.
- Every path in the file resolves from the working directory.
- A top-level `await` is allowed: the run waits for the export.
- Set the whole configuration in the one file. Omitted optional fields take their defaults.

### The entry point

Exempla finds and evaluates the file when its entry point loads. One line in the runner's own configuration loads the entry point, wherever that runner loads plugins:

| Runner | Loading the entry point | Where it loads |
|---|---|---|
| [Mocha CLI](../guides/mocha.md) | `"require": ["exempla/mocha"]` | A root hook plugin in Mocha's `require` array. It contributes no hooks, and root hook plugins compose, so the project's own still work |
| [Vitest](../guides/vitest.md) | `plugins: [exempla()]`, imported from `exempla/vitest` | A plugin in the configuration's `plugins`. It adds its own setup file, so every worker loads Exempla before any test file |
| [Playwright](../guides/playwright.md) | `import 'exempla/playwright'` in `playwright.config.ts` | The configuration file itself, which Playwright loads in every process before any test file. The entry point opens the run in the main process, and each worker joins it |
| [WebdriverIO](../guides/webdriverio.md) | `services: [exempla()]`, imported from `exempla/wdio` | A launcher service in the configuration's `services`. It opens the run in the launcher before any worker starts, and each worker joins it |

Exempla may also need a runner setting, which the runner's guide shows beside that line. A runner configured otherwise is refused before the run opens, with an error naming the setting:

```
Exempla requires sequence.hooks: 'list' in your runner's configuration, so after-hooks run in registration order
```

A TypeScript project also names the entry point's subpath in its tsconfig `types`, which types the [native arguments and options](./test-api.md#native-arguments-and-options). Each runner's guide shows both lines.

The run opens when the entry point loads in the launching process, once per run, before any test file loads in any process. As it opens, Exempla:

1. finds the configuration file
2. validates its options
3. reads the [specification](#specification)
4. opens the [execution record](./execution-record.md)

A failure at any step fails the runner's startup before any test executes. No run opens, and no earlier record is touched. Each error names what Exempla looked for:

- a missing file: the three names and the directory searched
- an invalid option: see [Options](#options)
- a file that throws as it evaluates: the file's own error

Configuration is required. A `feature()` call in a process no run reached throws:

```
feature() was called in a process with no run: load Exempla's entry point in your runner's configuration, so the run opens before any test file
```

### `EXEMPLA_CONFIG`

Names the configuration file explicitly, as a path resolved from the working directory. When it is set, the file it names is the only candidate. A path that names no file is an error, never a fallback to the usual names, and an empty value fails the same way. Use it where the working directory is not the project root, or to keep a file per kind of run:

```bash
EXEMPLA_CONFIG=config/exempla.ci.ts npx mocha
```

## One run per process

A test run is one invocation of the runner's test command: `mocha`, `vitest run`, `playwright test` or `wdio run`. It is a process tree. The run opens once, when the entry point loads in the launching process, and every process launched from there inherits it. Workers never evaluate the configuration file. They run under the configuration the launching process loaded, and append to its execution record. To start a new run, start a new process.

A run lasts as long as its launching process. A process that inherits the variables of a finished run, as a shell that captured them would hold them, opens a run of its own.

The configuration file is the wrong place for per-process setup. It evaluates once, in the launching process, so a console level or a fake clock set there never reaches a worker. Code a project needs in every process goes in a setup file the runner loads in every process, beside the entry point. Each runner's guide shows where.

### Unsupported processes

Any other process that loads the runner's configuration is not supported. Such a process opens a run as a test run does, or keeps one open across reruns. It can empty the execution record although no test runs, or append several runs to one record.

| Process | Examples |
|---|---|
| Listing and dry runs | `playwright test --list`, `vitest list`, `mocha --dry-run`, WebdriverIO's `mochaOpts.dryRun` |
| Editor integrations | The Playwright and Vitest extensions for VS Code, which open the run as a project or a test file opens |
| Watch, UI and server modes | `mocha --watch`, plain `vitest`, `wdio run --watch`, `playwright test --ui`, Playwright's test server |
| Other runner commands | `playwright merge-reports`, `playwright clear-cache`, `vitest --mergeReports`, `vitest --clearCache` |
| The runner's programmatic API | Vitest's `createVitest()` |
| A run launched from inside a test | A test that spawns `vitest run`, which inherits the live run's [environment variables](#environment-variables) |

Plain `vitest` in a terminal starts watch mode: run `vitest run`.

### Environment variables

The run travels from the launching process to its workers through environment variables, one per option and one for the launching process:

| Variable | Holds |
|---|---|
| `EXEMPLA_LAUNCHER_PID` | the launching process's id. A process is inside a run only while that process is alive |
| `EXEMPLA_REQUIREMENTS` | `specification.requirements`, as written |
| `EXEMPLA_TESTS` | `specification.tests`, as written |
| `EXEMPLA_TAG_EXPRESSION` | the tag expression. Absent when none is configured |
| `EXEMPLA_EXECUTION_RECORD_FILE` | the execution record path, resolved absolute. Absent when `executionRecordFile` is not set |

These variables are internal, as runners' own worker markers are. They are named here so a process reading its environment can recognise them, but carry no compatibility promise. A script that reads or sets them is on its own. `EXEMPLA_CONFIG` shares the prefix but is the opposite: a documented, stable input.

## Options

| Option | Type | Default | Effect |
|---|---|---|---|
| `specification` | `{ requirements: string; tests: string }` | required | Where the feature files and the test files live. See [Specification](#specification) |
| `tagExpression` | `string` | none: all scenarios run | Selects scenarios by tag. See [Tag filtering](#tag-filtering) |
| `executionRecordFile` | `string` | none: no record written | Path of the JSON Lines [execution record](./execution-record.md). When unset, the run writes nothing |
| `metadata` | `object` | `{}` | Run context recorded on the execution record's `run` event. See [Metadata](#metadata) |

Options are validated when the entry point loads. Each of these fails the run:

- an omitted `specification`, or one missing either declaration
- a tag expression that does not parse
- a value of the wrong type
- an unknown option name
- an empty or unwritable `executionRecordFile`

The error names the option and the configuration file, with two exceptions. A tag expression that does not parse is named itself, beside the file. An unwritable `executionRecordFile` fails with the file system's error, which names the path.

## Specification

The `specification` option declares where the run's feature files and test files live, as two globs:

```typescript
export default {
    specification: {
        requirements: 'docs/product/requirements/**/*.feature',
        tests: 'tests/acceptance/**/*.spec.ts',
    },
};
```

| Declaration | Matches |
|---|---|
| `requirements` | The [requirements set](#requirements-set): every feature file of the run |
| `tests` | The [test set](#test-set): every test file that may bind a feature file |

### The declaration shape

Each declaration takes the shape `<root>/**/*<suffix>`:

- **The root** is the directory every file in the set sits below, as `tests/acceptance`. It is required. Both declarations may share one root, since their suffixes keep the sets apart, and the requirements root may lie outside the working directory.
- **The suffix** ends the name of every file in the set, as `.feature` or `.spec.ts`. It must not be empty, so support files can sit in the test tree beside the test files.
- **Neither holds glob syntax.** A root or a suffix containing `*`, `?`, `[`, `{`, `(` or `\` is refused.

A declaration of any other shape fails the run when the entry point loads, naming the declaration:

```
Configuration option "specification.tests" must take the shape "<root>/**/*<suffix>": "**/*.spec.ts" [exempla.config.ts]
```

Both declarations resolve from the working directory. They use forward slashes on every platform, and a `./` segment changes nothing wherever it appears. Matching is case-sensitive on every platform, the suffix included: a file whose case differs from the declaration is outside its set, even where the file system would find it.

The shapes, and the validation of the requirements set, are specified in [requirements-checked-before-any-test-runs.feature](../../core/requirements/binding-validation/requirements-checked-before-any-test-runs.feature).

### Requirements set

The requirements set is every feature file `specification.requirements` matches. Every matching file is read and parsed when the entry point loads. So a defect in any of them fails the run before any test executes, whether or not a test file binds it:

- A file that fails to parse, including one declaring no feature, fails the run naming the file, with the parser's error as the cause.
- A feature name declared in more than one file fails the run naming every file that declares it.
- A declaration matching no file fails the run, because an empty requirements set is almost always a wrong path.
- With no tag expression set, a requirements set whose files declare no scenario fails the run, since the run could demonstrate nothing.

- A feature file with no test file is not an error. It is validated with the rest of the requirements set, and its content is in the [snapshot](./execution-record.md#the-snapshot). Binding it puts its executions on the record ([scenarios with no test](./test-api.md#scenarios-with-no-test)).
- The [snapshot](./execution-record.md#the-snapshot) holds each feature file as it read when the run opened. Edit no feature file during a run.

Errors name files in the form the declaration matched, so a relative declaration gives relative paths.

### Test set

The test set is every test file `specification.tests` matches. The runner still decides which test files load. The test set decides which of them may bind a feature file. A test file outside it that calls `feature()` fails as it loads, as a [binding validation](./test-api.md#binding-validation) mismatch does:

```
Error: Test file is not in the test set declared by the configuration file: "tests/**/*.spec.ts" [scripts/smoke.spec.ts]
```

- The refusal comes first, whatever path the `feature()` call names. Once the file is in the test set, its path is checked against [the mirror](#the-mirror).
- A refused test file leaves no `binding` event on the [execution record](./execution-record.md).
- A test file outside the test set that never calls `feature()` is the runner's alone. Its tests run as usual.
- A declaration matching no file fails the run when the entry point loads.

### The mirror

The test tree mirrors the requirements tree. Each test file sits at the same path below the test root as its feature file sits below the requirements root. The path the two share, less their suffixes, is their **mirrored path**:

| Feature file | Test file | Mirrored path |
|---|---|---|
| `docs/product/requirements/checkout/payment.feature` | `tests/acceptance/checkout/payment.spec.ts` | `checkout/payment` |

- A test file names its mirrored path in its [`feature()`](./test-api.md#feature) call, and binds no other feature file.
- Both trees may share one root. With `specification/**/*.feature` and `specification/**/*.spec.ts`, each test file sits beside its feature file.
- A feature file with no test file is not an error. Its scenarios read [`unimplemented`](./acceptance-report.md#reading-coverage) in every run.
- Moving or renaming a feature file moves or renames its test file with it.
- Tests outside the specification, such as unit tests, take a suffix the test declaration does not match. Choose one that does not nest: with `tests/**/*.spec.ts`, `payment.unit.spec.ts` still matches and fails the run as a test file with no feature file, while `payment.test.ts` stays the runner's alone.
- A configuration declares one specification. A monorepo declares one per package, each with its own configuration file and execution record. Two runners in one project, such as Vitest for an API and Playwright for a UI, each take roots of their own, as `requirements/api` with `tests/api`, and each run names its configuration with [`EXEMPLA_CONFIG`](#exempla_config).

Every test file in the test set needs a feature file at its mirrored path. A test file with none fails the run when the entry point loads, before any test executes, whichever test files the runner was pointed at. The error names every such test file, with the feature file it needs:

```
Error: Test files need a feature file at their mirrored path: tests/acceptance/checkout/refund.spec.ts needs docs/product/requirements/checkout/refund.feature
```

The mirror and binding from outside the test set are specified in [every-test-answers-to-a-requirement.feature](../../core/requirements/binding-validation/every-test-answers-to-a-requirement.feature), and nested and shared-root layouts in [specification-shaped-tests.feature](../../core/requirements/test-api/specification-shaped-tests.feature).

## Tag filtering

Tags on features, rules and scenarios are evaluated against `tagExpression` as each test file declares its tests. Tags cascade down the feature file: a feature's tags apply to every scenario in it, and a rule's tags to the rule's scenarios. A scenario is selected on its own tags together with those it inherits. Tags on an Examples section select nothing, so every row is selected with its scenario.

- With no expression set, all scenarios run.
- An expression that admits no scenario in the requirements set fails the run when the entry point loads, since the run could demonstrate nothing.
- An excluded scenario leaves no trace: no test, no placeholder, no event of any kind, and no place in the [snapshot](./execution-record.md#the-snapshot).
- A rule or feature whose every scenario is excluded runs none of its hooks.
- The syntax is Cucumber's: see [Cucumber's tag expression docs](https://cucumber.io/docs/cucumber/api/#tag-expressions).

## Metadata

Run context recorded on the [execution record](./execution-record.md)'s `run` event: environment, run type, platform, or whatever your own tooling needs. It is one JSON object, in your own vocabulary. Exempla records it exactly as declared and attaches no meaning to it, so it never changes which scenarios run or how.

```typescript
export default {
    specification: {
        requirements: 'requirements/**/*.feature',
        tests: 'tests/**/*.spec.ts',
    },
    executionRecordFile: './output/acceptance.jsonl',
    metadata: {
        environment: 'staging',
        runType: 'smoke',
        browser: { name: 'chrome', channel: 'beta' },
    },
};
```

Metadata accepts what JSON writes without loss:

| Value | Recorded as |
|---|---|
| `null`, a boolean, a string or a finite number | Itself |
| An array, or a plain object made with `{}` or with no prototype | Its contents, each checked by the same rule. A property whose value is `undefined` is left out, so `{ branch: process.env.BRANCH }` records no `branch` where the variable is unset |
| A value with its own `toJSON`, such as a `Date` | Its JSON form, checked by the same rule |
| An `Error` | As an [`Error` in log detail](./logger.md#errors-in-detail) is: its `name`, `message` and `stack`, its `cause` when it has one, and its own enumerable properties |

Anything else fails the run when the entry point loads, naming the key, rather than vanishing from the record. That includes a `Map`, a `Set`, a class instance, a function, a symbol, a `BigInt`, a non-finite number, `undefined` in an array and a circular structure. Spread a class instance into a plain object to record its public fields.

- The object is copied when the run opens, so later changes to the exported object never reach the record.
- Without `executionRecordFile`, metadata is accepted but goes nowhere, because there is no `run` event to carry it.

Validation is specified in [run-scoped-configuration.feature](../../core/requirements/configuration/run-scoped-configuration.feature), and recording in [execution-record/requirements-snapshot.feature](../../core/requirements/execution-record/requirements-snapshot.feature). Which values serialise, and how, is in [the serialiser's values.feature](../../utils/serialiser/requirements/values.feature).
