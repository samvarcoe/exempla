# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Steps

  Scenario: Customer pays with a saved card
    Given a customer with a saved card
    And an order awaiting payment
    When the customer pays for the order
    But the card issuer is slow to respond
    Then the order is paid
    And the customer is sent a receipt

  Scenario: Basket keeps its items
    Given a customer has items in the basket
    When the customer signs out
    And the customer signs back in
    Then the basket holds the same items
    But the items' prices are refreshed
