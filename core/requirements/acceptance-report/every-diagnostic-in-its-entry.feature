Feature: Acceptance Report - Every Diagnostic in Its Entry
    User Story: As a tester, I want every log, error and span the run recorded in the entry it belongs to, so that each diagnostic reads beside the claim, scope or work it explains

    Notes:
      - Specified elsewhere:
        - which execution, span, scope or run each fact belongs to on the record (execution-record/every-fact-in-its-scope.feature)
        - the intervals of entries, span entries included (acceptance-report/requirements-view.feature)
        - an execution's error and status (acceptance-report/one-answer-per-scenario.feature)
        - the order of executions, span entries and log entries (acceptance-report/read-in-the-order-written.feature)

    Out of scope:
      - Grouping, counting or timing spans by label

    Rule: Every log event lands in exactly one entry

        Scenario: Entry logged in a test
            Given a scenario logs an entry
            When the acceptance report is produced
            Then the execution entry's logs hold the entry with its level, message and timestamp
            And the entry appears nowhere else in the report

        Scenario: Entry logged with structured detail
            Given a scenario logs an entry with structured detail
            When the acceptance report is produced
            Then the execution entry's log entry carries the detail

        Scenario: Entry logged in an example
            Given an example of a parameterised scenario logs an entry
            When the acceptance report is produced
            Then the example's execution entry's logs hold the entry
            And the entry appears nowhere else in the report

        Scenario: Entry logged in a hook
            Given a feature has <a hook> that logs an entry
            When the acceptance report is produced
            Then the run's logs hold the entry
            And the run's log entry carries the process and thread that wrote it
            And the entry appears nowhere else in the report

            Examples:
              | a hook             |
              | a before-all hook  |
              | a before-each hook |

        Scenario: Entry logged while no feature is executing
            Given an entry is logged while no feature, rule, or scenario is executing
            When the acceptance report is produced
            Then the run's logs hold the entry
            And the entry appears nowhere else in the report

        Scenario: Entry logged in a test's span
            Given a scenario logs an entry inside a span
            When the acceptance report is produced
            Then the span entry's logs hold the entry with its level, message and timestamp
            And the entry appears nowhere else in the report

        Scenario: Entry logged in a feature's span
            Given a feature's span in a before-all hook wraps work that logs an entry
            When the acceptance report is produced
            Then the span entry's logs hold the entry
            And the entry appears nowhere else in the report

        Scenario: Entry logged in a nested span
            Given a scenario's span hands a child span to its work
            And the child's work logs an entry
            When the acceptance report is produced
            Then the child's span entry's logs hold the entry
            And the entry appears nowhere else in the report

        Scenario: Entry logged after a span concludes
            Given a scenario logs an entry after its span concludes
            When the acceptance report is produced
            Then the execution entry's logs hold the entry
            And the entry appears nowhere else in the report

    Rule: A span's failure is on its span entry

        Scenario: Span throwing in a setup hook
            Given a feature's span in a before-all hook wraps work that throws an Error
            When the acceptance report is produced
            Then the span entry carries the error's name, message and stack trace
            And the status of every scenario entry in the feature is inconclusive
            And the feature entry carries no failure

        Scenario: Span throwing in a test
            Given a scenario's span wraps work that throws an Error after the precondition is met
            When the acceptance report is produced
            Then the span entry carries the error's name, message and stack trace
            And the execution entry carries the same error
            And the execution entry's status is failed

    Rule: Every span is presented in the entry it attaches to

        Scenario: Feature's span
            Given a feature's span wraps work in a before-all hook
            When the acceptance report is produced
            Then the feature entry holds one span entry
            And the span entry carries the span's id and label
            And the span entry's start is the instant of its started event
            And the span entry's end is the instant of its span-ended event
            And the span entry carries no error and no parent
            And no execution entry holds a span entry

        Scenario: Rule's span
            Given a rule's span wraps work in a before-all hook in the rule
            When the acceptance report is produced
            Then the rule entry holds one span entry
            And the feature entry holds no span entry

        Scenario: Test's span
            Given a scenario wraps work in a span
            When the acceptance report is produced
            Then the execution entry holds one span entry
            And neither the scenario entry nor the feature entry holds a span entry

        Scenario: Feature's span called in a test
            Given a scenario wraps work in the feature's span
            When the acceptance report is produced
            Then the feature entry holds one span entry
            And the execution entry holds no span entry

    Rule: Every span is its own entry

        Scenario: Span in every test
            Given a feature's span wraps work in a before-each hook
            And multiple scenarios are implemented
            When the acceptance report is produced
            Then the feature entry holds one span entry per scenario
            And each span entry carries a distinct id

        Scenario: Spans sharing a label
            Given a scenario wraps two pieces of work in spans with the same label
            When the acceptance report is produced
            Then the execution entry holds two span entries carrying the label
            And the two span entries carry distinct ids

    Rule: Span entries are listed flat, each naming its parent

        Scenario: Nested spans
            Given a scenario's span hands a child span to its work
            When the acceptance report is produced
            Then the execution entry holds a span entry for each span
            And the child's span entry carries the parent's id as its parent

    Rule: Execution and span entries name the process and thread that ran them

        Scenario: Execution
            Given a scenario is implemented
            When the acceptance report is produced
            Then the execution entry carries the process and thread that ran the test

        Scenario: Span
            Given <a span> wraps work
            When the acceptance report is produced
            Then the span entry carries the process and thread that ran the span

            Examples:
              | a span                                |
              | a scenario's span                     |
              | a feature's span in a before-all hook |
