# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Business Need: HTML Report Element Keywords
  Background:
    Given the feature's setup

  Example: An example

  Scenario Template: A scenario template
    Given the user has entered <a value>

    Scenarios:
      | a value      |
      | only example |

  Rule: A rule
    Background:
      Given the rule's setup

    Scenario Outline: A scenario outline
      Given the user has entered <a value>

      Examples:
        | a value       |
        | other example |
