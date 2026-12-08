# Fixture: test input for tools/html-report/requirements/filtering-by-status.feature
Feature: HTML Report Filtering Second

  Scenario: Claim with no test
    Given an order with no items
    Then the order cannot be paid for

  Scenario: Passing filler claim 1
    Given a claim the page lists
    Then the page is long enough to scroll

  Scenario: Passing filler claim 2
    Given a claim the page lists
    Then the page is long enough to scroll

  Scenario: Passing filler claim 3
    Given a claim the page lists
    Then the page is long enough to scroll

  Scenario: Passing filler claim 4
    Given a claim the page lists
    Then the page is long enough to scroll

  Scenario: Passing filler claim 5
    Given a claim the page lists
    Then the page is long enough to scroll

  Scenario: Passing filler claim 6
    Given a claim the page lists
    Then the page is long enough to scroll
