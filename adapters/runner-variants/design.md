# Runner Variants

## Motivation

Every suite must hold on every **runner variant**, a runner in an execution mode ([harness](../harness/design.md)). Without this sub-module each variant is a run of its own, one command per variant in the variant matrix. That costs the contributor in three ways:

- **The results are scattered.** A failure across the variant matrix is read across several runs' output, and a test's title says nothing about where it ran.
- **Mutation testing cannot use them.** No single variant reaches every mutant, so a mutant is tested on several, and Stryker tests only what one Mocha instance registers.
- **The variant matrix is many runs.** Each invocation pays Mocha's start-up and tear-down and leaves cores idle at its tail.

The sub-modules built per runner each give the suites one runner-agnostic contract: the reporter's vocabulary, the harness's `runTests`, the driver's seam. This one instead lets one run span several runners. A Mocha interface registers every suite beneath each variant, titled with it. So a contributor runs a suite on every variant from one command, and reads one set of results. Acceptance and mutation runs drive the variant matrix the same way. A parallel run queues each spec file on each variant as an item of its own, so the whole variant matrix shares one queue and one tail.

## Story: Every Variant in One Run

As a contributor, I want one run to execute every suite on each runner variant I name, as each variant runs it alone, so that the whole variant matrix runs and reports as one, for acceptance and mutation alike

### Acceptance Criteria

- AC1: A run registers a suite for each variant its variant list names, once however often it is named, and no other, in the variant matrix's order; with no variant list, for every variant in the variant matrix
- AC2: Each variant's suite is titled with it and holds what a run on that variant alone registers: the same suites, hooks and tests, filed under the same spec files, each file reading that variant as it loads and holding module state of its own, and every hook and test running with that variant in its environment
- AC3: A parallel run queues each spec file on each variant as an item of its own, in the variant matrix's order, so a file's variants can run side by side
- AC4: A variant list with an entry that names neither a variant nor a runner, an empty list included, fails the run before any test, listing the valid names

### Notes

- **Overlapping entries** name a variant more than once: listed twice, or through a runner listed beside one of its own variants (`mocha,mocha:serial`).

### Specifications

| Requirement | Test |
|---|---|
| [`runner-variant-interface.feature`](./requirements/runner-variant-interface.feature) | [`runner-variant-interface.spec.ts`](./tests/acceptance/specs/runner-variant-interface.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| A sub-module beside the harness | The harness keeps the runners, their modes and the selection of one variant; this sub-module owns the variant list, the variant matrix and the interface | `runTests` needs the vocabulary to refuse a variant before any run, and nothing in the harness needs the variant matrix. Their readers differ too: a `runTests` caller launches one run on one variant, while a Mocha configuration registers the whole variant matrix |
| The acceptance suites run through the interface | Core's and the adapters module's everyday acceptance runs register through the interface, as their mutation runs do | The interface carries the mutation run, so the mutation run cannot test it, and the everyday runs are its best guard. Rejected: a command per variant for everyday runs, which leaves the interface exercised only by the run it carries. Cost: the interface is specified but not mutation tested |
| A root suite per variant | Each variant gets a root suite titled `[runner:mode]`, which selects its variant in its own before-all hook | The variant leads every test's full title, so a failure says where it ran before what failed, in the names the commands use. Selecting in each suite's own hook means no variant depends on an earlier one restoring it, and Stryker reuses one Mocha instance across mutant runs. Cost: every test's full title differs from its scenario's |
| `mocha:serial` leads the variant matrix | The variant matrix begins `mocha:serial` | A load failure stops serial Mocha with its cause stated, and it spawns the fewest processes, so the commonest failures surface first and cheapest |
| One variant per runner heads the variant matrix | `wdio:parallel`, `vitest:concurrent` and `playwright:fully-parallel` follow `mocha:serial`, before each runner's other modes, runner by runner in that order | A run of the head alone checks every runner, each in a different concurrency strategy. A runner's driver runs in every mode, so its mutants are likely to die in that runner's first variant, and the [mutation gate](../mutation-gate/design.md) reaches every runner within four rounds. Rejected: runner by runner, which leaves a runner's mutants waiting through every earlier runner's modes. Rejected: each runner's serial variant first, a head that checks one concurrency strategy |
| Each variant loads every spec file afresh | Every spec file is imported as a module instance of each variant's own (AC2) | A file's top-level hooks and tests, its module-scope reads of the variant and its module state then all come from the file itself, as in a run on that variant alone. Rejected: registering each file once and copying its suites beneath every other variant, which cannot reach module scope. Cost: every spec file is evaluated once per variant |
| A parallel run queues a file on one variant | The interface queues one item per spec file and variant (AC3) | Mocha's parallel runner queues files, so a file is the smallest item it can queue. Rejected: the file alone as the item, which a worker runs on every variant back to back, so the slowest file's chain grows with the variant matrix until it is the run's critical path. Cost: a second point in Mocha's internals the interface reaches into ([adapters](../README.md#runner-variants)) |
| The variant list is the interface's only input | `VARIANTS` names the variants, run in the variant matrix's order whatever the list's order; `VARIANT_RUNNER` and `VARIANT_MODE` play no part (AC1) | A list names exactly what runs, so any selection, one variant included, runs through the same interface. Running it in the variant matrix's order keeps `mocha:serial` first wherever it is named. Rejected: running the list in its own order, which leaves the serial-first rule to every command that writes one |
| The list travels in the environment | `VARIANTS` is an environment variable | It reaches every process the interface runs in: the Mocha CLI, its parallel workers, and Stryker's runner, which builds its Mocha instance from its own options. Rejected: a Mocha command-line flag, which Stryker's runner never sees, so a mutation run could not be narrowed |
| An unset list runs the whole variant matrix | With no variant list, a run executes every variant of every runner | Every module is to hold on every variant, so the whole variant matrix is the run a contributor wants by default. Rejected: refusing an unset list, which makes every command restate the variant matrix. Rejected: a variant matrix declared per module, a second place to keep in step with the runners. |
| A bare runner names its every mode | An entry is a variant (`vitest:threads`) or a runner (`vitest`) | A module's variant list is most often whole runners: core's commands name `mocha,vitest` rather than seven entries. Rejected: variants only, which makes every runner-level command spell out its modes and restate them whenever the runner gains one |
| Overlapping entries register once | A variant named more than once registers once (AC1) | An overlap does no harm, and registering once keeps every test's title unique, which is how Stryker names a test. Rejected: refusing it, which fails a run whose selection is unambiguous |
| One Mocha configuration per suite | A suite's everyday runs and its mutation run drive the same configuration | The everyday runs then exercise exactly what the mutation run loads. Rejected: a configuration for mutation runs alone, which could differ only in options Stryker's runner drops or overrides, two files to keep in step for no difference Stryker sees |

## Out of Scope

- **The packaging suite.** It runs one variant per invocation.
- **The performance suite.** It reads the same variant list but measures its selection in interleaved rounds, which a variant-by-variant run cannot ([performance design](../../tests/performance/design.md)).
- **CI's jobs.** One job per variant, each running a one-variant list: the jobs run on separate machines, so splitting the variant matrix there costs set-up but saves wall-clock time.
- **Reordering tests across variants.** The [mutation gate](../mutation-gate/design.md)'s work.

## Source

[`src/runner-variants.ts`](./src/runner-variants.ts) is the interface. The variant vocabulary it reads is the [harness's](../harness/design.md#source).
