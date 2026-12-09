# Select declared files by suffix on every platform

*Raised 2026-12-09, when the first release dry run failed core's mutation job on Linux.*

## Symptom

Core's mutation run detects 702 of 703 mutants on Linux, below its 100% threshold, so the release workflow cannot pass. The undetected mutant removes the suffix filter from `filesDeclared` in `core/src/declarations.ts`. On macOS the same mutant is detected, so the pre-push hook passes.

## What is known

- A declaration always has the shape `<root>/**/*<suffix>`, with a literal root and suffix
- `filesDeclared` hands the whole declaration to `fs.globSync`, then keeps the files that end with the suffix. `isDeclared` does the same with `path.matchesGlob`
- The suffix check exists because the walk and the matcher fold case in a wildcard segment on macOS. On Linux both already match the suffix exactly, so the check removes nothing there, and no test can tell that it is gone
- The [testing guide](../../tests/README.md)'s convention for platform-sensitive code describes the trap: code that is live on one platform leaves its mutants undetected on every other

## Proposed fix

Make the suffix check select the files, on every platform:

- `filesDeclared` walks every file below the root and keeps those that end with the suffix
- `isDeclared` asks whether the file sits below the root and ends with the suffix, with no glob match

The check is then the only selection. Removing it returns every file below the root, which a fixture holding one other file detects on any platform. The change also drops the reliance on the glob's case behaviour, and the `./` rewriting that reconciles the walk with the matcher.

Behaviour is meant to stay as specified, so the existing scenarios are the specification, the two on paths differing only in case included.

## To find out

- Whether a plain walk and `fs.globSync` agree on dotfiles and on symlinked directories
- Whether the walk matches a file directly in the root, as `**/*` does
- What the wider walk costs, on the performance suite

## Done when

Core's mutation run detects every mutant on Linux and on macOS, and the release workflow's core mutation job passes.
