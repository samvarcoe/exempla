# The Example Project

Complete, runnable Exempla consumer projects, one per supported test runner. Each is an executable specification you can run, break, filter and parallelise, to see how Exempla behaves, and a suite whose patterns you can copy into your own.

- The [top-level README](../README.md)'s example code is drawn from these files.
- Each project is installed and run against every packed release, so it always reflects a working setup.

The decisions that shaped the projects are recorded in their [design doc](design.md).

## Layout

Each project stands alone: copy the one for your runner. All four hold the same feature files, the same Exempla configuration and the same report script. Each tests the application at the level its runner's users test at.

| Project | Runner | Tests | Where Exempla is loaded |
|---|---|---|---|
| [`mocha/`](./mocha/) | The [Mocha CLI](../docs/guides/mocha.md) | An auth service library, imported directly | The entry point, in `.mocharc.json`'s `require`, beside the per-process setup file |
| [`vitest/`](./vitest/) | [Vitest](../docs/guides/vitest.md) | The same library | The entry point, in `vitest.config.ts`'s `plugins`. Beside it are the `sequence.hooks: 'list'` setting Exempla requires, and the per-process setup file |
| [`playwright/`](./playwright/) | The [Playwright](../docs/guides/playwright.md) test runner | A sign-in page, opened from disk in Chromium | The entry point, imported by `playwright.config.ts` after the per-process setup file |
| [`wdio/`](./wdio/) | The [WebdriverIO](../docs/guides/webdriverio.md) testrunner | The same page, in headless Chrome | Exempla's service, in `wdio.conf.ts`'s `services`, beside the spec reporter. It comes after the per-process setup file |

Within each project:

| Files | Role |
|---|---|
| `requirements/user-registration.feature` and `tests/user-registration.spec.ts` | The minimal pair shown in the top-level README |
| `requirements/user-sign-in.feature` and `tests/user-sign-in.spec.ts` | Every other feature: see below |
| `src/working/` | The system under test: the application, and the mail catcher it sends mail to, a small server that hands each test an inbox of its own |
| `src/broken/` | A faulty version of the same files, swapped in by `npm run test:broken` |
| `package.json` | The `imports` map that picks `src/working/` or `src/broken/`, and the scripts below |
| `exempla.config.ts` | The Exempla configuration: the specification, the execution record path, metadata, and the `TAGS` passthrough |
| `setup.ts` | Per-process setup, loaded in every process: the console level |
| `report.ts` | Renders the last run's record as the [HTML report](../docs/reference/html-report.md), for `npm run report` |
| `tsconfig.json` | The recommended compiler settings, with the entry point's subpath in `types` to type the native arguments and options |
| `eslint.config.js` | The project's own lint configuration |

The Playwright and WebdriverIO projects also hold `tests/pages.ts`, the page model their specs drive the page through.

The sign-in pair shows:

- a feature-level Background, written as a plain function each test calls
- rules
- tags at all three levels
- a parameterised scenario
- a declared skip, with `given.unmet()`
- an unimplemented scenario
- a rule's hooks starting and stopping the mail catcher, with spans around their work
- spans nested in tests, as each helper's precondition builds on the last
- logging, in a hook's span and in a test
- the runner's native arguments: Mocha's `this`, Vitest's context `expect`, Playwright's `page`, and WebdriverIO's `browser`

Every test starts clean. Each gets its own library instance or browser page, and its own inbox, so the specs hold under every execution mode their runner offers.

## Running it

Install and run from the project for your runner: `mocha/`, `vitest/`, `playwright/` or `wdio/`.

```bash
npm install
npm test
```

