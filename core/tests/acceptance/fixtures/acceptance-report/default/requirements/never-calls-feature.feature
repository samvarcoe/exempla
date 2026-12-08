# Fixture: test input for requirements/acceptance-report/every-scenario-accounted-for.feature
Feature: Acceptance Report Never Calls Feature
  @never-calls-feature
  Scenario: A scenario whose test file never calls feature()
    A description for the report to carry as the snapshot does

    Given a precondition of a test file that never calls feature()
    Then an outcome of a test file that never calls feature()
