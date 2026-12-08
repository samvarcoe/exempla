# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Out Of Order
  Scenario: First scenario
  Scenario: Unimplemented scenario
  Scenario: Second scenario
  Scenario: A parameterised scenario
    Examples: First section
      | example        |
      | first example  |
      | second example |
    Examples: Second section
      | example        |
      | third example  |
      | fourth example |
  Rule: First rule
    Scenario: First rule scenario
    Scenario: Second rule scenario
  Rule: Second rule
    Scenario: Only scenario of the second rule
