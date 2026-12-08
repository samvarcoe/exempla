Feature: Test API - Scenarios Without a Test
    User Story: As a tester, I want every scenario with no test in its test file shown in the run as a test that does not run, so that the run's own output shows what is not yet verified

    Notes:
      - Binding validation permits a scenario with no test and an Examples row with no example (binding-validation/requirements-lead-tests.feature)
      - A placeholder test is a test the framework registers and never runs
      - Specified elsewhere:
        - tag filtering of placeholder tests (tag-filtering.feature)
        - the binding event's unimplemented set (execution-record/bindings-on-the-record.feature)
        - the unimplemented status (acceptance-report/every-scenario-accounted-for.feature)

    Out of scope:
      - Feature files with no test file, or whose test file the run does not load
      - Failing the run on scenarios with no test
      - The runner's console counts

    Rule: Scenarios with no test appear as placeholder tests

        Scenario: Scenario with no matching test
            Given a feature contains a scenario with no matching test
            When the test suite is executed
            Then the test results include a placeholder test for the scenario
            And the placeholder test is titled: "[scenario name] (no test)"

        Scenario: Rule with no matching rule call
            Given a feature contains a rule with no matching rule call in the test file
            When the test suite is executed
            Then the test results include a suite named after the rule
            And the suite contains a placeholder test for each of the rule's scenarios

        Scenario: Unimplemented scenarios between implemented scenarios
            Given a feature interleaves unimplemented scenarios with implemented ones
            When the test suite is executed
            Then the placeholder tests hold their scenarios' positions in the feature file's order

    Rule: Rows with no example appear as individual placeholder tests

        Scenario: Parameterised scenario with no matching test
            Given a feature contains a parameterised scenario with no matching test
            When the test suite is executed
            Then the test results include a placeholder test for each Examples row
            And the placeholder tests nest in a suite named after the scenario
            And each placeholder test is titled: "[row name] (no test)"
            And the placeholder tests follow the Examples table's row order

        Scenario: Partially implemented parameterised scenario
            Given a parameterised scenario's examples cover only some of its Examples rows
            When the test suite is executed
            Then the test results include a placeholder test for each uncovered row
            And the placeholder tests appear in the scenario's suite alongside the examples' tests
            And the suite's tests follow the Examples table's row order
