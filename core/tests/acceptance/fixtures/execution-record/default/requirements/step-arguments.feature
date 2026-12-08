# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Step Arguments

  Scenario: A scenario with a data table and a typed doc string
    Given these accounts exist:
      | email           | role   |
      | ada@example.com | admin  |
      | bob@example.com | viewer |
    When the user signs in
    Then the user is told:
      """text/plain
      Welcome back
        to your account
      """

  Scenario: A scenario with an untyped doc string
    Then the user is told:
      """
      Welcome back
      """
