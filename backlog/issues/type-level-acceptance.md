# Some type claims have no executable specification

## Symptom

Five claims about types are pinned by no scenario:

- [Supported runners](../../core/design/supported-runners.md) AC1 on each runner: the entry point's subpath in tsconfig `types` types the native arguments and native options. The [native arguments](../../core/requirements/test-api/native-tests.feature) type scenario names the entry point by including the file that loads it, never through the subpath in `types`.
- The types of native options, which `native-arguments.feature` leaves unclaimed.
- [Parameterised Scenarios](../../core/design/test-api.md#story-parameterised-scenarios) AC4: an example's parameters are fully typed. The native arguments fixtures read `example.name` at run time only.
- [Logger](../../utils/logger/design.md) Public Surface AC1 and AC2: the logger's type declares only the public operations, and the option type's name. `public-surface.feature` checks the runtime keys and leaves the type-level surface unclaimed.
- The [execution record](../../docs/reference/execution-record.md#shapes) and [acceptance report](../../docs/reference/acceptance-report.md#the-shape) types are exported from the package root. The packaging suite checks the root's runtime exports, and no type export.

They are held only incidentally: the example projects compile, and the packaging suite runs the installed example. A subpath whose declarations stopped reaching `types`, or an options type widened to `any`, would pass all of it.

## What it needs

The native arguments suite already checks a type claim: it builds each runner's fixture program through the TypeScript API and asserts no diagnostics, with `expect-type` refusing `any` ([core README](../../core/README.md#the-acceptance-suite)). What remains:

- Where the subpath claim is checked, given the subpath resolves only through the package's `exports`: against the packed artefact in the packaging suite, or a fixture project that installs it
- Whether native option types are claimed in `native-arguments.feature` beside the native argument types, and what the scenario observes: an option the framework takes compiling, or one it does not take refused

## Done when

Every claim above is pinned by a scenario, or a design decision records why it is not.
