# Run the packaging suite through the runner-variant interface

## Symptom

The acceptance suites run their whole matrix in one run, through the runner-variant interface ([Adapters](../../adapters/README.md#runner-variants)), and the performance suite reads the same `VARIANTS` list. The packaging suite does neither: it runs one variant per invocation, with a script per variant that sets `VARIANT_RUNNER` and `VARIANT_MODE`, and an umbrella script chaining them (`tests:packaging:*` in `package.json`).

That leaves the repository with two ways to run a matrix:

- a script per variant to keep in step with `MODES`, where the interface takes new variants from `MODES` with no change;
- failures reported per invocation, with no variant in the test title;
- the testing guide and the examples design explaining the second way ([testing guide](../../tests/README.md), [examples design](../../examples/design.md) *Each runner variant is its own invocation*, [runner variants](../../adapters/runner-variants/design.md) Out of Scope).

## What it needs

`example.spec.ts` is already a Mocha suite, so it could register through the interface as the acceptance suites do. It drives an installed copy of each runner's project, prepared once per runner by `artefact.spec.ts`, so a variant's suite needs that runner's installation to exist. Check that nothing in it reads the variant as it loads, which the interface forbids for imported modules.

## Done when

The packaging suite runs its matrix the way the acceptance suites do, or a design row records why it cannot.
