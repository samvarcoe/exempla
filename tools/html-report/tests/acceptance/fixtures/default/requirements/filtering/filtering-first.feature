# Fixture: test input for tools/html-report/requirements/filtering-by-status.feature
Feature: HTML Report Filtering First

  Scenario: Failing claim outside any rule
    Given a customer with a saved card
    When the customer pays for the order
    Then the order is paid

  Scenario: Passing claim outside any rule
    Given an order with one item
    Then the order has a total

  Scenario: Skipped claim outside any rule
    Given a customer in a region the shop does not serve
    Then the customer is told the shop cannot deliver

  Rule: First rule

    Scenario: Passing claim in the first rule
      Given a customer with a saved card
      Then the card can be charged

    Scenario: Parameterised claim in the first rule
      Given <an example>
      Then the claim holds

      Examples:
        | an example      |
        | passing example |
        | failing example |

  Rule: Second rule

    Scenario: Blocked claim in the second rule
      Given a customer with no saved card
      Then the customer is asked for one
