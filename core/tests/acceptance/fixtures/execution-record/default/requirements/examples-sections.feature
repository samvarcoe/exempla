# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Examples Sections

  Scenario: Reset link is refused
    Given a reset link that is <a refused link>
    When the user opens the link
    Then the user is told the link can no longer be used

    Examples: Links past their time
      | a refused link | age      |
      | expired        | 25 hours |
      | long expired   | 30 days  |

    Examples:
      | a refused link | uses |
      | used once      | 1    |
