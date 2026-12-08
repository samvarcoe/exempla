# Fixture: test input for requirements/tag-filtering.feature
Feature: Tag Filtering Rule Excluded
  Rule: Included rule

    Scenario: Scenario in the included rule

  @excluded
  Rule: Excluded rule

    Scenario: Scenario in the excluded rule
