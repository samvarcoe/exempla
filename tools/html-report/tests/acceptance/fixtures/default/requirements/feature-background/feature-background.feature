# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Feature Background

  Background: A signed-in customer
    Every scenario starts signed in.

    Given a customer is signed in
    And the customer's basket is empty

  Scenario: Customer views the basket

  Scenario: Customer adds an item
