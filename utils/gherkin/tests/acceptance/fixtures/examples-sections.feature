Feature: Examples Sections
  Scenario: Two sections
    Given a reset link that is <a refused link>

    Examples: Links past their time
      | a refused link | age      |
      | expired        | 25 hours |
      | stale          | 30 days  |

    Examples:
      | a refused link | uses |
      | used once      | 1    |
