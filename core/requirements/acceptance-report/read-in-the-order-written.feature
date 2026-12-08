Feature: Acceptance Report - Read in the Order Written
    User Story: As a tester, I want the report's executions, spans and logs in the order the run wrote them, so that a fast test's diagnostics read as they happened

    Notes:
      - A process's events are in the order it wrote them. Events from different processes are in the order they reached the execution record
      - Feature, rule, scenario and example entries follow the specification's order (requirements-view.feature)

    Rule: Entries are listed in the order the run wrote them

        Scenario: Several spans
            Given a scenario wraps several pieces of work in spans, one after another
            When the acceptance report is produced
            Then the execution entry's span entries appear in the order the spans started

        Scenario: Nested spans
            Given a scenario's span hands a child span to its work
            When the acceptance report is produced
            Then the parent's span entry appears before the child's

        Scenario: Retried scenario
            Given a failing acceptance test is retried
            When the acceptance report is produced
            Then the scenario's execution entries appear in the order the executions started

    Rule: Instants never reorder entries

        Scenario: Entries logged within one millisecond
            Given a scenario logs several entries within one millisecond
            When the acceptance report is produced
            Then the execution entry's log entries appear in the order they were written

        Scenario: Spans started within one millisecond
            Given a scenario starts several spans within one millisecond
            When the acceptance report is produced
            Then the execution entry's span entries appear in the order the spans started

        Scenario: Entry stamped earlier than the one written before it
            Given the execution record holds <an entry's event> stamped earlier than the event of its kind written before it
            When the acceptance report is produced
            Then the entries appear in the order their events were written

            Examples:
              | an entry's event                  |
              | a log entry's log event           |
              | a span entry's span-started event |
              | an execution's test-started event |
