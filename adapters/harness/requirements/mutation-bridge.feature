Feature: Mutation Bridge
    User Story: As a contributor, I want the mutation gate to mutation test core and each runner's reporter through the same run every suite makes, so that every runner the harness gains is mutation tested without a bridge of its own, and a mutation run launches the way every other run does

    Notes:
      - The bridge carries a mutation run across the process boundary. Into the run, it carries the active mutant and its hit limit, or the test in progress. Out of the run, it carries the coverage and hits the run's processes recorded
      - Every scenario holds on every runner variant (harness.feature)

    Out of scope:
      - How a runaway mutant is detected
      - Stryker's own run over the bridge: its namespace switching the bridge on, and the status it assigns from what comes back

    Rule: Every process in a mutant run shares its mutant and hit count

        Scenario: Mutant run across several test files
            Given an active mutant with a hit limit
            And the instrumenter context already holds hits
            And several test files whose tests count hits
            When the caller launches a run
            Then every file observes the active mutant as it loads
            And every file observes the hit limit as it loads
            And the instrumenter context holds the hits it already held plus the sum across the files

    Rule: Dry-run coverage is gathered from every process

        Scenario: Dry run across several test files
            Given a test is in progress
            And the instrumenter context already holds coverage for that test
            And several test files recording coverage of the same mutants as they load and in their tests
            When the caller launches a run
            Then every file observes the test in progress as it loads
            And the instrumenter context holds each mutant's count under the test in progress as what it already held plus the sum of what every process recorded
            And none of the run's coverage is held as static
            And the coverage the instrumenter context already held is kept

        Scenario: Dry run the runner did not conclude
            Given a test is in progress
            And a test file that records coverage and then throws as it loads
            When the caller launches a run
            Then an error is thrown
            And the instrumenter context holds the file's coverage under the test in progress

    Rule: Nothing of the bridge is visible outside a bridged run

        Scenario: Run outside a mutation run
            When the caller launches a run
            Then the run's tests observe no active mutant, no hit limit and no test in progress

        Scenario: Caller's process after a bridged run
            Given a test is in progress
            When the caller launches a run
            Then the caller's environment holds nothing of the bridge
            And the run leaves no coverage file behind

    Rule: Mutation runs require the runner-variant interface

        Scenario: Mutation run registered for one variant
            Given the caller's process holds Stryker's namespace
            And the suites are registered through Mocha's BDD interface
            When the caller launches a run
            Then an error is thrown: "The runner-variant mocha interface must be used for mutation runs"
            And no test runs
