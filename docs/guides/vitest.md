# Running under Vitest

[Vitest](https://vitest.dev/) runs Exempla specifications directly. Exempla plugs into it as a plugin, so Vitest's execution modes and reporters work as in any Vitest project. Exempla needs `sequence.hooks: 'list'` ([the wiring](#the-wiring)) and one project per configuration ([execution modes](#execution-modes)). It does not support watch mode, `vitest list` or the VS Code extension ([unsupported processes](../reference/configuration.md#unsupported-processes)), custom fixtures ([native arguments](#native-arguments-and-options)) or selecting a scenario by line ([running](#running)). This guide wires up the specification from [Basic Usage](../../README.md#basic-usage) and runs it.

## Packages

Install Exempla alongside `vitest`. Vitest 5.0.1 and later is supported.

Exempla's peer dependency on Vitest is optional. npm checks whichever Vitest is in your tree but never installs one for you, so list it explicitly, as the command below does. The entry point's type declarations import Vitest's own types, so the `tsconfig.json` below compiles only with Vitest installed. The setup uses [chai](https://www.chaijs.com/) for assertions, but Vitest's own `expect` works as well:

```bash
npm install --save-dev exempla vitest chai typescript @types/node @types/chai
```

> The package is ESM-only. Use a modern `moduleResolution` setting: `nodenext`, `node16`, or `bundler`.

Vitest compiles test files through Vite, but Node loads `exempla.config.ts` itself by stripping the types. Vite's aliases and plugins never apply to it. That brings three rules for the file and anything it imports, and the `tsconfig.json` below turns a breach of any of them into a compile error:

- A relative import names the `.ts` file: `./sign-in.ts`, not `./sign-in.js`.
- A type-only import says `import type`.
- The syntax is erasable: no enums, namespaces or parameter properties.

## The wiring

Vitest needs to know where the test files live, to load Exempla's plugin, and to run after-hooks in registration order. Three small files complete the setup:

`vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import { exempla } from 'exempla/vitest';

export default defineConfig({
    plugins: [exempla()],
    test: {
        include: ['tests/**/*.spec.ts'],
        sequence: { hooks: 'list' },
    },
});
```

- **`exempla()` is the plugin Exempla's entry point exports.** It opens the run from the configuration file in the main process, before any worker exists ([configuration reference](../reference/configuration.md)). It also adds a setup file of its own, so every worker loads Exempla before any test file.
- **`sequence.hooks: 'list'` is required.** Exempla needs after-hooks to run in registration order, and Vitest's default runs them in reverse. A configuration without the setting is refused before the run opens, so the previous run's [execution record](../reference/execution-record.md) survives. The setting governs the project's own after-hooks too.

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
        "types": ["node", "exempla/vitest"],
        "noEmit": true,
        "allowImportingTsExtensions": true,
        "verbatimModuleSyntax": true,
        "erasableSyntaxOnly": true
    },
    "include": ["tests", "exempla.config.ts", "vitest.config.ts"]
}
```

The entry point is named twice, by the same subpath. Imported in `vitest.config.ts`, `exempla/vitest` loads it at runtime. In `types`, it activates the declarations that type the [native arguments and options](../reference/test-api.md#native-arguments-and-options) as Vitest's. If one changes without the other, the tests still run, but a scenario's first parameter lacks Vitest's context and its native options are typed `unknown`.

Setting `types` also stops TypeScript including every `@types` package automatically. So the array lists everything the globals need: Node's and Exempla's.

Project layout:

```
├── vitest.config.ts
├── exempla.config.ts
├── tsconfig.json
├── requirements/
│   └── user-registration.feature
└── tests/
    └── user-registration.spec.ts
```

Code the project needs in every process, such as the [logger](../reference/logger.md)'s console level, goes in a setup file. Vitest runs setup files in workers only, so `vitest.config.ts` also imports it for the main process:

```typescript
import './setup.ts';

