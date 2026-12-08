# The HTML report ships without a mutation gate

*Raised 2026-12-08, when the gate was deferred past the 0.9 preview.*

## Problem

The package ships `exempla/html-report`, and every other module it ships breaks its build below a 100% mutation score ([mutation testing](../../tests/README.md#mutation-testing)). `tools` has no Stryker configuration, so nothing shows whether the HTML report's suite would notice a fault in the renderer.

## Settled positions

- **The Node side only.** Stryker activates mutants in its own process, and the page's JS runs in the browser. The functional specs alone cover the page JS, which stays a few class toggles to keep that gap small.
- **In process, as utils' run is.** The suite renders each page in process.

## Why it waits

The acceptance suite passes on every runner variant and every engine, and the preview's testers exercise the page directly. The gate measures the suite, not the page, so no tester depends on it.

## Questions for the build

- Which variants and engines a mutation run drives. Every scenario launches a real run, so a mutant reruns those launches.
- How to kill the survivors expected in the guards that leave out an empty list, such as tags, logs and span folds. No scenario checks for absence today.

## Done when

- `tools/stryker.config.json` mutates `tools/*/src/**/*.ts` at the 100% threshold.
- The pre-push hook and the mutation workflow run it.
- The [testing guide](../../tests/README.md#mutation-testing) lists it.
