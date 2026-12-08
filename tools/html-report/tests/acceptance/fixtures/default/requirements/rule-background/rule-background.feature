# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Rule Background

  Rule: Saved cards are offered first

    Background: A saved card
      The customer has paid before.

      Given the customer has a saved card
      And the card has not expired

    Scenario: Customer pays with a saved card

    Scenario: Customer adds a card
