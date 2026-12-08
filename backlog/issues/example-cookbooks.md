# Grow each example project into a cookbook for its runner

*Raised 2026-10-12, while sketching native arguments. The examples' structure is recorded in the [example design](../../examples/design.md).*

## Direction

Each runner's example project grows into a cookbook: recipes for that runner's own surface used through Exempla (its fixtures, its per-test context, its registration options, its hooks with spans), written as a consumer would write them and organised to teach.

- **Conformance on the shipped artefact.** The packaging suite runs the examples from the packed release on every release, so each recipe is checked as shipped.
- **Minimal specs elsewhere.** Core's and the adapters' suites keep to the fewest fixtures that prove Exempla's claims; breadth of framework surface lives in the cookbooks.
- **Not a specification.** A recipe shows usage. Anything Exempla promises still has a scenario in a feature file; a framework's own facilities are that framework's promise.

## Questions for the design phase

- **Asserting a growing cookbook**: the packaging suite pins every status and span of each run configuration by hand today. What it asserts once the recipes multiply.
- **Release cost**: every recipe runs across the full support-matrix grid.
- **Shared files**: the feature files, the configuration and the mail catcher are verbatim across all four projects today, and each pair shares its system under test. Recipes are runner-specific, so a cookbook's requirements may diverge per runner.
- **Teaching frame**: how recipes are organised and found, and how the README and the guides draw on them.

## Done when

It is designed, specified and built as a feature: each runner's project carries recipes for its runner's surface, each checked on the packed release.
