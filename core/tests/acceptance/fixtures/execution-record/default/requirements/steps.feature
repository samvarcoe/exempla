# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Steps
  Scenario: A scenario with steps
    Given a precondition holds
    When the user performs the action
    Then the primary outcome is observed
    And a secondary outcome is observed
    But an excluded outcome is not observed
