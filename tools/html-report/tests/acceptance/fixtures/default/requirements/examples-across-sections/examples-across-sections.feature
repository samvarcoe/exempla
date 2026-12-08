# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Examples Across Sections

  Scenario: Parameterised claim
    Given <an example>

    Examples: First section
      | an example                  |
      | passes in the first section |
      | fails in the first section  |

    Examples: Second section
      | an example                   |
      | passes in the second section |
      | skips in the second section  |
