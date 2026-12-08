# Running under WebdriverIO

The [WebdriverIO testrunner](https://webdriver.io/docs/gettingstarted) runs Exempla specifications on its Mocha framework. Exempla plugs into it as a launcher service, so WebdriverIO's execution modes, services and reporters work as in any WebdriverIO project. Exempla needs the Mocha framework and one capability per run ([the wiring](#the-wiring)). It does not support `--watch` or a Mocha dry run ([unsupported processes](../reference/configuration.md#unsupported-processes)). This guide wires up the specification from [Basic Usage](../../README.md#basic-usage) and runs it.

## Packages

Install Exempla alongside the testrunner's CLI, its local runner and its Mocha framework. WebdriverIO 9 is supported, from 9.33.1. The command below pins that range, since an unpinned install brings a later major.

Exempla's peer dependency on `@wdio/mocha-framework` is optional. npm checks whichever version is in your tree but never installs one for you, so list it explicitly, as the command below does. Exempla also depends on `expect-webdriverio` as an optional peer, to count soft assertions. It needs no listing, since the local runner installs it. The framework brings its own Mocha and Mocha's types, so the project lists neither `mocha` nor `@types/mocha`. The setup also uses the spec reporter, which prints each scenario under its feature and rule, and [chai](https://www.chaijs.com/) for assertions. Any reporter or assertion library works:

```bash
npm install --save-dev exempla @wdio/cli@^9.33.1 @wdio/local-runner@^9.33.1 @wdio/mocha-framework@^9.33.1 @wdio/spec-reporter@^9.33.1 chai typescript @types/node @types/chai
```

Exempla needs no browser, but the testrunner opens a browser session for every spec file. So the project's capability names a browser installed on the machine.

> The package is ESM-only. Use a modern `moduleResolution` setting: `nodenext`, `node16`, or `bundler`.

The testrunner compiles test files itself, but Node loads `exempla.config.ts` by stripping the types. That brings three rules for the file and anything it imports, and the `tsconfig.json` below turns a breach of any of them into a compile error:

- A relative import names the `.ts` file: `./sign-in.ts`, not `./sign-in.js`.
- A type-only import says `import type`.
- The syntax is erasable: no enums, namespaces or parameter properties.

## The wiring

The testrunner needs to know where the test files live, and it loads Exempla's entry point, `exempla/wdio`, as a service. Three small files complete the setup:

`wdio.conf.ts`:

```typescript
import './setup.ts';
import { exempla } from 'exempla/wdio';

export const config: WebdriverIO.Config = {
    runner: 'local',
    specs: ['./tests/**/*.spec.ts'],
    capabilities: [{ browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new'] } }],
    framework: 'mocha',
    services: [exempla()],
    reporters: ['spec'],
    logLevel: 'warn',
};
```

- **`services: [exempla()]` loads the entry point.** The service opens the run from the configuration file in the launcher, before any worker starts ([configuration reference](../reference/configuration.md)). Every worker joins that run. The project's own services sit beside it in the array.
- **`framework: 'mocha'` is required.** Exempla registers on Mocha, so a configuration naming another framework is refused before the run opens. Leaving `framework` unset selects Mocha too.
- **Per-process setup is imported at the top.** Code the project needs in every process, such as the [logger](../reference/logger.md)'s console level, goes in a setup file imported at the top of `wdio.conf.ts`. The testrunner loads `wdio.conf.ts` in the launcher and again in every worker, before any test file.
- **One capability.** The testrunner runs every spec file once per capability, and Exempla supports a run with one.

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
        "types": ["node", "@wdio/mocha-framework", "exempla/wdio"],
        "noEmit": true,
        "allowImportingTsExtensions": true,
        "verbatimModuleSyntax": true,
        "erasableSyntaxOnly": true
    },
    "include": ["tests", "exempla.config.ts", "setup.ts", "wdio.conf.ts"]
}
```

The entry point is named twice, by the same subpath. Imported in `wdio.conf.ts`, `exempla/wdio` loads it at runtime. In `types`, it activates the declarations that type the [native arguments](../reference/test-api.md#native-arguments-and-options) as Mocha's. If one changes without the other, the tests still run, but `this` is typed `unknown` in a scenario's test function.

Setting `types` also stops TypeScript including every `@types` package automatically. So the array lists everything the globals need: Node's, Mocha's through the framework, and Exempla's.

Tests that drive the browser through WebdriverIO's `browser` global add `@wdio/globals/types` to the array. WebdriverIO's own declarations then compile only with `skipLibCheck: true`, as of 9.33.1.

Project layout:

```
├── wdio.conf.ts
├── setup.ts
├── exempla.config.ts
├── tsconfig.json
├── requirements/
│   └── user-registration.feature
└── tests/
    └── user-registration.spec.ts
