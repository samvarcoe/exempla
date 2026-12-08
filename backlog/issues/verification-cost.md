# Weigh the verification apparatus against what it protects

*Found 2026-10-21 in a project review.*

## Problem

The apparatus that verifies Exempla is now several times the size of Exempla, and it sets the pace of every change.

| Part | Lines |
|---|---|
| Shipped source: core, utils and the drivers | about 2,600 |
| Test infrastructure: harness, reporter, runner variants, mutation gate | about 1,900, or 3,760 with their own tests |
| Other test code, outside fixtures | about 11,300 |
| Fixtures | about 13,700 |
| Feature files | 6,360 |

Its cost shows in:

- 25 acceptance jobs per pull request;
- core's mutation run at about 30 minutes;
- dependence on private internals of Mocha (the runner-variant interface) and Stryker (the mutation bridge).

Each part is justified on its own, and the confidence it buys is real. The question is the whole: whether every part still earns its upkeep as the project grows.

## Questions

- Whether a mutation threshold just under 100%, with a reviewed list of surviving mutants and the full matrix only at release, buys nearly the same confidence for less upkeep. The threshold already shapes shipped code ([minor implementation defects](./minor-implementation-defects.md)).
- Whether the mutation gates belong in pre-push, or in CI or on a schedule. The acceptance suites are settled: pre-commit runs the variant matrix's head, and CI the whole matrix.
- What [one run per spec](./one-run-per-spec.md) saves once it lands, before anything else is cut.

## Done when

Each question is answered, and the answers are recorded in the [testing guide](../../tests/README.md) or as issues of their own.
