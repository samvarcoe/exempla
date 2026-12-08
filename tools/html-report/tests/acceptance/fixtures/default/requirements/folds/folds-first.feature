# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature and diagnostics-beside-the-claim.feature
Feature: HTML Report Folds First

  Scenario: Failing claim outside any rule
    Given a customer with a saved card
    When the customer pays for the order
    Then the order is paid

  Scenario: Claim with no test

  Rule: A rule

    Scenario: Passing claim in a rule
      Given a customer with a saved card

    Scenario: Parameterised claim in a rule
      Given an order in <a currency>

      Examples:
        | a currency |
        | euro       |
        | sterling   |