```

`exempla.config.ts` is the wrong place for per-process code, because it evaluates only once, in the launcher.

## Execution modes

Every spec file runs in a worker of its own. The workers join one run and write one execution record:

| Mode | Set by |
|---|---|
| Parallel | the default: as many workers at once as `maxInstances` allows |
| Serial | `maxInstances: 1`: one worker at a time |

- **A [binding validation](../reference/test-api.md#binding-validation) failure stops only its file.** The file that fails as it loads runs no test, and the other files still run, as on a parallel Mocha run. The run fails.

## Native arguments and options

A scenario's test function receives Mocha's `Context` bound to `this`, as a native test does. Exempla's helpers arrive alone in the first parameter: `async function ({ given }) { this.timeout(30_000); ... }`. An arrow function has no context, as in native Mocha. There is no `done` callback, because Exempla awaits the promise the function returns.

Mocha takes no native options, so a scenario sets its own through the context. `this.timeout()`, `this.slow()` and `this.retries()` work as in any Mocha test, and `mochaOpts` in `wdio.conf.ts` sets them for the whole run. Mocha, not Exempla, enforces them.

`this.skip()` before `given.met()` declares the precondition unmet, as [`given.unmet(reason)`](../reference/test-api.md#declaring-a-precondition-unmet) does. The scenario reads `skipped`, and the testrunner prints the test skipped. Mocha's skip takes no reason, so the record carries a fixed one that points to `given.unmet(reason)`.

After `given.met()`, `this.skip()` fails the test: `A native skip may not be called after given.met()`. In a hook, it stops the scenarios beneath it before their test functions run, so they read `inconclusive` while the testrunner prints them skipped.

## Running

Run from the project root. Exempla finds the configuration file there, and the `specification` declarations resolve from the testrunner's working directory:

```bash
npx wdio run wdio.conf.ts --spec tests/user-registration.spec.ts
```

Naming a spec file runs only that specification. The console is unaffected, and the [acceptance report](../reference/acceptance-report.md#reading-coverage) reads every other feature with a test file as `unbound`, which never stops a pass. A feature with no test file reads `unimplemented` in any run. Without `--spec`, the run takes every file `specs` matches.

```
[chrome 155.0.8059.82 mac #0-0] » tests/user-registration.spec.ts
[chrome 155.0.8059.82 mac #0-0] User Registration
[chrome 155.0.8059.82 mac #0-0]    ✓ New user registers with valid details
[chrome 155.0.8059.82 mac #0-0]
[chrome 155.0.8059.82 mac #0-0]     Invalid registrations create no account
[chrome 155.0.8059.82 mac #0-0]        ✓ Email address already registered
[chrome 155.0.8059.82 mac #0-0]
[chrome 155.0.8059.82 mac #0-0]         Invalid email address format
[chrome 155.0.8059.82 mac #0-0]            ✓ an empty string
[chrome 155.0.8059.82 mac #0-0]            ✓ an address missing the @ symbol
[chrome 155.0.8059.82 mac #0-0]            ✓ whitespace only
[chrome 155.0.8059.82 mac #0-0]
[chrome 155.0.8059.82 mac #0-0] 5 passing (65ms)


Spec Files:	 1 passed, 1 total (100% completed) in 00:00:01
```

The testrunner runs Mocha, so the console order is Mocha's. A parameterised scenario's group prints after the plain scenarios in its feature or rule. Placing Examples tables last, as this feature does, keeps the console in step with the feature file. The [test API reference](../reference/test-api.md#run-order) covers the ordering rules.

The spec reporter prints each status as follows, and the [execution record](../reference/execution-record.md#reading-the-record) tells them apart:

| Scenario | The spec reporter prints |
|---|---|
| Skipped | `?` and then `-`, as for any Mocha test skipped while it runs |
| Blocked | failed, with the value its Given threw |
| [Unimplemented](../reference/test-api.md#scenarios-with-no-test) | `-`, with a `(no test)` suffix |

The [example project](../../examples/wdio/) is a complete, runnable version of this setup, installed and run against every packed release.

## When something fails

What the testrunner does with a failure, and what the [acceptance report](../reference/acceptance-report.md#where-a-failure-lands) then reads, verified on WebdriverIO 9.33.1:

- **A spec file that fails as it loads stops only that file**, and so does a worker that dies. The other files run in workers of their own. Either way the run fails.
- **A load failure prints under the testrunner's own message**, `` Unable to load spec files quite likely because they rely on `browser` object that is not fully initialized ``, whatever the cause. The cause is on the message's last line. A value that is not an Error reaches it as `Error: undefined`.
- **A failing `beforeEach` or `afterEach` hook ends its suite**, as on Mocha. No further test in the feature or rule the hook belongs to runs, and those scenarios read `inconclusive`.
- **A function or hook that outlasts its timeout is never seen to finish.** The worker ends with its run, without waiting for the function, so nothing the function does afterwards is on the record.
- **A failed `expect.soft` fails the scenario, but not a native test.** Exempla throws the failure, as on every runner ([soft assertions](../reference/test-api.md#soft-assertions)), so the testrunner fails the scenario with it. The testrunner on its own records a soft failure without failing the test, which is a defect. So a native `it` in the same project passes with one.
- **A failed `expect.soft` in a hook fails nothing**, on the runner or in the report. The testrunner holds it against no test.
- **Only one capability is supported.** A configuration with several capabilities, or with `specFileRetries`, runs each scenario more than once. How the report reads those executions is not yet specified.