> `npm install` takes the published `exempla` from npm. Contributors run the example against the working tree through the packaging suite instead ([Testing Guide](../tests/README.md#packaging-tests)).

| Command | Demonstrates |
|---|---|
| `npm test` | The default run. All executed tests pass, and a declared skip and an unimplemented scenario show as not run. Vitest, Playwright and WebdriverIO run files in parallel workers by default |
| `npm run test:parallel` | Mocha only: parallel workers joining a single run and a single report |
| `npm run test:broken` | The broken version. Beside the passing tests are a failure, a blocked test, and a rule whose scenarios never run because its hook fails |
| `TAGS='not @email' npm test` | Tag filtering. The excluded rule leaves no trace in the run or the report |
| `npm run report` | The [HTML report](../docs/reference/html-report.md) of the last run, written to `output/acceptance.html`. Open it after a default or broken run to read the run as the annotated feature files |
| `npm run typecheck` | The shipped type declarations, resolving under the recommended compiler settings, against both versions |
| `npm run lint` | The project's lint configuration |

Every run writes the [execution record](../docs/reference/execution-record.md) to the project's `output/acceptance.jsonl`. Open it after a run to see the events behind the console output.

## The statuses it shows

The sign-in specification gives each of these statuses a scenario to appear on:

| Status | On the record | Scenario | Run |
|---|---|---|---|
| `passed` | `test-function-ended` with `ended: "returned"` | Most scenarios | Any |
| `skipped` | `given-unmet` carrying the reason, then `test-function-ended` with `ended: "given-unmet"` | "User signs in through their organisation's identity provider", declared unmet when the test environment configures no identity provider in `IDENTITY_PROVIDER_URL` | Any |
| `unimplemented` | In the `binding` event's `unimplemented` set, with no execution | "Reusing a reset link", a scenario with no test yet | Any |
| `failed` | `test-function-ended` with `ended: "threw"` and `phase: "behaviour"` | "Failure at the lockout threshold", whose third failed attempt does not lock the account | Broken |
| `blocked` | `test-function-ended` with `ended: "threw"` and `phase: "given"` | "Sign-in to a locked account", whose setup cannot lock the account before `given.met()` | Broken |
| `inconclusive`, never run | No `test-started` event. The cause is on the rule's `span-ended` event, in its `error` | Every implemented scenario of the "Account owners recover locked accounts by email" rule, whose before hook cannot start the mail catcher | Broken |

## Working and broken

`npm run test:broken` turns on the `broken` import condition, and the `imports` map in `package.json` then resolves each `#` import to `src/broken/` in place of `src/working/`. The specs import only `#auth-service`, `#mail-catcher` or `#site`, so they run unchanged against either version. The Playwright and WebdriverIO configurations import `#site`, the page's base URL.

Each runner turns the condition on its own way:

| Runner | `npm run test:broken` runs |
|---|---|
| Mocha | `mocha --conditions=broken` |
| Vitest | `vitest run --mode broken`. Vite ignores Node's conditions, so `vitest.config.ts` adds the condition in `broken` mode |
| Playwright | `npm test --node-options=--conditions=broken --`, which sets `NODE_OPTIONS` for `playwright test` on every OS |
| WebdriverIO | `npm test --node-options=--conditions=broken --`, which sets `NODE_OPTIONS` for `wdio run wdio.conf.ts` on every OS |

The broken version carries two faults:

- **The lockout is off by one.** The account locks on the fourth failed attempt. Where a scenario meets the fault decides its status: after `given.met()` it fails the test, and before it, it blocks the test.
- **The mail catcher fails to start.** The email rule's before hook throws inside its span, so the runner never runs the rule's scenarios.

Every other scenario passes on the broken version.

## Breaking it further

A green project cannot show Exempla refusing to run. Provoke it yourself:

- Rename any scenario title in a feature file, and run again. The run fails, naming the now-unmatched test and the file to open, and that file runs none of its tests.
- Rename `exempla.config.ts`. The run stops before any test executes, naming the files it looked for and where.
- Add a feature file with a syntax error under `requirements/`, bound by no test. The run stops as the configuration is read, before any test executes, naming the file.
- In `vitest/`, remove `sequence.hooks: 'list'` from `vitest.config.ts`. The run is refused before it opens, naming the setting, and the previous run's record is left untouched.
- In `playwright/`, write a scenario's first parameter without destructuring it, as `async (first, testInfo) => …`. Playwright refuses the file as it loads, as it refuses a native test written that way.
- In `wdio/`, set `framework` in `wdio.conf.ts` to another framework, such as `'jasmine'`. The run is refused before any worker starts, naming the setting.

The [Maintaining your specification](../README.md#maintaining-your-specification) table catalogues what every kind of specification change does to a run.
