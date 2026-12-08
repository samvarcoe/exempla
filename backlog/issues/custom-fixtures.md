# Custom fixtures: register scenarios on the project's extended test

*Raised 2026-10-12 while designing [native arguments](../../core/design/test-api.md#story-native-tests), which leaves them out of scope.*

## Problem

[Native arguments](../../core/design/test-api.md#story-native-tests) hands a scenario the fixtures the framework's own `test` provides. Playwright and Vitest projects also define their own with `test.extend`:

```typescript
// fixtures.ts
export const test = base.extend<{ signInPage: SignInPage; account: Account }>({
    signInPage: async ({ page }, use) => use(new SignInPage(page)),
    account: async ({}, use) => use(await createAccount()),
});
```

The driver registers every scenario on the framework's base `test`, so a scenario that requests `signInPage` gets nothing. Most real Playwright suites keep page objects, authentication and seeded data in custom fixtures. Without them the Playwright integration serves only projects that use the built-in fixtures alone.

## Questions for the design phase

- **Handing over the extended test.** The driver needs the project's extended `test` at run time. Where it is declared, given that the configuration file and the spec files name no runner ([driver](../../adapters/driver/design.md) AC3). One extended test per project, or one per spec file, as Playwright allows.
- **Types.** The extended test's fixture types reach a scenario's native arguments through the registry native arguments sets up, without a cast in every spec file.
- **Vitest.** On 5.0.2 a fixture from an extended `test` reaches a scenario as `undefined`, `auto` fixtures never set up, and `test.override` fails the scenario with `FixtureParseError`. Two causes: the driver registers on base `test`, and it wraps the test function as `(context) => fn(context)`, a first parameter Vitest cannot read fixture names from.
- **Reserved names.** Exempla's helpers join the first argument under reserved names (`given`, `span`, `example`), and no built-in fixture claims one. A custom fixture can, so refusing it at load time, naming the fixture, lands here.
- **Worker-scoped fixtures and options fixtures.** Whether anything differs from test-scoped fixtures once the extended test is the one registered on.

## Sequencing

After the 0.9 preview and before 1.0. A Playwright project can bind scenarios without it, keeping page objects and authentication outside fixtures, and it is additive. [Native arguments](../../core/design/test-api.md#story-native-tests) already carries a scenario's native arguments in the shape custom fixtures arrive in.

## Claims to restore

Once a scenario receives the project's fixtures, restore the claims the preview narrowed: the README's intro and Native arguments row, the glossary's "built-in fixtures", the Playwright and Vitest guides' openings and *Fixtures are … own* bullets, and the *Custom fixtures* line of the README's *Known limitations*.

## Done when

It is designed, specified and built as a feature: a scenario requesting a fixture from the project's extended test receives it, typed, on every runner whose framework offers `test.extend`.

Core's suite then binds the [native-tests.feature](../../core/requirements/test-api/native-tests.feature) scenario only a framework reading argument names reaches: *Native arguments asked for in a form the framework refuses*.
