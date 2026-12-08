Feature: Acceptance Report - Every Scenario Accounted For
    User Story: As a stakeholder, I want every scenario in the requirements set accounted for, so that the report shows which claims the run demonstrated, which have no test yet, and which the run did not reach

    Notes:
      - The statuses of a scenario with executions are specified in one-answer-per-scenario.feature, and those of the entries above a scenario in one-answer-for-the-specification.feature
      - The record lines the reader ignores or counts once are specified in requirements-view.feature

    Out of scope:
      - Runs narrowed inside a test file they load
      - Why the run did not reach a test file
      - Acting on a status

    Rule: Scenarios with no execution are still reported

        Scenario: Scenario in a file whose binding failed validation
            Given a test file declares a validation failure
            When the acceptance report is produced
            Then the feature entry carries the failure's name, message and stack trace
            And every scenario entry of the feature has status inconclusive
            And no scenario entry of the feature holds an execution

        Scenario: Scenario with no matching test
            Given a feature contains a scenario with no matching test
            When the acceptance report is produced
            Then the scenario entry's status is unimplemented
            And the scenario entry holds no execution

        Scenario: Rule with no matching rule call
            Given a feature contains a rule with no matching rule call in the test file
            When the acceptance report is produced
            Then each of the rule's scenario entries has status unimplemented

        Scenario: Parameterised scenario with no matching test
            Given a feature contains a parameterised scenario with no matching test
            When the acceptance report is produced
            Then each example entry's status is unimplemented
            And no example entry holds an execution

        Scenario: Partially implemented parameterised scenario
            Given a parameterised scenario's examples cover only some of its Examples rows
            When the acceptance report is produced
            Then each uncovered row's example entry has status unimplemented
            And each covered row's example entry has the status its execution derives

        Scenario: Scenario beneath a failing setup hook
            Given a feature has <a setup hook> that fails
            When the acceptance report is produced
            Then every scenario entry of the feature has status inconclusive
            And no scenario entry of the feature holds an execution

            Examples:
              | a setup hook       |
              | a before-all hook  |
              | a before-each hook |

        Scenario: Scenario beneath a failing setup hook in a rule
            Given a rule has <a setup hook> that fails
            And a top-level scenario is implemented
            When the acceptance report is produced
            Then every scenario entry of the rule has status inconclusive
            And no scenario entry of the rule holds an execution
            And the top-level scenario entry has the status its execution derives

            Examples:
              | a setup hook       |
              | a before-all hook  |
              | a before-each hook |

        Scenario: Unimplemented scenario beneath a failing setup hook
            Given <a setup hook> fails
            And a scenario beneath the hook has no matching test
            When the acceptance report is produced
            Then the scenario with no matching test has status unimplemented
            And every other scenario entry beneath the hook has status inconclusive
            And no scenario entry beneath the hook holds an execution

            Examples:
              | a setup hook                 |
              | a feature's before-all hook  |
              | a feature's before-each hook |
              | a rule's before-all hook     |
              | a rule's before-each hook    |

        Scenario: Feature file with no test file
            Given the requirements set holds a well-formed feature file with no test file
            When the acceptance report is produced
            Then every scenario entry of the feature has status unimplemented
            And no scenario entry of the feature holds an execution
            And every scenario entry carries the scenario's Gherkin content as the snapshot does

        Scenario: Feature whose test file the run binds nothing from
            Given the test set holds a test file at a feature file's mirrored path
            And <the run binds nothing from it>
            When the acceptance report is produced
            Then every scenario entry of the feature has status unbound
            And no scenario entry of the feature holds an execution
            And every scenario entry carries the scenario's Gherkin content as the snapshot does
            And the feature entry records that its test file exists

            Examples:
              | the run binds nothing from it       |
              | the run does not load it            |
              | the test file throws as it loads    |
              | the test file never calls feature() |

    Rule: A record with no structural basis is refused

        Scenario: Path naming no file
            Given no file exists at the execution record path
            When the acceptance report is produced
            Then an error is thrown: "Execution record \"[execution record path]\" not found"

        Scenario: Empty file
            Given the execution record is empty
            When the acceptance report is produced
            Then an error is thrown: "Execution record \"[execution record path]\" is empty"

        Scenario: First line that is not a run event
            Given the execution record's first line is an event other than the run event
            When the acceptance report is produced
            Then an error is thrown: "Execution record \"[execution record path]\" does not open with a run event"

        Scenario: Only line unparseable
            Given the execution record's only line does not parse
            When the acceptance report is produced
            Then an error is thrown: "Execution record \"[execution record path]\" does not open with a run event"

        Scenario: Format version newer than the reader's
            Given the run event carries a format version newer than the one this package writes
            When the acceptance report is produced
            Then an error is thrown: "Execution record \"[execution record path]\" was written at format version [record version], newer than this reader's [reader version]"

    Rule: Only the line a dying process was writing may be malformed

        Scenario: Unparseable last line
            Given a run wrote its execution record
            And its last line does not parse
            When the acceptance report is produced
            Then the acceptance report is returned
            And the report is the same as for the execution record without that line

        Scenario: Unparseable line before the last
            Given a run wrote its execution record
            And a line other than the last does not parse
            When the acceptance report is produced
            Then an error is thrown: "Execution record \"[execution record path]\" line [line number] could not be parsed"
            And the cause is: "[the parser's error]"
