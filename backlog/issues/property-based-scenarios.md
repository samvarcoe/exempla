# Property-based scenarios: sample a scenario's domain, reproducibly

*Explored 2026-07. An idea, after 1.0.*

## Problem

A Gherkin scenario is a universally quantified claim: "Given the user has entered an invalid email address" binds every invalid address, not the few an Examples table lists. A test that samples the domain at random checks the claim more faithfully, but it has a reproducibility gap. A failure found by one run's draw is blamed on that run's unrelated change, and nothing replays it.

Exempla knows each test's identity and writes the record, so it is the right owner of seed policy. Generation and shrinking belong to a library such as fast-check.

## Idea

- **Seeds.** One run seed, set in configuration or an `EXEMPLA_SEED` environment variable, random by default, and on the run event. Each execution's seed derives from it by hashing the run seed with the feature, scenario and example names, so no coordination is needed across workers, and adding a scenario shifts no other seed. The scenario context exposes the seed and a small seeded generator. A failure message names the seed, and re-running with it replays the draw.
- **`scenario.property`.** A third registration form, bound to a plain scenario. It runs a number of trials with derived seeds and reports one status, with the trial count, the seed and the counterexample on failure. A trial whose input cannot meet its Given is discarded rather than failed, and too high a discard rate fails loudly.
- **Counterexample promotion.** A failure message hands over the shrunk counterexample as an Examples row to paste into the feature file, so the specification accretes regressions in domain language, pinned independently of any draw.
- **Flake classification.** On a failure, re-run once with the same seed. Failing again is a counterexample; passing is nondeterminism in the system or the test, and the report can say which.

## Questions for the design phase

- Under mutation testing a sampled input makes a mutant live or die by the draw. Pin the run seed there and in CI, and let local runs roam?
- A fast-check helper inside the package, a companion package, or a choice-sequence shrinker of Exempla's own (after Hypothesis and MiniThesis), depending on how much the absence of shrinking hurts.
- What the record carries: the seed per execution is additive, but trial counts and counterexamples may need the format version bumped.

## Sequencing

Seeds first, since everything else builds on them; then `scenario.property` with simple generators; then the shrinking decision; then promotion, starting as a failure message.

## Done when

It is designed, specified and built as a feature, one slice at a time from seeds onward.
