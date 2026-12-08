# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Rule Background
  Scenario: Top level scenario

  Rule: A business rule
    Background: Strict validation enabled
      A rule background description line

      Given strict validation is enabled
      And the audit log is empty

    Scenario: Scenario in rule
