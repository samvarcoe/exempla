Feature: Test API - Runner's Own Tests
    User Story: As a tester, I want each scenario to run as one of my runner's own tests, so that my runner, its reporters and its execution modes treat it as any other test of mine

    Notes:
      - The scenarios claim what the runner reports of each test. A scenario's record and status are specified under execution-record/ and acceptance-report/
      - Every scenario holds on every runner variant, each execution mode included (adapters/harness/requirements/harness.feature)
      - Specified elsewhere:
        - a test that declares its precondition unmet (precondition-validation/declared-unmet-preconditions.feature)
        - a test whose soft assertions fail (test-api/every-check-counts.feature)

    Rule: Each scenario reports its test's result

        Scenario: Passing test
            Given a passing acceptance test is implemented
            When the test suite is executed
            Then the test results show the test as passing

        Scenario: Failing test
            Given a failing acceptance test is implemented
            When the test suite is executed
            Then the test results show the test as failing

        Scenario: Skipped test
            Given an acceptance test that skips itself through the framework before the precondition is met
            When the test suite is executed
            Then the test results show the test as skipped

    Rule: The runner's results count every scenario's test

        Scenario: Multiple scenarios in a single file
            Given multiple acceptance tests are implemented
            When the test suite is executed
            Then the test results show the correct number of passing tests
            And the test results show the correct number of failing tests
            And the test results show the correct number of skipped tests

        Scenario: Acceptance tests across multiple files
            Given acceptance tests are implemented across multiple files
            When the test suite is executed
            Then the test results show the correct number of passing tests
            And the test results show the correct number of failing tests
            And the test results show the correct number of skipped tests

    Rule: Hooks run in their lifecycle phase

        Scenario: Test file with hooks
            Given an acceptance test with hooks is implemented
            When the test suite is executed
            Then each hook runs in the correct lifecycle phase

        Scenario: Hooks inside a rule
            Given a rule contains hooks
            When the test suite is executed
            Then each hook runs in the correct lifecycle phase
