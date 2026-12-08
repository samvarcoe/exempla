# Test scaffolding: generate a feature's mirrored test file

*Explored 2026-07-17. Revised 2026-10-23: the [mirrored specification layout](../../docs/reference/configuration.md#the-mirror) settles where a test file lands, so scaffolding can follow it.*

## Problem

Writing a test file's structure from a feature file is mechanical and typo-prone: binding validation aborts on any transcription error in a scenario or example name. The structure is fully determined by the feature file, so nobody should type it.

Until the mirror, nothing said where a scaffolded file should land, or what the user should pass to get it. The mirror answers both: the feature file's path below the requirements root is the only input, and its mirror is the only output.

It is also Exempla's shortest demonstration. Write a feature, scaffold it, run it red, and fill it in.

## Settled positions

- **One feature at a time.** `npx exempla scaffold <path>`, where `path` is the feature file's path below the requirements root, as `feature()` takes it. A tester picks up a feature and implements it, so scaffolding every feature at once is not a natural way to work.
- **The output path is the mirror.** No output argument, and no invented names.
- **Create-only.** Refused when the mirrored test file exists. Nothing is ever overwritten.
- **A CLI.** The package gains a `bin`, its first. It is a new public contract, and the preview's testers judge it like any other.
- **Executable bodies, red to start.** Every scenario is a call with a test function. Its body is a commented-out `given.met()` with an empty line above and below, where the setup and the behaviour go. Every test requires the marker, so each generated test fails with `given.met() was not called during test` until the author fills it in. Red is the honest start: no claim is answered yet, and the failure points at the line to write.

  ```typescript
  scenario('Card declined by the issuer', async ({ given }) => {

      // given.met();

  });
  ```

- **The tester's loop.** Fill in the scenarios being worked on, comment out the calls still in progress, and delete those that will not be implemented today. A commented-out or deleted call leaves a `(no test)` placeholder that reads `unimplemented`. The run converges on the truth with no further tooling.
- **Arrow functions on every runner.** `async ({ given }) => {}` is valid on all four runners, so the scaffold never detects the runner. A Playwright author adds `page`. A Mocha author switches to `function` when the body needs `this`.
- **No steps as comments.** Comments restating the Gherkin drift from the feature file, with nothing to keep them in step.
- **`scenario.each` from the Examples table.** One entry per row, its `name` matching the row's first-column cell exactly, so the binding is correct by construction.
- **Every scenario, in feature-file order.** Rules and scenarios as the feature file declares them, whatever the tag expression.
- **Exempla's own parsing.** The scaffold reads the feature file through the parser binding uses, so it lives in the package.

## Costs

- **A scaffold left in a commit reads `failed`,** which the report cannot tell from a broken claim. The loop's deletion step keeps the report honest, but it is manual. Watch whether the preview's testers commit half-done scaffolds. If they do, a failure message naming the test as scaffolded is a cheap fix.

## Open questions

- **The command's name**: `scaffold`, `new` or `init`. Whether the path takes the `.feature` extension follows the mirror's own question.
- **Fields from Examples columns beyond the first.** Generating typed fields from the other headers writes each value twice, in the table and in the array, with nothing checking one against the other ([checked example values](./checked-example-values.md)). Lean: `name` alone, until that issue is settled.
- **Where the CLI finds the configuration.** Lean: as the run does, by convention or through `EXEMPLA_CONFIG`.

## Out of scope

- **Update mode**: adding the scenarios a test file lacks to an existing file. It edits the user's code in place, and it cannot tell a renamed scenario from a deletion plus an addition. It is a second story. Until then, the `(no test)` placeholders point at what is missing.

## Done when

It is designed, specified and built as a feature:

- `exempla scaffold <path>` writes the mirrored test file, and refuses when it exists.
- Every scenario and example in the generated file binds, and every generated test runs red.
- The [root README](../../README.md) opens with a written demo, growing out of its Basic Usage: write a feature, scaffold it, run it red, fill in two scenarios, comment out one, run it, and read the report.
