Feature: Step Data Table
  Scenario: Accounts from a table
    Given the following accounts exist:
      | email             | role   |
      | ada@example.com   | admin  |
      | grace@example.com | viewer |
    Then each account can sign in
