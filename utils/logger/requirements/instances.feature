Feature: Logger - Instances
    User Story: As a contributor, I want to create isolated logger instances, so that the logger's behaviour and core's wiring can be exercised without touching the shared singleton's state

    Out of scope:
      - Child loggers
      - Configuration shared across instances

    Rule: Logger instances maintain independent state

        Scenario: Logging on one instance
            Given two independent logger instances with destinations attached
            When an entry is logged on one instance
            Then the other instance's destination holds no event

        Scenario: Console level set on one instance
            Given two independent logger instances
            When the console level is changed on one instance
            Then the other instance's console level is unchanged

        Scenario: Destination attached on one instance
            Given two independent logger instances
            When a destination is attached on one instance
            Then appending an event on the other instance remains an error

        Scenario: Logging scope opened on one instance
            Given two independent logger instances with destinations attached
            And a logging scope open around an execution on one instance
            When an event is appended on the other instance from within the execution
            Then the written event's coordinates, execution id and span id are all null

        Scenario: Factory with an initial console level
            Given a logger created via the factory with an initial console level
            When entries are logged at every level
            Then mirroring reflects the configured console level
