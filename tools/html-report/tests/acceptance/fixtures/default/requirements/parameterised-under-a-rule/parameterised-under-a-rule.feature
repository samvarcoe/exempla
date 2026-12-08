# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Parameterised Under A Rule

  Rule: A rule

    Scenario: Plain claim

    Scenario: Parameterised claim
      Given <an example>

      Examples:
        | an example    |
        | first passes  |
        | second fails  |
        | third passes  |
