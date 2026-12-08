# Running under the Mocha CLI

[Mocha](https://mochajs.org/) runs Exempla specifications directly. Exempla plugs into it as a root hook plugin, so Mocha's execution modes and reporters work as in any Mocha project. Exempla needs Mocha's default `bdd` interface ([the wiring](#the-wiring)), does not support `--watch` or `--dry-run` ([unsupported processes](../reference/configuration.md#unsupported-processes)), and gives no reporter the scenario's own code ([running](#running)). This guide wires up the specification from [Basic Usage](../../README.md#basic-usage) and runs it.

## Packages

Install Exempla alongside `mocha`. Mocha 10.3 and later and Mocha 11 are supported.

Exempla's peer dependency on Mocha is optional. npm checks whichever Mocha is in your tree but never installs one for you, so list it explicitly, as the command below does. TypeScript projects also need `@types/mocha` for Mocha's globals and its context, and plain-JavaScript projects can skip it. The setup below uses [chai](https://www.chaijs.com/) for assertions, but any assertion library works:

```bash
npm install --save-dev exempla mocha chai typescript @types/node @types/mocha @types/chai
```

> The package is ESM-only. Use a modern `moduleResolution` setting: `nodenext`, `node16`, or `bundler`.

No loader is needed: Node runs TypeScript test files itself by stripping the types. That brings three rules, and the `tsconfig.json` below turns a breach of any of them into a compile error:

- A relative import names the `.ts` file: `./sign-in.ts`, not `./sign-in.js`.
- A type-only import says `import type`.
- The syntax is erasable: no enums, namespaces or parameter properties.

## The wiring

Mocha needs to know where the test files live, and it loads Exempla's entry point, `exempla/mocha`, from its `require` array. The entry point opens the run from the configuration file before any test file loads ([configuration reference](../reference/configuration.md)). Three small files complete the setup:

`.mocharc.json`:

```json
{
    "require": ["exempla/mocha"],
    "spec": ["tests/**/*.spec.ts"]
}
```

Keep Mocha's default `bdd` interface. Exempla registers tests through `describe`, `it` and their hooks, so a project set to `ui: tdd` or `qunit` cannot load its specs.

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
        "types": ["mocha", "node", "exempla/mocha"],
        "noEmit": true,
        "allowImportingTsExtensions": true,
        "verbatimModuleSyntax": true,
        "erasableSyntaxOnly": true
    },
    "include": ["tests", "exempla.config.ts"]
}
```

The entry point is named twice, by the same subpath. In Mocha's `require` array, `exempla/mocha` loads it at runtime. In `types`, it activates the declarations that type the [native arguments](../reference/test-api.md#native-arguments-and-options) as Mocha's. If one line changes without the other, the tests still run, but `this` is typed `unknown` in a scenario's test function.

Setting `types` also stops TypeScript including every `@types` package automatically. So the array lists everything the globals need: Mocha's, Node's and Exempla's.

Project layout:

```
├── .mocharc.json
├── exempla.config.ts
├── tsconfig.json
├── requirements/
│   └── user-registration.feature
└── tests/
    └── user-registration.spec.ts
```

Code the project needs in every process, such as the [logger](../reference/logger.md)'s console level, goes in a setup file. List it in the `require` array beside the entry point: `"require": ["./setup.ts", "exempla/mocha"]`. The configuration file is the wrong place for it, because it evaluates only once, in the launching process.

## Native arguments and options

A scenario's test function receives Mocha's `Context` bound to `this`, as a native test does. Exempla's helpers arrive alone in the first parameter: `async function ({ given }) { this.timeout(30_000); ... }`. An arrow function has no context, as in native Mocha. There is no `done` callback, because Exempla awaits the promise the function returns.

Mocha takes no native options, so a scenario sets its own through the context. `this.timeout()`, `this.slow()` and `this.retries()` work as in any Mocha test, and Mocha, not Exempla, enforces them.

`this.skip()` before `given.met()` declares the precondition unmet, as [`given.unmet(reason)`](../reference/test-api.md#declaring-a-precondition-unmet) does. The scenario reads `skipped`, and Mocha prints the test pending. Mocha's skip takes no reason, so the record carries a fixed one that points to `given.unmet(reason)`.

After `given.met()`, `this.skip()` fails the test: `A native skip may not be called after given.met()`. In a hook, it stops the scenarios beneath it before their test functions run, so they read `inconclusive` while Mocha prints them pending.

## Running

Run from the project root. Exempla finds the configuration file there, and the `specification` declarations resolve from Mocha's working directory:

```bash
npx mocha tests/user-registration.spec.ts
```

Naming a spec file runs only that specification. The console is unaffected, and the [acceptance report](../reference/acceptance-report.md#reading-coverage) reads every other feature with a test file as `unbound`, which never stops a pass. A feature with no test file reads `unimplemented` in any run. A bare `npx mocha` runs everything the spec glob matches.

```
  User Registration
    ✔ New user registers with valid details
    Invalid registrations create no account
      ✔ Email address already registered
      Invalid email address format
        ✔ an empty string
        ✔ an address missing the @ symbol
        ✔ whitespace only


  5 passing (5ms)
```

Mocha prints a parameterised scenario's group after the plain scenarios in its feature or rule. Placing Examples tables last, as this feature does, keeps the console in step with the feature file. The [test API reference](../reference/test-api.md#run-order) covers the ordering rules.

Mocha prints every test it did not run as pending, whether the test was skipped or the scenario [has no test](../reference/test-api.md#scenarios-with-no-test). The [execution record](../reference/execution-record.md#reading-the-record) tells them apart.

A reporter that shows a test's code, such as Mochawesome, shows Exempla's wrapper for every scenario rather than its test function.

The [example project](../../examples/) is a complete, runnable version of this setup, installed and run against every packed release.

## When something fails

What Mocha does with a failure, and what the [acceptance report](../reference/acceptance-report.md#where-a-failure-lands) then reads, verified on Mocha 11.7.6:

- **A failing `beforeEach` or `afterEach` hook ends its suite.** Mocha runs no further test in the feature or rule the hook belongs to, and those scenarios read `inconclusive`.
- **A spec file that throws as it loads ends a serial run.** No later file loads. In parallel the other files still run. Either way the run fails.
- **An error thrown after its test has finished**, from a timer or an unawaited promise, fails whichever test is running when it lands. That test then reads `inconclusive`. With no test running, a serial run exits 7, and a parallel run loses the error and exits 0.
