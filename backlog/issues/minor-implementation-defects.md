# Minor implementation defects

*Found 2026-10-21 in a project review. Small enough to bundle; split any item out when it is picked up.*

## Defects

| Defect | Where | Fix |
|---|---|---|
| **A feature file edited mid-run binds as edited, while the snapshot holds it as it was.** The snapshot reads the requirements set once, as the run opens. `specification()` reads its feature file again as each test file binds, in every process. The [configuration reference](../../docs/reference/configuration.md#requirements-set) asks for no edits during a run until this is fixed: the fix restores the claim that the set is read once. Found by reading the code. | `specification()` in `core/src/registration.ts`; `readRequirementsSet` in `core/src/requirements-set.ts` | Bind from the definitions the run read as it opened |
| **`asHeldFailure` assumes a `': '` separator and a stack.** With no stack, `stripVTControlCharacters(undefined)` throws and masks the real failure. With no separator, the name and message come out garbled. The Vitest driver's `heldFailure(name!, message, stack!)` makes the same assumption. Soft assertion errors carry both today. | `adapters/driver/src/playwright/driver.ts`, `vitest/driver.ts` | Guard both, with a conformance case for a held error without a stack |
| **The release workflow publishes before it pushes the tag.** If the push is rejected, the version is on the registry with no tag, and the next dispatch fails its publish. Any branch can dispatch the workflow. | `.github/workflows/release.yml` | Push the tag first, and restrict dispatch to `main` |

## Efficiency

| Cost | Where | Fix |
|---|---|---|
| `Reading.statusOf` builds the unbound `Set` on every call for a leaf with no executions | `core/src/report.ts` | Build it once per binding |

## Dependencies

| Item | Where | Fix |
|---|---|---|
| `@cucumber/gherkin`, `@cucumber/messages` and `@cucumber/tag-expressions` are pinned exactly in `dependencies`, which blocks de-duplication and security patches in a consumer's tree | `package.json` | Caret ranges; the lockfile and the packaging matrix hold the tested versions |
| The runner-variant interface patches `Mocha.prototype.loadFilesAsync` and Mocha's private `parallel-buffered-runner.js`, while `mocha`, `@types/mocha` and `sinon` are caret ranges in `devDependencies`. The coupling is documented in `adapters/README.md` | `package.json`; `adapters/runner-variants/src/runner-variants.ts` | Pin them exactly, as Stryker is |

## Structure

- **The mutation threshold shapes shipped code.** Comments justify code by which mutants would survive, and they ship in the package: `core/src/report.ts` (the coordinate matching), `utils/logger/src/index.ts` (the `silent` guard), `core/src/stream.ts` (`toPosix`). Allow a documented `// Stryker disable` for an equivalent mutant rather than bending the code around it ([verification cost](./verification-cost.md)).
- **`specification()` is one closure of about 250 lines with shared mutable state**: `openCallbacks`, `failed`, `registrationScope`, `registering`, the binding lists, and a flag per scope marking its callback returned. A registration object per scope, with an explicit open or closed state, would make that state visible.

## Stale contributor docs

- `adapters/driver/design.md` rejects mutating the driver in core's run because core "runs neither Playwright nor WebdriverIO". Core's mutation run now drives all four runners: restate the reason or the decision.
- `tests/README.md` calls the pre-commit hook "deliberately light". It runs every runner variant on any core or adapters source change.

## Trivial

- `rule()` throws on the first unmatched rule under a plural message; scenarios list every mismatch (`core/src/registration.ts`).
- `scenario('name')` with no test function, or `scenario.each` with no `test`, is accepted at registration and fails only when it runs. Plain JavaScript users get no load-time error.
- `runScenarioTest` relies on `driver.skip` throwing (`core/src/execution.ts`); the Playwright driver satisfies `never` only through an `as never` cast. An explicit `throw` after the call would make it safe.
- `validateOptions` lists the option names twice, in the guard and the message (`core/src/config.ts`).
- `core/src/requirements-set.ts` cites "(Node 24.14)" behaviour, below the 24.22.1 floor in `engines`. Verify on the floor and cite that.
- The README's "the claim goes unanswered" is a coined phrase. Say it plainly.

## Done when

Each item is fixed or split into an issue of its own. Items that change behaviour are designed and specified as features.
