Feature: Execution Record - Portable Record
    User Story: As an integrator, I want one file in the specification's own words whatever runner executed the run, so that records from any project can be read the same way and gathered together

    Notes:
      - This feature specifies the record's file and the envelope every event carries. Each kind's payload is specified with the facts it records, in the other files of execution-record/
      - The format version policy is in docs/reference/execution-record.md
      - Every reading of the record, statuses included, is specified in acceptance-report/
      - Specified elsewhere:
        - each run starting a fresh record (configuration/run-scoped-configuration.feature)

    Out of scope:
      - A run-end event
      - Processes other than a test run, such as listing tests, watch mode or an editor integration
      - Concurrent runs sharing one execution record

    Scenario: No execution record configured
        Given executionRecordFile is not configured
        When the test suite is executed
        Then no execution record is produced

    Scenario: Configured execution record
        Given executionRecordFile is configured
        When the test suite is executed
        Then the execution record is written at the configured path
        And the run event records the current format version

    Scenario: Execution record path in a directory that does not exist
        Given executionRecordFile is configured with a path in a directory that does not exist
        When the test suite is executed
        Then the execution record is written at the configured path

    Scenario: Events from multiple files
        Given acceptance tests are implemented across multiple files
        And executionRecordFile is configured
        When the test suite is executed
        Then every line of the execution record parses independently as one event
        And every event carries the coordinates of the element it belongs to

    Rule: Every event carries the same envelope

        Scenario: Event outside an execution
            Given a feature has implemented scenarios
            When the test suite is executed
            Then the <event kind> event records its kind
            And the event records its feature, rule, scenario and example coordinates
            And the event carries no execution id
            And the event carries no span id
            And the event records the process and thread that emitted it
            And the event records the instant of its emission

            Examples:
              | event kind |
              | run        |
              | binding    |

        Scenario: Event within an execution
            Given a scenario logs an entry
            And another scenario declares its precondition unmet
            When the test suite is executed
            Then the <event kind> event records its kind
            And the event records its feature, rule, scenario and example coordinates
            And the event carries the id of the execution it belongs to
            And the event carries no span id
            And the event records the process and thread that emitted it
            And the event records the instant of its emission

            Examples:
              | event kind          |
              | test-started        |
              | log                 |
              | given-met           |
              | given-unmet         |
              | test-function-ended |
              | test-ended          |

        Scenario: Event within a span
            Given a scenario logs an entry inside a span
            And another scenario declares its precondition met inside a span
            And another scenario declares its precondition unmet inside a span
            When the test suite is executed
            Then the <event kind> event records its kind
            And the event records its feature, rule, scenario and example coordinates
            And the event carries the id of the execution it belongs to
            And the event carries the id of the span it was written in
            And the event records the process and thread that emitted it
            And the event records the instant of its emission

            Examples:
              | event kind   |
              | span-started |
              | span-ended   |
              | log          |
              | given-met    |
              | given-unmet  |

    Rule: Every run carries a run id of its own

        Scenario: Successive runs
            Given a run wrote its execution record
            When the test suite is executed again
            Then the new run event records a UUID as its run id
            And the run id differs from the previous run's

    Rule: The run event carries the specification declarations as configured

        Scenario: Specification declarations
            Given executionRecordFile is configured
            When the test suite is executed
            Then the run event records the requirements declaration and the test declaration as configured
