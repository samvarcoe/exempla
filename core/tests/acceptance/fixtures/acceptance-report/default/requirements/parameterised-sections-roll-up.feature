# Fixture: test input for requirements/acceptance-report/one-answer-for-the-specification.feature
Feature: Acceptance Report Parameterised Sections Roll-Up

  Scenario: A parameterised scenario
    Examples: Passing section
      | example                 |
      | first passing example   |
      | second passing example  |

    Examples: Mixed section
      | example                 |
      | third passing example   |
      | failing example         |
