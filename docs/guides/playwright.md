# Running under Playwright

The [Playwright test runner](https://playwright.dev/docs/intro) runs Exempla specifications directly. Exempla plugs into it through the runner's configuration file, so Playwright's execution modes, reporters and built-in fixtures work as in any Playwright project. Exempla supports one project per run ([the wiring](#the-wiring)). It does not support `--list`, UI mode or the VS Code extension ([unsupported processes](../reference/configuration.md#unsupported-processes)), custom fixtures ([native arguments](#native-arguments-and-options)) or selecting a scenario by line ([running](#running)). This guide wires up the specification from [Basic Usage](../../README.md#basic-usage) and runs it.

## Packages

Install Exempla alongside `@playwright/test`. Playwright 1.63 and later is supported.

Exempla's peer dependency on Playwright is optional. npm checks whichever Playwright is in your tree but never installs one for you, so list it explicitly, as the command below does. The entry point's type declarations import Playwright's own types, so the `tsconfig.json` below compiles only with Playwright installed. The setup uses [chai](https://www.chaijs.com/) for assertions, but Playwright's own `expect` works as well:

```bash
npm install --save-dev exempla @playwright/test chai typescript @types/node @types/chai
```

Exempla needs no browser. Install Playwright's browsers only if your tests drive one.

> The package is ESM-only. Use a modern `moduleResolution` setting: `nodenext`, `node16`, or `bundler`.

Playwright compiles test files itself, but Node loads `exempla.config.ts` by stripping the types. That brings three rules for the file and anything it imports, and the `tsconfig.json` below turns a breach of any of them into a compile error:

- A relative import names the `.ts` file: `./sign-in.ts`, not `./sign-in.js`.
- A type-only import says `import type`.
- The syntax is erasable: no enums, namespaces or parameter properties.

## The wiring

Playwright needs to know where the test files live, and it loads Exempla's entry point, `exempla/playwright`, from its configuration file. Three small files complete the setup:

`playwright.config.ts`:

```typescript
import { defineConfig } from '@playwright/test';
import './setup.ts';
import 'exempla/playwright';

export default defineConfig({
    testDir: 'tests',
});
```

- **`import 'exempla/playwright'` loads the entry point.** Playwright has no way to register a plugin, but it loads its configuration file in every process before any test file, the main process first. The entry point opens the run from the configuration file in the main process ([configuration reference](../reference/configuration.md)), and each worker joins that run.
- **Per-process setup is imported above it.** Code the project needs in every process, such as the [logger](../reference/logger.md)'s console level, goes in a setup file. Importing it before the entry point means the run opens with it in place. Playwright's `globalSetup` runs too late for this, because the main process has already loaded the configuration, and opened the run, by then.
- **One project.** Playwright runs every test once per entry in `projects`, and Exempla supports a run with at most one. A configuration with no `projects`, like the one above, runs as one project.

`exempla.config.ts`:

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

`tsconfig.json`:

```json
{
    "compilerOptions": {
        "strict": true,
        "module": "nodenext",
        "moduleResolution": "nodenext",
        "target": "ES2022",
        "types": ["node", "exempla/playwright"],
        "noEmit": true,
        "allowImportingTsExtensions": true,
        "verbatimModuleSyntax": true,
        "erasableSyntaxOnly": true
    },
    "include": ["tests", "exempla.config.ts", "setup.ts", "playwright.config.ts"]
}
```

The entry point is named twice, by the same subpath. Imported in `playwright.config.ts`, `exempla/playwright` loads it at runtime. In `types`, it activates the declarations that type the [native arguments and options](../reference/test-api.md#native-arguments-and-options) as Playwright's. If one changes without the other, the tests still run, but a scenario's first parameter lacks Playwright's fixtures and its native options are typed `unknown`.

Setting `types` also stops TypeScript including every `@types` package automatically. So the array lists everything the globals need: Node's and Exempla's.

Project layout:

```
├── playwright.config.ts
├── setup.ts
├── exempla.config.ts
├── tsconfig.json
├── requirements/
│   └── user-registration.feature
└── tests/
    └── user-registration.spec.ts
```

`exempla.config.ts` is the wrong place for per-process code, because it evaluates only once, in the main process.

## Execution modes

Every execution mode Playwright offers works, and each run writes one execution record:

| Mode | Set by |
|---|---|
| Parallel | the default: files in parallel workers |
| Serial | `workers: 1` |
| Fully parallel | `fullyParallel: true`: the tests of one file spread across workers |

- **A feature's or rule's `beforeAll` hooks run once per worker.** When Playwright spreads a feature's or rule's scenarios across workers, its `beforeAll` hooks and the spans in them run in each of those workers. Each run is on the record, so a fully parallel report can show one setup span several times.
- **A [binding validation](../reference/test-api.md#binding-validation) failure stops the whole run.** A file that fails as it loads stops the run before any test executes, as on a serial Mocha run.

## Native arguments and options

A scenario's test function receives Playwright's fixtures as its first parameter, with Exempla's helpers among them. Its second parameter is Playwright's `TestInfo`: `async ({ given, page }, testInfo) => ...`. The fixtures, `testInfo.setTimeout()`, `testInfo.attach()` and the rest work as in any Playwright test, and Playwright, not Exempla, honours them.

- **The first parameter is destructured.** Playwright prepares only the fixtures a function names, and reads those names from a destructured first parameter. It refuses a first parameter that is not destructured, such as `async (first, testInfo) => ...`, in a scenario as in a native test. The file then fails as it loads.
- **Fixtures are Playwright's own.** A fixture defined with `test.extend` cannot yet reach a scenario.
- **Native options are Playwright's test details, `tag` and `annotation`.** They sit between the name and the function: `scenario(name, { annotation: { type: 'issue', description: '…' } }, fn)`, or `options` on `scenario.each()`. Retries come from the project's `retries` setting.
- **A skip before `given.met()` declares the precondition unmet**, as [`given.unmet(reason)`](../reference/test-api.md#declaring-a-precondition-unmet) does. That holds for `test.skip()` and `testInfo.skip()`, and for their `fixme` forms. The scenario reads `skipped`, with the description as its reason: `test.skip(browserName === 'webkit', 'no WebKit build of the payment widget')`. A skip with no description records a fixed reason that points to `given.unmet(reason)`.
- **A skip after `given.met()` fails the test**: `A native skip may not be called after given.met()`. In a hook, it stops the scenarios beneath it before their test functions run, so they read `inconclusive` while Playwright prints them skipped.

## Running

Run from the project root. Exempla finds the configuration file there, and the `specification` declarations resolve from Playwright's working directory:

```bash
npx playwright test tests/user-registration.spec.ts --reporter=list
```

Naming a spec file runs only that specification. The console is unaffected, and the [acceptance report](../reference/acceptance-report.md#reading-coverage) reads every other feature with a test file as `unbound`, which never stops a pass. A feature with no test file reads `unimplemented` in any run. A bare `npx playwright test` runs every test file under `testDir`.

```
Running 5 tests using 1 worker

  ✓  1 node_modules/exempla/adapters/driver/src/playwright/driver.ts:136:13 › User Registration › New user registers with valid details (1ms)
  ✓  2 node_modules/exempla/adapters/driver/src/playwright/driver.ts:136:13 › User Registration › Invalid registrations create no account › Email address already registered (0ms)
  ✓  3 node_modules/exempla/adapters/driver/src/playwright/driver.ts:136:13 › User Registration › Invalid registrations create no account › Invalid email address format › an empty string (0ms)
  ✓  4 node_modules/exempla/adapters/driver/src/playwright/driver.ts:136:13 › User Registration › Invalid registrations create no account › Invalid email address format › an address missing the @ symbol (0ms)
  ✓  5 node_modules/exempla/adapters/driver/src/playwright/driver.ts:136:13 › User Registration › Invalid registrations create no account › Invalid email address format › whitespace only (0ms)

  5 passed (301ms)
```

The console follows the feature file's order exactly. It prints each status as follows, and the [execution record](../reference/execution-record.md#reading-the-record) tells them apart:

| Scenario | Playwright prints |
|---|---|
| Skipped | skipped |
| Blocked | failed, with the value its Given threw |
| [Unimplemented](../reference/test-api.md#scenarios-with-no-test) | skipped, with a `(no test)` suffix |

**Every scenario reports Exempla's own source as its location**, as above, rather than its line in the spec file. Select scenarios by file or by title (`-g`). Running a test by line, such as `tests/user-registration.spec.ts:16`, finds no test, and an editor integration's run buttons miss the scenarios.

The [example project](../../examples/playwright/) is a complete, runnable version of this setup, installed and run against every packed release.

## When something fails

What Playwright does with a failure, and what the [acceptance report](../reference/acceptance-report.md#where-a-failure-lands) then reads, verified on Playwright 1.63.0:

- **A failed test ends its worker, as a dying process does.** The rest of the file runs in a new worker, and a retry always runs in a fresh one. Module-level state in a spec file starts again each time.
- **A failing `beforeAll` hook is charged to a test.** Playwright prints the first scenario beneath it as failed, and counts the rest of the feature or rule as `did not run`. A failing `beforeEach` hook fails only its own scenario. Every scenario a failing hook stops Playwright running reads `inconclusive`.
- **A run with no test to run fails with `No tests found`.** That includes a run whose [tag expression](../reference/configuration.md#tag-filtering) selects no scenario in the files it names. Pass `--pass-with-no-tests` where that is expected.
- **An error thrown after its test has finished**, from a timer or an unawaited promise, fails whichever test its worker is running when it lands. That test then reads `inconclusive`. With no test running in that worker, the error is lost and the run exits 0.
- **Only one project is supported.** A configuration with several `projects` runs each scenario once per project. How the report reads those executions is not yet specified. Today a scenario that fails on one project and passes on the others reads `unstable`, as a flaky one does.
