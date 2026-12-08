# Fixture: test input for tools/html-report/requirements/folding.feature
Feature: HTML Report Folding Second

  Scenario: Passing claim outside any rule
    Given an order with one item
    Then the order has a total

  Rule: A rule

    Scenario: Passing claim in a rule
      Given an order with no items
      Then the order cannot be paid for
