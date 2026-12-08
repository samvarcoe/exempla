# Fixture: test input for requirements/requirements-set.feature
Feature: Requirements Set Relative Path
  @relative-path
  Scenario: A scenario bound by a relative path
    A description for the report to carry as the snapshot does

    Given a precondition of a test file the run does not load
    Then an outcome of a test file the run does not load
