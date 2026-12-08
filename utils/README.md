# Utilities

Three sub-modules that core builds on: the Gherkin parser, the logger and the serialiser. None knows anything about a runner or core. Each is a primitive with its own tests, and the logger builds on the serialiser.

Each sits behind its own boundary, and is consumed through its entry point, `<sub-module>/src/index.ts`. The suites reach the entry points through the `#utils/gherkin`, `#utils/logger` and `#utils/serialiser` aliases. How core wires them in is in [Core](../core/README.md). Why each takes its shape is in its design doc: [gherkin](./gherkin/design.md), [logger](./logger/design.md) and [serialiser](./serialiser/design.md).

```
utils/
├── .mocharc.json  stryker.config.json    the suite's own wiring, one run across every sub-module
└── <sub-module>/
    ├── design.md              why the sub-module takes its shape
    ├── requirements/          its feature files
    ├── src/                   its implementation; index.ts is the entry point
    └── tests/acceptance/      specs/ mirroring the feature files; fixtures/ and support/ as the sub-module needs
```

One suite covers every sub-module, on Mocha and in process, with no spawned runner: `npm run utils:tests:acceptance` and `npm run utils:tests:mutation` (see the [Testing guide](../tests/README.md)).

## Gherkin parser

`utils/gherkin/src` is Exempla's boundary with Cucumber's AST. `getFeatureDefinition(filePath, tagExpression?)` is its one entry point: a path in, a `FeatureDefinition` out. It wraps `@cucumber/gherkin` and `@cucumber/tag-expressions`.

The parser builds that tree from its own types: `RuleDefinition`, `ScenarioDefinition`, `BackgroundDefinition`, `ExamplesSection`, `ExampleRow`, `Step` and `DocString`. Each is a projection carrying only what consumers read, so no `@cucumber/messages` type crosses the interface: no locations, ids or message shapes. The source states the exact shapes.

Two behaviours a change must preserve:

- **Selection marks, never filters.** A scenario carries `execute`, recording whether the tag expression selects it. It is computed from the union of the scenario's own tags, its rule's and its feature's. The definition always carries *every* scenario, so structural validation runs on the full set whatever the run selects. Do not drop unselected scenarios.
- **Errors carry no path.** Every thrown message names the offending element or problem, never a file path. Core holds the path it passed, and appends it as `<problem> [<path>]`. Adding a path here would duplicate the caller's, or force two formats.

**Convention: parser tests drive static `.feature` fixtures**, in `utils/gherkin/tests/acceptance/fixtures/`, one document per case.

**Gotcha: a whitespace-only cell cannot survive the parser's cell-trimming.** So a fixture needing one (`blank-row-whitespace.feature`) writes it as an escaped `\n`, the only form that reaches extraction.

## Logger

`utils/logger/src` writes the execution record, and mirrors log events to the console.

- Every level-method call is written to the attached destination as a `log` event, and printed when its level meets the console level.
- `append` writes any `{ kind }` event the same way.
- Each event is one line, stamped with the envelope.

The logger knows levels, logging scopes, and the envelope it stamps. It knows nothing about tests or core, or what any appended payload means. The schemas of core's event kinds live with core, in `core/src/events.ts`.

A **logging scope** is the coordinates and ids stamped on every event written inside it: the four coordinates, an `executionId` and a `spanId`. `runInScope` opens one around a window of code. Which scopes core opens is in [Core](../core/README.md#the-emitters).

Each logger has two halves, created together by `createLogger`, which returns `{ logger, control }`:

- the **public surface**, a `Logger`: the level methods and the console level
- the **control surface**, its `LoggerControl`: destination attachment, logging scopes, and `append`

The user-facing surface is the [logger reference](../docs/reference/logger.md). The consumer-facing interface is documented in JSDoc at the source.

- **`logger` is the shared singleton**, exported from the package entry point. It is the only path a consumer has onto the record.
- **Its control surface, `loggerControl`, ships only through the logger's own entry point.** Core attaches the destination, opens logging scopes, and appends the kinds other than `log` with it. Neither the package root nor a runner's entry point exports it, and the package's `exports` map refuses deep imports, so no specifier the package exports reaches it.
- **`createLogger` is internal too.** It creates the singleton, and isolated instances for this sub-module's own tests, never instances for consumers.
- **The logging scope is carried on the asynchronous execution context.** Everything called inside `runInScope` inherits it with no signature changes, however deep, and the innermost scope wins. Outside any scope, an event is stamped with the run's scope: every coordinate, the `executionId` and the `spanId` are `null`. The scope is always entered with `run()`, never `enterWith()`, which would leak it beyond the execution it was opened for.
- **A level method never throws for want of a destination.** It mirrors to the console and records nothing, the consumer's ordinary state without an execution record. Only `append` treats a missing destination as an error, because its callers are core's, and a missed attachment there is a wiring defect.
- **One event is one `writeSync` call** on a descriptor opened for append. Never use `appendFileSync`, whose retry loop can tear a line when writers run concurrently. The envelope is spread on last, so a payload field can never displace it.

**Convention: tests construct isolated pairs with `createLogger({ console: fakeConsole })`.** So the mirror is asserted against a fake, without stubbing the global `console`. Control operations are driven through the instance's own `control`.

**Convention: tests never touch the module-level singleton.** Doing so contaminates shared state across the suite, and the singleton's correctness follows from the factory's.

**Convention: tests attach a per-test destination in a fresh temporary directory.** They read written events back through the helpers in [`utils/logger/tests/acceptance/support/event-log.ts`](./logger/tests/acceptance/support/event-log.ts).

## Serialiser

`utils/serialiser/src` copies every value bound for the execution record, at the moment it is observed: a log call's detail, a thrown value, and the configuration's metadata. It has one function per kind of caller:

| Function | Returns | Caller |
|---|---|---|
| `serialise(value)` | A JSON-safe copy, or a throw naming the key and the kind at fault (`"<key>" is <kind>`), or JSON's own reason for a cycle | `core/src/config.ts`, for metadata. Core adds the option name and the configuration file |
| `serialiseOrFormat(value)` | A JSON-safe copy, or `util.format(value)` when JSON cannot write it. It never throws | The logger, for detail |
| `serialiseThrown(value)` | `ThrownDetail`, which the package root exports with the record's event types | Core, for a thrown value |

- **A change here changes the record wherever a value lands**: logged detail, thrown detail and the `run` event's metadata alike. Run core's acceptance suite as well as this one. The commit hook does so when a serialiser source is staged.
- **An `Error` takes the error shape in both forms**: its name, message and stack, its cause, an `AggregateError`'s errors, and its own enumerable properties. The shape is built one property at a time. So a property that cannot serialise degrades to its formatted string alone, and the strict form never throws on it.
- **`serialiseThrown` names a non-Error value by its `typeof`.** So `name` is `'object'` for an error-like literal, and `'string'` for a thrown string.
