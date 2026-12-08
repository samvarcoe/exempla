# Fixture: test input for requirements/acceptance-report/every-scenario-accounted-for.feature
Feature: Acceptance Report Throws As It Loads
  @throws-as-it-loads
  Scenario: A scenario whose test file throws as it loads
    A description for the report to carry as the snapshot does

    Given a precondition of a test file that throws as it loads
    Then an outcome of a test file that throws as it loads
