Feature: Acceptance Report - One Answer for the Specification
    User Story: As a tester, I want one answer for the specification as a whole, and for each part of it, so that CI and other downstream actions can act on a run without deriving it themselves

    Notes:
      - Severity, most severe first: failed, inconclusive, unstable, blocked, passed, skipped, unbound, unimplemented
      - Scenario and example statuses are specified in one-answer-per-scenario.feature and every-scenario-accounted-for.feature
      - A feature or rule with no scenario the tag expression admits has no entry (requirements-view.feature)
      - A run admitting no scenario fails when it opens (binding-validation/requirements-checked-before-any-test-runs.feature, tag-filtering.feature), so the report always holds a feature entry

    Out of scope:
      - Acting on a status
      - Configurable roll-up rules
      - A shipped gate

    Rule: Entries that group claims read the most severe status among them

        Scenario: Feature with scenarios of adjacent severity
            Given a feature holds a scenario that reads <a status> and one that reads <a less severe status>
            When the acceptance report is produced
            Then the feature entry's status is <a status>

            Examples:
              | a status     | a less severe status |
              | failed       | inconclusive         |
              | inconclusive | unstable             |
              | unstable     | blocked              |
              | blocked      | passed               |

        Scenario: Rule with scenarios of different statuses
            Given a rule holds scenarios that read different statuses
            When the acceptance report is produced
            Then the rule entry's status is the most severe of its scenarios' statuses

        Scenario: Feature with scenarios inside and outside a rule
            Given a feature's rule and a scenario outside the rule read different statuses
            When the acceptance report is produced
            Then the feature entry's status is the more severe of the two

        Scenario: Parameterised scenario with a failing and a passing example
            Given one example of a parameterised scenario fails and another passes
            When the acceptance report is produced
            Then the scenario entry's status is failed

        Scenario: Parameterised scenario with examples across Examples sections
            Given a parameterised scenario has a failing example in one Examples section
            And only passing examples in another
            When the acceptance report is produced
            Then the scenario entry's status is failed

        Scenario: Run with features of different statuses
            Given the run's features read different statuses
            When the acceptance report is produced
            Then the report's status is the most severe of its feature entries' statuses

    Rule: Skipped, unbound and unimplemented scenarios never stop a pass

        Scenario: Passing scenario beside a skipped or unimplemented one
            Given a feature holds a passing scenario and one that <is skipped or unimplemented>
            When the acceptance report is produced
            Then the feature entry's status is passed

            Examples:
              | is skipped or unimplemented     |
              | declares its precondition unmet |
              | has no matching test            |

        Scenario: Passing feature beside one that demonstrated nothing
            Given the run holds a passing feature and a feature <that demonstrated nothing>
            When the acceptance report is produced
            Then the report's status is passed

            Examples:
              | that demonstrated nothing             |
              | whose every scenario is skipped       |
              | whose test file the run does not load |
              | with no test file                     |

    Rule: Entries that demonstrated nothing never read passed

        Scenario: Feature whose every scenario is skipped
            Given every scenario of a feature declares its precondition unmet
            When the acceptance report is produced
            Then the feature entry's status is skipped

        Scenario: Feature whose test file the run does not load
            Given the test set holds a test file at a feature file's mirrored path
            And the run does not load it
            When the acceptance report is produced
            Then the feature entry's status is unbound

        Scenario: Feature with no implemented scenario
            Given the requirements set holds <a feature file with no implemented scenario>
            When the acceptance report is produced
            Then the feature entry's status is unimplemented

            Examples:
              | a feature file with no implemented scenario                     |
              | a feature file whose test file implements none of its scenarios |
              | a well-formed feature file with no test file                    |

    Rule: Entries that demonstrated nothing read the status nearest a demonstration

        Scenario: Feature with a skipped scenario and an unimplemented one
            Given a feature holds a scenario that declares its precondition unmet and one with no matching test
            When the acceptance report is produced
            Then the feature entry's status is skipped

        Scenario: Run whose features demonstrated nothing
            Given the run holds two features, one that reads <a status> and one that reads <a status further from a demonstration>
            When the acceptance report is produced
            Then the report's status is <a status>

            Examples:
              | a status | a status further from a demonstration |
              | skipped  | unbound                               |
              | unbound  | unimplemented                         |
