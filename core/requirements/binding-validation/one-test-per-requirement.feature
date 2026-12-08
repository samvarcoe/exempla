Feature: Binding Validation - One Test per Requirement
    User Story: As a stakeholder, I want each requirement implemented by at most one test, so that each claim has one answer, never two that can disagree

    Notes:
      - A feature file is answered by one test file. Any other test file naming it binds a path other than its own mirrored path, and is refused (binding-validation/every-test-answers-to-a-requirement.feature)

    Rule: Test files bind one feature file

        Scenario: Second feature() call
            Given a test file binds the feature file at its mirrored path
            And the test file calls feature() again with <a path>
            When the test suite is executed
            Then an error is thrown: "feature() should be called once per test file: a test file binds one feature file [[test file path]]"
            And no tests are executed

            Examples:
              | a path                      |
              | its mirrored path           |
              | another feature file's path |

    Rule: A scenario is implemented by at most one call

        Scenario: Duplicate scenario names in test file
            Given <duplicate implementations> with the same name are registered
            When the test suite is executed
            Then an error is thrown: "Tests with duplicate names: [duplicate scenario names] [[test file path]]"

            Examples:
              | duplicate implementations            |
              | two plain scenarios                  |
              | two parameterised scenarios          |
              | a plain and a parameterised scenario |

    Rule: Rules are validated against the feature file

        Scenario: Duplicate rule registration
            Given multiple rules are registered with the same name
            When the test suite is executed
            Then an error is thrown: "Rules with duplicate names: [duplicate rule names] [[test file path]]"

    Rule: A parameterised scenario defines at least one uniquely named example

        Scenario: Duplicate example names
            Given a parameterised scenario is implemented with duplicate example names <how the names relate to the Examples table>
            When the test suite is executed
            Then an error is thrown: "Parameterised scenario \"[scenario name]\" has duplicate example names: [duplicate example names] [[test file path]]"

            Examples:
              | how the names relate to the Examples table |
              | matching its rows                          |
              | matching no row                            |
