Feature: Test API - Specification Order
    User Story: As a test author, I want the run and its report to follow the feature file's order, so that results read like the specification

    Notes:
      - The order of the report's entries is specified in acceptance-report/requirements-view.feature, and of the snapshot's in execution-record/requirements-snapshot.feature

    Not claimed:
      - The run order of plain scenarios relative to parameterised ones

    Out of scope:
      - The order across test files

    Rule: Tests run in the order of the feature file

        Scenario: Tests declared out of order
            Given tests are declared in a different order from their scenarios in the feature file
            When the test suite is executed
            Then the tests run in the feature file's order

    Rule: Rules run in the order of the feature file

        Scenario: Rules declared out of order
            Given rules are declared in a different order from the feature file
            And their tests are declared in a different order from the feature file
            When the test suite is executed
            Then the rules run in the feature file's order
            And the tests within each rule run in the feature file's order

    Rule: Example tests run in the feature file's order

        Scenario: Examples declared out of order
            Given a parameterised scenario's examples are declared in a different order from its Examples table
            When the test suite is executed
            Then the examples' tests run in the Examples table's row order

        Scenario: Parameterised scenarios between plain scenarios
            Given a feature has parameterised scenarios between plain scenarios
            When the test suite is executed
            Then the parameterised scenarios' tests run in the feature file's order, ignoring the plain scenarios between them
