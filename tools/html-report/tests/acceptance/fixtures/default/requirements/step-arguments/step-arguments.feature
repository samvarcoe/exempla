# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Step Arguments

  Scenario: Accounts sign in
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

  Scenario: User is greeted
    Then the user is told:
      """
      Welcome back
      """
