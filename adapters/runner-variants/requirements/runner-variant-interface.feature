Feature: Runner-Variant Interface
    User Story: As a contributor, I want one run to execute every suite on each runner variant I name, as each variant runs it alone, so that the whole variant matrix runs and reports as one, for acceptance and mutation alike

    Notes:
      - The runner-variant interface is a Mocha interface. It registers every spec file beneath a suite of each variant the run selects
      - The variant matrix's order begins with its head, one variant per runner: mocha:serial, wdio:parallel, vitest:concurrent, playwright:fully-parallel. Each runner's other modes follow, runner by runner in the head's order, each runner's in the order MODES lists them (adapters/harness/src/runner-variant.ts)
      - A run is serial unless a scenario states otherwise
      - Which variant a test's runTests call launches on is specified in harness.feature

    Not claimed:
      - What a module imported by a spec file reads of the variant as it loads

    Out of scope:
      - How Mocha schedules and executes what the interface registers and queues

    Rule: The variant list selects which variants run

        Scenario: No variant list
            Given the environment holds no variant list
            When the suites run
            Then the run registers a suite for every variant in the variant matrix, in the variant matrix's order

        Scenario: Variant list naming a variant
            Given the environment holds a variant list naming a variant
            When the suites run
            Then the run registers a suite for that variant, and no other

        Scenario: Variant list naming a runner
            Given the environment holds a variant list naming a runner
            When the suites run
            Then the run registers a suite for every mode of that runner, and no other, in the variant matrix's order

        Scenario: Variant list out of the variant matrix's order
            Given the environment holds a variant list naming variants and runners out of the variant matrix's order
            When the suites run
            Then the run registers a suite for each variant named, and no other, in the variant matrix's order

        Scenario: Variant list naming a variant twice
            Given the environment holds a variant list naming a variant twice
            When the suites run
            Then the run registers one suite for that variant, and no other

        Scenario: Variant list naming a runner beside one of its own variants
            Given the environment holds a variant list naming a runner beside one of its own variants
            When the suites run
            Then the run registers one suite for every mode of that runner, and no other, in the variant matrix's order

    Rule: Each variant runs the whole suite in isolation

        Scenario: Several spec files run on several variants
            Given several spec files, each registering hooks and tests outside any suite as well as within its suites
            And each reading the variant at module scope and in a suite callback
            And each holding module state that its tests change
            When the spec files run, naming several variants
            Then each variant's suite is titled with its variant in square brackets, as "[mocha:serial]"
            And beneath each variant's suite, every file's suites, hooks and tests run under their own titles, those outside any suite included
            And nothing runs outside a variant's suite
            And every test is filed under the spec file it came from
            And every file reads the variant of the suite it loads beneath, at module scope and in its suites' callbacks
            And every hook and test runs with its variant in the environment
            And each file's module state is its own on every variant

    Rule: Spec files are queued once per variant in a parallel run

        Scenario: Several spec files in a parallel run
            Given several spec files
            When the spec files run in parallel, naming several variants
            Then each spec file is queued once for each variant named, and no other, in the variant matrix's order
            And each queued file registers beneath its variant's suite alone, as a run on that variant alone registers it

    Rule: Unknown variant list entries fail the run

        Scenario: Variant list with an entry naming nothing
            Given the environment holds <a variant list with an entry naming nothing>
            When the suites run
            Then the run fails, reporting: "VARIANTS names no runner or runner variant: "[entry]" (runners: [runners]; variants: [variants])"
            And no test runs

            Examples:
                | a variant list with an entry naming nothing                |
                | an empty variant list                                      |
                | a variant list with an entry matching no runner or variant |