export default defineConfig({
    plugins: [exempla()],
    test: {
        include: ['tests/**/*.spec.ts'],
        setupFiles: ['./setup.ts'],
        sequence: { hooks: 'list' },
    },
});
```

The configuration file is the wrong place for per-process code, because it evaluates only once, in the main process.

## Execution modes

Every execution mode Vitest offers works, and each run writes one execution record:

| Mode | Set by |
|---|---|
| Parallel | the default: `pool: 'forks'`, files in parallel |
| Serial | `fileParallelism: false` |
| Concurrent | `sequence.concurrent: true` |
| Non-isolated | `isolate: false` |
| Threads | `pool: 'threads'` |

Two differences from a serial Mocha run:

- **A [binding validation](../reference/test-api.md#binding-validation) failure stops only its file.** The failing file runs none of its tests, and other files still run. The run fails.
- **One project per configuration.** Vitest runs a plugin once per entry in `projects`, which would open the run once per project. A configuration with several `projects` is not supported.

## Native arguments and options

A scenario's test function receives Vitest's `TestContext` as its first parameter, with Exempla's helpers among its members: `async ({ given, onTestFinished }) => ...`. `onTestFinished()`, `signal` and `annotate()` work as in any Vitest test, and Vitest, not Exempla, honours them.

- **Fixtures are Vitest's own.** A fixture defined with `test.extend` cannot yet reach a scenario: the scenario receives `undefined` in its place. Overriding a fixture with `test.override` fails the scenario with `FixtureParseError`.
- **Native options are Vitest's `TestOptions`.** Vitest fixes a test's timeout and retries when the test registers, so a scenario passes them where a native test does: `scenario(name, { timeout: 120_000, retry: 2 }, fn)`, or `options` on `scenario.each()`. Project-wide defaults stay in `vitest.config.ts`, as `testTimeout` and `hookTimeout`.
- **`skip()` before `given.met()` declares the precondition unmet**, as [`given.unmet(reason)`](../reference/test-api.md#declaring-a-precondition-unmet) does. The scenario reads `skipped`, with the note as its reason: `skip('no sandbox in this environment')`. A skip with no note records a fixed reason that points to `given.unmet(reason)`.
- **`skip()` after `given.met()` fails the test**: `A native skip may not be called after given.met()`. In a hook, it stops the scenarios beneath it before their test functions run, so they read `inconclusive` while Vitest prints them skipped.

## Running

Run from the project root with `vitest run`. Exempla finds the configuration file there, and the `specification` declarations resolve from Vitest's working directory. Plain `vitest` in a terminal starts watch mode, which Exempla does not support ([unsupported processes](../reference/configuration.md#unsupported-processes)):

```bash
npx vitest run tests/user-registration.spec.ts --reporter=tree
```

Naming a spec file runs only that specification. The console is unaffected, and the [acceptance report](../reference/acceptance-report.md#reading-coverage) reads every other feature with a test file as `unbound`, which never stops a pass. A feature with no test file reads `unimplemented` in any run. A bare `npx vitest run` runs everything the `include` glob matches.

```
 ✓ tests/user-registration.spec.ts (5 tests) 3ms
   ✓ User Registration (5)
     ✓ New user registers with valid details 1ms
     ✓ Invalid registrations create no account (4)
       ✓ Email address already registered 0ms
       ✓ Invalid email address format (3)
         ✓ an empty string 0ms
         ✓ an address missing the @ symbol 0ms
         ✓ whitespace only 0ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
```

The console follows the feature file's order exactly. It prints each status as follows, and the [execution record](../reference/execution-record.md#reading-the-record) tells them apart:

| Scenario | Vitest prints |
|---|---|
| Skipped | skipped |
| Blocked | failed, with the value its Given threw |
| Never run, because a `beforeAll` hook failed | skipped |
| Never run, because a `beforeEach` hook failed | failed |
| [Unimplemented](../reference/test-api.md#scenarios-with-no-test) | todo, with a `(no test)` suffix |

**No scenario has a location**, even with `includeTaskLocation` on, as the editor extension sets it. Select scenarios by file or by name (`-t`). Running a test by line, such as `tests/user-registration.spec.ts:16`, finds no test, and an editor integration cannot place a scenario.

The [example project](../../examples/vitest/) is a complete, runnable version of this setup, installed and run against every packed release.

## When something fails

What Vitest does with a failure, and what the [acceptance report](../reference/acceptance-report.md#where-a-failure-lands) then reads, verified on Vitest 5.0.2:

- **A failing `beforeEach` or `afterEach` hook fails only its own scenario.** The rest of the feature runs. A failing `afterEach` prints the scenario as failed, but the report reads `passed`. If the hook's work ran in a span, the error is on that span's entry.
- **A failed [soft assertion](../reference/test-api.md#soft-assertions) prints twice.** Vitest prints it when it holds it, and again when Exempla throws it: at the next `given.met()` or `given.unmet(reason)` call, or as the test function returns. It is one failure.
- **An error thrown after its test has finished**, from a timer or an unawaited promise, fails the run as an unhandled error while tests are still running. Once the last test has finished, the error is lost and the run exits 0.
