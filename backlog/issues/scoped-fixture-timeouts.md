# Cut-short fixtures carry timeout headroom

## Symptom

Core's cut-short fixtures (`acceptance-report/times-out-*`, `execution-record/scenario-timeout`, `execution-record/after-hook-outlasts-test-function`, `spans/timeout`) set their timeout in the project's runner configuration. That timeout also covers the hooks and Exempla's test-ended hook, so each fixture carries 200ms of headroom ([core README](../../core/README.md#the-acceptance-suite)).

With [native options](../../core/design/test-api.md#story-native-tests), a fixture could set the timeout on the one function it cuts short and leave the rest on the runner's defaults.

## What it needs

- Each runner sets the scoped timeout its own way: Vitest in the scenario's options, Playwright through `testInfo.setTimeout()`, Mocha and WebdriverIO through the context in the test function. So a fixture needs a test file per runner
- Core's specs name no runner, so the call needs a way to pick a project's test file per runner

## Done when

The cut-short fixtures scope their timeout to the function they target and the headroom convention retires, or a design decision records why it stays.
