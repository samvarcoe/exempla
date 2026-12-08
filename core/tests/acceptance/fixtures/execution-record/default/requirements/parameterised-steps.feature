# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Parameterised Steps

  Scenario: A parameterised scenario with steps
    Given the user has entered <an invalid value>
    And the form holds these fields:
      | field | value              |
      | name  | <an invalid value> |
    When the user submits the form
    Then the value is rejected
    And the user is told:
      """
      Enter a valid value in place of <an invalid value>
      """

    Examples:
      | an invalid value   |
      | an empty value     |
      | an oversized value |
