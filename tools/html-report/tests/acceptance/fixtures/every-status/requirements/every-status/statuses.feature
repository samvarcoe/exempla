# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Statuses

  Scenario: Passing claim

  Scenario: Failing claim

  Scenario: Blocked claim

  Scenario: Skipped claim

  Scenario: Timing out claim

  Scenario: Failing then passing claim

  Scenario: Claim with no test

  Scenario: Parameterised claim
    Given <an example>

    Examples:
      | an example      |
      | passing example |
      | failing example |

  Rule: A rule

    Scenario: Passing claim in a rule

    Scenario: Blocked claim in a rule
