Feature: Logger - Control Surface
    User Story: As a contributor, I want each appended event stamped with the logging scope it was written in, and written at once, so that writers that never coordinate still produce one attributed record

    Notes:
      - The control surface attaches the destination, opens logging scopes, and appends events of any kind
      - Whole lines across concurrent writers are specified in core/requirements/execution-record/portable-record.feature
      - The record file's lifecycle and the schemas of core's event kinds are specified in core/requirements/execution-record/

    Rule: Every appended event is written whole at the moment of the call

        Scenario: Appending an event
            Given a logger with a destination attached
            When an event is appended
            Then the destination holds the event as one complete line when the call returns
            And the written event records the process, thread, and time of emission

        Scenario: Events appended in sequence
            Given a logger with a destination attached
            When several events are appended in sequence
            Then the destination holds one line per event, in the order they were appended

    Rule: The envelope attributes every event to the logging scope it was written in

        Scenario: Within a logging scope
            Given a logger with a destination attached
            And a logging scope open around an execution
            When an event is appended from within the execution
            Then the written event carries the scope's coordinates, execution id and span id

        Scenario: Deep in the call graph
            Given a logger with a destination attached
            And a logging scope open around an execution
            When a helper called by the execution appends an event beyond an asynchronous boundary
            Then the written event carries the scope's coordinates, execution id and span id

        Scenario: Nested scopes
            Given a logger with a destination attached
            And a logging scope open within another
            When an event is appended from within the inner scope
            Then the written event carries the inner scope's attribution

        Scenario: Concurrent scoped executions
            Given a logger with a destination attached
            And logging scopes open around two concurrently interleaving executions
            When events are appended from both executions
            Then each written event carries the attribution of the execution that appended it

        Scenario: Outside any scope
            Given a logger with a destination attached
            When an event is appended outside any logging scope
            Then the written event's coordinates, execution id and span id are all null

        Scenario: Payload carrying an attribution field
            Given a logger with a destination attached
            And a logging scope open around an execution
            When an event is appended with a payload carrying its own value for an envelope field
            Then the written event carries the stamped value for that field

    Rule: Only log events are mirrored to the console

        Scenario: A kind other than log
            Given a logger with a destination attached
            When an event of a kind other than log is appended
            Then the written event carries the payload's fields unchanged
            And no console output is produced

        Scenario: A log event at or above the console level
            Given a logger with a destination attached
            And the console level set at or below the event's level
            When a log event is appended
            Then the event's message and detail are delivered through the console method matching its level

        Scenario: A log event below the console level
            Given a logger with a destination attached
            And the console level set above the event's level
            When a log event is appended
            Then the destination holds the event
            And no console output is produced

    Rule: Appending with no destination attached is an error

        Scenario: No destination attached
            Given a logger with no destination attached
            When an event append is attempted
            Then an error naming the missing destination is thrown
            And the event does not appear on a subsequently attached destination
