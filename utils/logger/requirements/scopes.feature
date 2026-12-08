Feature: Logger - Scopes
    User Story: As a report consumer, I want each log event to carry the attribution of the execution that caused it, so that per-execution views can be reconstructed from the record without external bookkeeping

    Notes:
      - Logging scopes are opened through the control surface, which also claims attribution for appended events (control-surface.feature)
      - Which logging scopes core opens is specified in core/requirements/execution-record/every-fact-in-its-scope.feature
      - What a scope's coordinates and ids mean is specified in core/requirements/execution-record/

    Rule: A log call attributes to the logging scope it runs in

        Scenario: Outside any scope
            Given a logger with a destination attached
            When an entry is logged outside any logging scope
            Then the log event's coordinates, execution id and span id are all null

        Scenario: Within a logging scope
            Given a logger with a destination attached
            And a logging scope open around an execution
            When an entry is logged from within the execution
            Then the log event carries the scope's coordinates, execution id and span id

        Scenario: Deep in the call graph
            Given a logger with a destination attached
            And a logging scope open around an execution
            When a helper called by the execution logs an entry beyond an asynchronous boundary
            Then the log event carries the scope's coordinates, execution id and span id

        Scenario: Concurrent scoped executions
            Given a logger with a destination attached
            And logging scopes open around two concurrently interleaving executions
            When entries are logged from both executions
            Then each log event carries the attribution of the execution that logged it

        Scenario: After the scope closes
            Given a logger with a destination attached
            And a logging scope that has closed around a completed execution
            When a further entry is logged
            Then the further event's coordinates, execution id and span id are all null
            And the events logged within the scope retain their attribution
