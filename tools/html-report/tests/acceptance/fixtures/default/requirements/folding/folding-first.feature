# Fixture: test input for tools/html-report/requirements/folding.feature
Feature: HTML Report Folding First

  Scenario: Failing claim outside any rule
    Given a customer with a saved card
    When the customer pays for the order
    Then the order is paid

  Rule: First rule

    Scenario: Passing claim in the first rule
      Given a customer with a saved card
      Then the card can be charged

  Rule: Second rule

    Scenario: Passing claim in the second rule
      Given a customer with no saved card
      Then the customer is asked for one
