Feature: Test API - Every Check Counts
    User Story: As a tester, I want every check I write with my framework to count for the claim, so that the report never contradicts the test I wrote

    Notes:
      - The scenarios claim the runner's verdict, the execution record, and the acceptance report produced from it
      - Every scenario holds on every runner variant, each execution mode included (adapters/harness/requirements/harness.feature)
      - Soft assertions and expected failures are the runner's own. On a runner that offers none of a kind, the scenarios about that kind do not apply, and are skipped there
      - Specified elsewhere:
        - a soft assertion failing before the precondition is resolved (precondition-validation/)
        - the driver's read of the failures the framework holds (adapters/driver/requirements/driver.feature)

    Out of scope:
      - An unawaited soft assertion
      - Assertion counts

    Rule: Failed soft assertions fail the test

        Scenario: Soft assertion failing after the precondition is met
            Given an acceptance test in which a soft assertion fails after the precondition is met
            And the test function then returns
            When the test suite is executed
            Then the test fails with the failure
            And no log event records the test as blocked
            And the test-function-ended event records that the test function threw, in the behaviour phase
            And the event carries the failure's name, message and stack trace
            And the execution entry's status is failed
            And the scenario entry's status is failed
            And the execution entry carries the failure's name, message and stack trace, and no reason

    Rule: Test errors carry every failed check

        Scenario: Several soft assertions failing
            Given an acceptance test in which several soft assertions fail after the precondition is met
            And the test function then returns
            When the test suite is executed
            Then the test fails
            And no log event records the test as blocked
            And the test-function-ended event's error is an AggregateError: "[count] failed checks"
            And the error carries each failure's name, message and stack trace, in the order the assertions failed
            And the execution entry's status is failed
            And the execution entry carries the same error

        Scenario: Soft assertion failing before a throw
            Given an acceptance test in which a soft assertion fails after the precondition is met
            And the test function then throws an Error
            When the test suite is executed
            Then the test-function-ended event's error is an AggregateError: "2 failed checks"
            And the error carries the failure's name, message and stack trace, then the thrown Error's
            And the execution entry's status is failed
            And the execution entry carries the same error

        Scenario: Soft assertion failing in a test function that never resolves its precondition
            Given an acceptance test in which a soft assertion fails
            And the test function then returns without resolving its precondition
            When the test suite is executed
            Then the test-function-ended event's error is an AggregateError: "2 failed checks"
            And the error carries the failure's name, message and stack trace, then an Error: "given.met() was not called during test"

    Rule: Tests the framework abandons stay inconclusive

        Scenario: Soft assertion failing before the framework cuts the test function short
            Given an acceptance test in which a soft assertion fails
            And the test function then exceeds its timeout
            When the test suite is executed
            Then the execution entry's status is inconclusive
            And the execution entry carries no error and no reason

    Rule: Only the test function's soft assertions count

        Scenario: Soft assertion failing in a before-each hook
            Given a before-each hook in which a soft assertion fails
            And a passing acceptance test is implemented
            When the test suite is executed
            Then the test-function-ended event records that the test function returned

        Scenario: Soft assertion failing on an execution the framework runs again
            Given an acceptance test in which a soft assertion fails on its first execution and passes when the framework executes it again
            When the test suite is executed
            Then the first execution's test-function-ended event records that the test function threw, carrying the failure
            And the second execution's test-function-ended event records that the test function returned

    Rule: Expected failures are read by their checks alone

        Scenario: Expected failure whose checks all pass
            Given an acceptance test registered as an expected failure
            And every check in its test function passes
            When the test suite is executed
            Then the execution entry's status is passed
            And the execution entry carries no error and no reason

        Scenario: Expected failure with a failing check
            Given an acceptance test registered as an expected failure
            And <a check fails> after the precondition is met
            When the test suite is executed
            Then the execution entry's status is failed
            And the execution entry carries the failure's name, message and stack trace

            Examples:
              | a check fails          |
              | a check throws         |
              | a soft assertion fails |
