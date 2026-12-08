# Gherkin Support

What Exempla reads from a feature file, and where its treatment of Gherkin deliberately differs from Cucumber's. Exempla reads standard Gherkin with the official Cucumber parser, so existing feature files parse unchanged. The differences below are all in what Exempla does with the parsed content.

## Differences from Cucumber

- **No step definitions.** Steps are never pattern-matched or executed one by one. The scenario's test function implements the whole scenario, and each step's keyword and text go into the [execution record](./execution-record.md) as written, as the scenario's content.
- **`<placeholder>` text is never substituted.** A placeholder in a step is documentation of what varies, not a template variable. Values live in the test file.
- **Examples tables give names, not data.** A row's first-column cell names its example, and each `scenario.each` entry's `name` must match a row. Parameter values are declared in the test file's `examples` array, typed and inferred, rather than parsed from the table.
- **Further columns, data tables and doc strings are content.** They go into the [snapshot](./execution-record.md#the-snapshot) as written, but never reach a test and are never checked.
- **Backgrounds are implemented in each scenario's test.** A Background's steps are part of every scenario in its scope, so each scenario's test function implements them, as it does its other Given steps ([Backgrounds](#backgrounds)).
- **`Scenario`, `Example`, `Scenario Outline` and `Scenario Template` are equivalent.** All four parse to a scenario, and the record carries the keyword as written. A scenario is parameterised when it has an Examples table, whatever its keyword.

The reasoning behind dropping the step layer is recorded in the [Design Philosophy](../design-philosophy.md).

## Backgrounds

A feature's Background covers every scenario in the feature, those inside rules included. A rule's Background covers that rule's scenarios. Each scenario's test function implements its Background steps in its [Given phase](./test-api.md#preconditions-and-givenmet), above `given.met()`. A shared function keeps them in one place:

```typescript
// Background: Given the user has a registered account
const registeredAccount = (span: SpanFunction): Promise<Account> => span('Register an account', async () => {
    const service = createAuthService();
    const user = { email: 'user@example.com', password: 'correct-horse-battery-staple' };

    const { registered } = await service.register(user);
    expect(registered, 'the account should be registered').to.equal(true);

    return { service, user };
});

scenario('Registered user signs in with correct credentials', async ({ given, span }) => {
    const { service, user } = await registeredAccount(span);
    given.met();

    const { signedIn } = await service.signIn(user);
    expect(signedIn, 'the user should be signed in').to.equal(true);
});
```

A scenario inside a rule implements the feature's Background first, then the rule's.

The [snapshot](./execution-record.md#the-snapshot) carries each Background on the feature or rule that declares it, and the [acceptance report](./acceptance-report.md#the-shape) shows it on that entry.
