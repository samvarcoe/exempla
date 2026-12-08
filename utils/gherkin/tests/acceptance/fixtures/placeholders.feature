Feature: Placeholders
  Scenario: Parameterised with placeholders
    Given an account with <a role>
      | email   | role     |
      | <email> | <a role> |
    Then the user is told:
      """
      Welcome, <a role>
      """

    Examples:
      | a role | email           |
      | admin  | ada@example.com |
