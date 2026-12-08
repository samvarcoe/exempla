# Fixture: test input for requirements/tag-filtering.feature
Feature: Examples Tags Exclude

  @excluded
  Scenario: A parameterised scenario with tags
    Examples:
      | example        |
      | first example  |
      | second example |
