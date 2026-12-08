# Attribute each scenario to the code the consumer wrote

*Raised 2026-10-15 while integrating Playwright, where every scenario reports Exempla's driver as its location.*

## Problem

A test framework's tools attribute each test to where its author wrote it: console output, running a test by line, an editor's run and debug buttons, a report's link to the source, a reporter's code view. Exempla registers every scenario through the driver, inside the feature's suite callback, rather than at the `scenario()` call, so the framework attributes every scenario to the driver.

What each framework reads, and what it shows today:

| Framework | Reads | Today |
|---|---|---|
| Playwright (1.63.0) | `location`, from the frame that calls `test()` directly (`stackFrames[1]` in `wrapFunctionWithLocation`) | Confirmed: every console line names `adapters/driver/src/playwright/driver.ts:136:13`, and `npx playwright test tests/user-registration.spec.ts:16` finds no tests. Likely: the VS Code test tree and run buttons, and the source links in the HTML report and UI mode |
| Vitest (5.0.2) | `location`, from the first stack frame in the test file, when `includeTaskLocation` is on, as the IDE extension sets it | Confirmed: no scenario, rule or example suite has a location, because the test file is not on the stack when the driver registers. Only the feature suite has one, at the `specification()` call. A line filter on a scenario finds no test and exits 1; a line filter on `specification()` runs the whole feature. `vitest list` parses files statically by default, so it lists no scenario, and fails a file holding only a specification with `No test suite found` |
| Mocha | No location. `test.body`, the source of the function it was handed, which reporters such as Mochawesome render | Every scenario's code is the driver's wrapper |
| WebdriverIO (Mocha) | As Mocha, but the testrunner hands Mocha a function of its own | Unconfirmed: what `body` holds, even for a native test, and whether it runs a test by line |

Selecting by file still works, and results, the execution record and the report are unaffected: no suite asserts on a location, which is why every suite is green.

The README promises every reporter and tool the runner's community has built. The editor integrations are a large part of that.

## The shape of a fix

**Core captures each binding's source.** At each `scenario()`, `scenario.each()`, `rule()` and `specification()` call, core takes the first stack frame outside Exempla, source-mapped: the position the consumer sees in their editor. The driver contract carries it on the test's registration and on `suite()`:

```ts
interface Source {
    location: { file: string; line: number; column: number };
}
```

**Each driver writes what its framework reads onto the native test it just created.** One shape across every driver: register as now, take the created test, write the field.

| Driver | Created test | Writes | Created suite | Writes |
|---|---|---|---|---|
| Playwright | `currentlyLoadingFileSuite()._entries.at(-1)` (internals, below) | `location` | `currentlyLoadingFileSuite()` inside the describe body | `location` |
| Vitest | `getCurrentSuite().tasks.at(-1)`, the public runner API the driver already reads | `location` (line and column) | the collecting suite inside the describe body | `location` |
| Mocha | the test `it()` returns (public) | `body`: the consumer's function source, so `Source` gains `text` for this driver | n/a | none |

Mocha's `body` is written on the created test rather than through a `toString` on the driver's wrapper, since under WebdriverIO the wrapper never reaches Mocha.

**Playwright offers no public way to state a test's location.** `test.step()` takes a `location` option, but `test()` does not. Its options:

- **Through internals.** `playwright/lib/globals.js` is outside the package's `exports` map, so the driver resolves it by file path. It relies on `currentlyLoadingFileSuite()` returning the suite collecting, the new test being the last of its `_entries`, and `location` being a plain field test identity does not depend on. Every dependency is checked at its use, so an upgrade that moves one fails at load, naming it.
- **Signposting only.** A run-time annotation, or a step spanning the test function, carries the location into the HTML report and UI mode. The console, running by line and the editor tree stay wrong.
- **Upstream.** A feature request for a `location` in `test()`'s details, citing `test.step()`'s option. Raised whichever of the above lands, and adopted if accepted.

### Rejected

| Alternative | Why not |
|---|---|
| Calling `test()` from a generated function placed at the call site (`vm.compileFunction` with line and column offsets) | No internals, but it relies on each framework's frame-reading rule and fails quietly when one changes. It needs the raw, unmapped position, so each framework maps it as its own |
| `test.extend` | Every extended `test` reads its location as the base does; fixtures run too late |
| Registering at the `scenario()` call | Loses validating every binding before registering and the feature file's order. Playwright still reads the driver's frame |
| The consumer calling `test()` themselves | Native locations everywhere, but the consumer writes framework code the README promises they need not |
| Generating spec files | Locations point at generated code; the tests stop being the consumer's plain functions |
| Remapping in a reporter | Fixes output, not running by line or the editor |

## Behaviour to pin

At two levels:

- **Driver conformance:** a test or suite registered with a source is reported at it. The contract claim, and what kills the driver's mutants.
- **Core acceptance:** what the consumer observes, as a framework-facing feature with fixtures per runner and a `doesNotApplyTo` table.

| Claim | Playwright | Vitest | Mocha, WebdriverIO |
|---|---|---|---|
| Output names each scenario at its binding: the list line and the failure header | ✓ | ✓ with locations on | n/a |
| Running by a `scenario()` line selects that scenario alone | ✓ | ✓ | n/a, unless WebdriverIO runs by line |
| Running by a `rule()` line selects the rule's scenarios | ✓, Playwright matches suite locations | to confirm | n/a |
| A reporter reading a test's location gets the binding: the JSON reporter, which the editor extensions consume | ✓ | ✓ | n/a |
| A reporter reading a test's code gets the consumer's function | n/a | n/a | ✓ |

## Questions for the design phase

- **Playwright's approach.** A spike in `spike/` measures what is broken today: the editor trees, the HTML report and UI mode on Playwright, Vitest's current locations, WebdriverIO's `body` and line filter, and whether an error thrown in the consumer's own test code already carries their location.
- **What a scenario's location is:** the `scenario()` call, or its test function. The same for an example of `scenario.each()`, which has no call of its own.
- **Each describe block's location:** the `specification()` call for the feature, the `rule()` call for a rule, and the parameterised scenario's suite.
- **Unbound scenarios** have no binding: the `specification()` call, or no location.
- **The harness and the evidence.** Pinning the claims may need the harness to pass a line filter and the evidence to carry a location.
- **The runner tooling's assumptions ledger** records each framework dependency, so an upgrade that breaks one is caught.

## Related

- **Errors Exempla throws**, such as `given.met() was not called during test`, point into core. Attributing them to the scenario's binding, as Playwright's `box` steps do, is a separate story.
- **The test source in the acceptance report** builds on the same capture. Its scope is decided separately.

## Claims to restore

Once every runner attributes a scenario to the consumer's code, restore the claims the preview narrowed: the README's intro, *Getting started* and Test execution row, the design philosophy's *Why a plugin*, the test execution design's *Plugin, not runner* row, each guide's opening, and the *Test locations* line of the README's *Known limitations*. Drop the location paragraphs in the Playwright and Vitest guides' *Running* sections and the Mocha guide's code view sentence.

## Done when

It is designed, specified and built as a feature: every scenario is attributed to its binding wherever its framework offers a way, pinned by the driver's conformance suite and core's acceptance suite on every runner.
