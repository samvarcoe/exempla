Feature: Acceptance Report - Requirements View
    User Story: As a stakeholder, I want the run presented in the shape of the requirements, so that I see which claims hold rather than which tests ran

    Notes:
      - The acceptance report is one exported operation over the execution record file. It returns the record's snapshot with each scenario's executions filled in (execution-record/requirements-snapshot.feature)
      - Where each log, error and span lands is specified in every-diagnostic-in-its-entry.feature
      - The order of executions, span entries and log entries is specified in read-in-the-order-written.feature
      - Statuses are specified in one-answer-per-scenario.feature, every-scenario-accounted-for.feature and one-answer-for-the-specification.feature
      - The records the reader refuses are specified in every-scenario-accounted-for.feature

    Out of scope:
      - Counts at any level
      - Reading a run still in flight

    Scenario: Acceptance report of a run
        Given a run wrote its execution record
        When the acceptance report is produced by <a path form>
        Then the acceptance report is returned

        Examples:
          | a path form      |
          | a relative path  |
          | an absolute path |

    Rule: The report follows the snapshot's structure

        Scenario: Run level
            Given a run wrote its execution record
            When the acceptance report is produced
            Then the report carries the run id, format version, start instant, specification declarations, tag expression and metadata the run event recorded
            And exactly one status
            And one feature entry per snapshot feature

        Scenario: Feature entry
            Given a feature has implemented scenarios
            When the acceptance report is produced
            Then the feature entry carries the feature's Gherkin content and mirrored path as the snapshot does
            And records that its test file exists, as the snapshot does
            And exactly one status
            And no failure

        Scenario: Feature file with no test file
            Given the requirements set holds a well-formed feature file with no test file
            When the acceptance report is produced
            Then the feature entry carries the feature's Gherkin content as the snapshot does
            And records that it has no test file, as the snapshot does
            And a scenario entry for every scenario

        Scenario: Rule entry
            Given a feature has scenarios under a rule
            When the acceptance report is produced
            Then the feature entry holds a rule entry carrying the rule's Gherkin content as the snapshot does
            And the rule entry carries exactly one status
            And the rule entry holds a scenario entry for each of the rule's scenarios

        Scenario: Plain scenario entry
            Given a plain scenario is implemented
            When the acceptance report is produced
            Then the scenario entry carries the scenario's Gherkin content as the snapshot does
            And exactly one status
            And one execution entry per execution of the scenario
            And each execution entry carries the execution id, its status, start, end, log entries and span entries
            And the scenario entry carries no interval, logs, span entries or error of its own

        Scenario: Parameterised scenario entry
            Given a parameterised scenario with multiple examples is implemented
            When the acceptance report is produced
            Then the scenario entry carries the scenario's Gherkin content once
            And one Examples section entry per Examples section, each carrying the section's Gherkin content as the snapshot does
            And each Examples section entry holds one example entry per row, each carrying the row's name and cells, exactly one status and its executions
            And the scenario entry carries exactly one status
            And no Examples section entry carries a status
            And the scenario entry carries no interval or logs of its own

    Rule: Entries follow the specification's order

        Scenario: Tests declared out of order
            Given tests, rules and examples are declared in a different order from the feature file
            And a scenario has no matching test
            When the acceptance report is produced
            Then scenario entries appear in the feature file's order
            And rule entries appear in the feature file's order
            And Examples section entries appear in the feature file's order
            And example entries appear in their Examples table's row order

        Scenario: Features across several files
            Given acceptance tests are implemented across multiple files
            When the acceptance report is produced
            Then feature entries appear in the snapshot's order

    Rule: A fact restated on the record counts once

        Scenario: Binding event restated
            Given the execution record holds a feature's binding event more than once, each stating the same facts
            When the acceptance report is produced
            Then the report is the same as for the execution record holding it once

        Scenario: Test-ended event restated
            Given the execution record holds an execution's test-ended event more than once, each stating the same facts
            When the acceptance report is produced
            Then the report is the same as for the execution record holding it once

    Rule: Unknown event kinds are ignored

        Scenario: Event of an unknown kind
            Given the execution record holds an event of a kind this package does not write
            When the acceptance report is produced
            Then the report is the same as for the execution record without that event

    Rule: An execution's interval covers its test

        Scenario: Scenario the framework ended
            Given a passing acceptance test is implemented
            When the acceptance report is produced
            Then the execution entry's start is the instant of its started event
            And its end is the instant of its test-ended event

        Scenario: Scenario the framework abandoned
            Given an acceptance test that exceeds its timeout
            When the acceptance report is produced
            Then the execution entry's end is the instant of its test-ended event

    Rule: Execution entries mark the instant their precondition was met

        Scenario: Precondition met
            Given a passing acceptance test is implemented
            When the acceptance report is produced
            Then the execution entry's precondition-met instant is the instant of its given-met event

        Scenario: Precondition never met
            Given <an acceptance test that never meets its precondition>
            When the acceptance report is produced
            Then the execution entry carries no precondition-met instant

            Examples:
              | an acceptance test that never meets its precondition    |
              | an acceptance test whose setup throws                   |
              | an acceptance test that declares its precondition unmet |

    Rule: A scope's interval covers the executions and spans it contains

        Scenario: Feature with executed scenarios
            Given a feature has implemented scenarios
            When the acceptance report is produced
            Then the feature entry's start is the earliest start among its execution entries
            And its end is the latest end among its execution entries

        Scenario: Rule with executed scenarios
            Given a feature has implemented scenarios under a rule
            When the acceptance report is produced
            Then the rule entry's start is the earliest start among its execution entries
            And its end is the latest end among its execution entries
            And the feature entry's interval encloses the rule entry's

        Scenario: Feature's span in a setup hook
            Given a feature's span wraps work in a before-all hook
            When the acceptance report is produced
            Then the feature entry's start is the instant of the span's started event

        Scenario: Feature's span in a teardown hook
            Given a feature's span wraps work in an after-all hook
            When the acceptance report is produced
            Then the feature entry's end is the instant of the span's span-ended event

        Scenario: Rule's span in a setup hook
            Given a rule's span wraps work in a before-all hook in the rule
            When the acceptance report is produced
            Then the rule entry's start is the instant of the span's started event

        Scenario: Feature whose spanned setup hook fails
            Given a feature's span in a before-all hook wraps work that throws
            When the acceptance report is produced
            Then the feature entry's start is the instant of the span's started event
            And its end is the instant of the span's span-ended event

    Rule: Entries left open when the record stops have no end

        Scenario: Process dying during a scenario
            Given an acceptance test under a rule whose process dies while it runs
            When the acceptance report is produced
            Then the execution entry's start is the instant of its started event
            And the execution entry has no end
            And the rule entry has no end
            And the feature entry has no end

    Rule: Span entries with no span-ended event have no end

        Scenario: Test's span whose work never concludes
            Given a scenario's span wraps work that exceeds the test's timeout and never concludes
            When the acceptance report is produced
            Then the span entry's start is the instant of its started event
            And the span entry has no end
            And the execution entry's end is the instant of its test-ended event
            And the feature entry has no end

        Scenario: Feature's span whose work never concludes
            Given a feature's span in a before-all hook wraps work that exceeds the hook's timeout and never concludes
            When the acceptance report is produced
            Then the span entry has no end
            And the feature entry has no end

        Scenario: Rule's span whose work never concludes
            Given a rule's span in a before-all hook in the rule wraps work that exceeds the hook's timeout and never concludes
            When the acceptance report is produced
            Then the span entry has no end
            And the rule entry has no end
            And the feature entry has no end

    Rule: A scope with no execution or span has no interval

        Scenario: Feature file with no test file
            Given the requirements set holds a well-formed feature file with no test file
            When the acceptance report is produced
            Then the feature entry has no start and no end

        Scenario: Feature whose setup hook fails
            Given a feature has a setup hook that fails
            When the acceptance report is produced
            Then the feature entry has no start and no end

    Rule: The tag filter shapes the report as it shapes the run

        Scenario: Scenario excluded by the tag expression
            Given a feature contains a scenario that is excluded by the tag expression
            When the acceptance report is produced
            Then the report holds no entry for the scenario
