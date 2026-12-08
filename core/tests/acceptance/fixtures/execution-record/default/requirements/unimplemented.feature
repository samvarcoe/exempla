# Fixture: test input for requirements/execution-record/binding.feature
Feature: Reporting Unimplemented
  Scenario: Implemented scenario

  @planned
  Scenario: Unimplemented scenario
    A scenario description line.

    Given a precondition holds
    When the user performs the action
    Then the outcome is observed
