Feature: Precondition Validation - Declared Unmet Preconditions
    User Story: As a tester, I want to declare that a precondition does not hold, so that conditional scenarios skip with an explicit reason instead of a misleading error

    Notes:
      - The scenarios claim the runner's verdict and Exempla's own diagnostic log events. The given events and the phase stamped on a throw are specified in execution-record/complete-record.feature, and the statuses derived from them in acceptance-report/one-answer-per-scenario.feature
      - Soft assertions are the runner's own. On a runner that offers none, the scenarios about them do not apply, and are skipped there
      - The framework's skip is any call through which the framework skips a test from inside its function, Playwright's fixme included. On a framework whose skip takes no reason, the scenario about a skip with one does not apply, and is skipped there

    Rule: Declaring a precondition unmet skips the test

        Scenario: Precondition declared unmet
            Given the precondition has not yet been met
            When the precondition is declared unmet
            Then the test is skipped
            And code after the declaration does not run
            And a warn log event records why the test is skipped: "Test skipped because the test precondition was declared unmet: [reason]"

        Scenario: Framework skip with a reason
            Given the precondition has not yet been met
            When the test skips itself through the framework with a reason
            Then the test is skipped
            And the runner states the reason
            And code after the skip does not run
            And a warn log event records why the test is skipped: "Test skipped because the test precondition was declared unmet: [reason]"

        Scenario: Framework skip without a reason
            Given the precondition has not yet been met
            When the test skips itself through the framework without a reason
            Then the test is skipped
            And code after the skip does not run
            And a warn log event records why the test is skipped: "Test skipped because the test precondition was declared unmet: native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests"

    Rule: Every scenario resolves its precondition exactly once

        Scenario: Declaring unmet after the marker
            Given the marker has already been called
            When the precondition is declared unmet
            Then the test fails
            And the failure message is: "given.unmet() may not be called after given.met()"

        Scenario: Framework skip after the marker
            Given the marker has already been called
            When the test skips itself through the framework
            Then the test fails
            And the failure message is: "A native skip may not be called after given.met()"

    Rule: Setup errors block the test

        Scenario: Soft assertion failing before the precondition is declared unmet
            Given the precondition has not yet been met
            When a soft assertion fails
            And the precondition is declared unmet
            Then the test fails with the failure
            And code after the declaration does not run
            And an error log event records why the test is blocked: "Test blocked before the test precondition was met: [failure]"
            And no log event records the test as skipped
            And the run fails

        Scenario: Soft assertion failing before a framework skip
            Given the precondition has not yet been met
            When a soft assertion fails
            And the test skips itself through the framework
            Then the test fails with the failure
            And code after the skip does not run
            And an error log event records why the test is blocked: "Test blocked before the test precondition was met: [failure]"
            And no log event records the test as skipped
            And the run fails

    Rule: Examples resolve their preconditions independently

        Scenario: Precondition declared unmet in some examples
            Given a parameterised scenario with a precondition is implemented
            And the precondition is declared unmet in some examples
            When the test suite is executed
            Then the examples with the declaration are skipped
            And the other examples are not skipped
