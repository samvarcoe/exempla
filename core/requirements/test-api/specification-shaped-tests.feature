Feature: Test API - Specification-Shaped Tests
    User Story: As a tester, I want each test file shaped like the feature file it implements, so that I move between a requirement, its test and its result without translating between them

    Notes:
      - The scenarios claim what the runner reports of each test. A scenario's record and status are specified under execution-record/ and acceptance-report/
      - Every scenario holds on every runner variant, each execution mode included (adapters/harness/requirements/harness.feature)
      - Specified elsewhere:
        - a path other than the mirrored path, and a test file with no feature file at its mirrored path (binding-validation/every-test-answers-to-a-requirement.feature)
        - a test registered at a level its feature file does not place it (binding-validation/every-test-answers-to-a-requirement.feature)
        - hooks inside a rule (test-api/runners-own-tests.feature)
        - the order tests run in (test-api/specification-order.feature)
        - a rule with no rule() call (test-api/scenarios-without-a-test.feature)
        - how a rule's tags reach its scenarios (utils/gherkin/requirements/gherkin.feature)

    Rule: Test files bind their feature file by their mirrored path

        Scenario: Test file bound to its feature file
            Given a test file binds its feature file by its mirrored path, with <a layout>
            When the test suite is executed
            Then the test results include the test

            Examples:
              | a layout                                                         |
              | the feature file directly below the requirements root            |
              | the feature file several directories below the requirements root |
              | requirements and tests sharing one root                          |

    Rule: Tests carry their feature's and scenario's names

        Scenario: Single scenario in a test file
            Given an acceptance test is implemented
            When the test suite is executed
            Then the test classname is set to the feature name
            And the test name is set to the scenario name

    Rule: Rules group scenarios into nested suites

        Scenario: Scenario within a rule
            Given a scenario is registered inside a rule
            When the test suite is executed
            Then the test parent suite is set to the rule name

        Scenario: Top-level and rule scenarios coexist
            Given a feature has top-level scenarios
            And scenarios within rules
            When the test suite is executed
            Then top-level tests have the feature as their parent suite
            And rule tests have the rule as their parent suite

        Scenario: Parameterised scenario inside a rule
            Given a parameterised scenario is registered inside a rule
            When the test suite is executed
            Then the scenario's suite is nested within the rule suite
            And a test is generated for each example
