Feature: Precondition Validation
    User Story: As a tester, I want a concise primitive for precondition validation, so that following best practice is easy, consistent and noise-free

    Notes:
      - The scenarios claim the runner's verdict and Exempla's own diagnostic log events. The given events and the phase stamped on a throw are specified in execution-record/complete-record.feature, and the statuses derived from them in acceptance-report/one-answer-per-scenario.feature
      - Soft assertions are the runner's own. On a runner that offers none, the scenarios about them do not apply, and are skipped there
      - Declaring a precondition unmet, through given.unmet() or the framework's skip, is specified in precondition-validation/declared-unmet-preconditions.feature

    Rule: Every scenario resolves its precondition exactly once

        Scenario: Missing marker call
            Given the marker has not yet been called
            When the test function terminates
            Then the test fails
            And the failure message is: "given.met() was not called during test"

        Scenario: Multiple marker calls
            Given the marker has already been called
            When the marker is called again
            Then the test fails
            And the failure message is: "given.met() may only be called once per test"

    Rule: Tests run when their preconditions are met

        Scenario: Successful precondition
            Given the precondition is met
            When the test suite is executed
            Then the test's behaviour phase runs
            And a debug log event records that the precondition was met

        Scenario: No preconditions
            Given a test has no preconditions
            When the test suite is executed
            Then the test's behaviour phase runs
            And a debug log event records that the precondition was met

        Scenario: Error after the precondition is met
            Given the precondition is met
            When an Error is thrown in the test
            Then the test fails with the thrown Error
            And no log event records the test as blocked

    Rule: Setup errors block the test

        Scenario: Precondition throws an Error
            Given the precondition has not yet been met
            When an Error is thrown in the test
            Then the test fails with the thrown Error
            And an error log event records why the test is blocked: "Test blocked before the test precondition was met: [error]"
            And the run fails

        Scenario: Precondition throws a non-Error value
            Given the precondition has not yet been met
            When a non-Error value is thrown
            Then the test fails with the thrown value
            And an error log event records why the test is blocked: "Test blocked before the test precondition was met: [value]"
            And the run fails

        Scenario: Soft assertion failing before the precondition is met
            Given the precondition has not yet been met
            When a soft assertion fails
            And the precondition is declared met
            Then the test fails with the failure
            And code after the marker does not run
            And an error log event records why the test is blocked: "Test blocked before the test precondition was met: [failure]"
            And the run fails

    Rule: Examples resolve their preconditions independently

        Scenario: Precondition met in every example
            Given a parameterised scenario with a precondition is implemented
            And the precondition is met in every example
            When the test suite is executed
            Then every example's behaviour phase runs

        Scenario: Precondition only met in some examples
            Given a parameterised scenario with a precondition is implemented
            And setup throws before the precondition is met in some examples
            When the test suite is executed
            Then each example whose setup threw fails with its thrown value
            And an error log event records why that example is blocked
            And every other example's behaviour phase runs
