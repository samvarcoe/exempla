Feature: HTML Report - Diagnostics Beside the Claim
    User Story: As a tester, I want every execution, error, log and span shown in the entry it belongs to, so that I can see why a claim did not pass without the runner's output

    Notes:
      - The entry each diagnostic belongs to is the acceptance report's (core/requirements/acceptance-report/every-diagnostic-in-its-entry.feature)
      - The run's start, tag expression, metadata, status and counts, every entry's Gherkin content and status, and how an entry's details fold are specified in requirements-annotated.feature
      - An entry's details are what the run recorded for it beyond its Gherkin and its status: a feature's and a rule's facts and spans, and a scenario's or an example's executions
      - An execution shows its own status only where its scenario or example has several. A sole execution's status is always its entry's, as the acceptance report rolls statuses up
      - Every instant reads in UTC (a-page-to-pass-around.feature)

    Not claimed:
      - The format of instants and durations. An instant below the run's start reads as its time of day, and a duration of a second or more reads rounded: each carries its whole value in the page
      - The indentation of JSON

    Out of scope:
      - Why an entry is unfinished, or any other diagnosis the report does not make
      - Choosing which log levels show
      - The record format version: it describes the record's file, not the run, and the page leaves it out

    Rule: Every field the report carries is on the page

        Scenario: Run
            Given a run wrote its execution record
            When the run's HTML report is opened
            Then the page shows the run's id and specification declarations

        Scenario: Feature with a test file
            Given a feature has a test file
            When the reader unfolds the feature's details in the run's HTML report
            Then the feature shows its mirrored path
            And that its test file exists

        Scenario: Feature with no test file
            Given a feature has no test file
            When the reader unfolds the feature's details in the run's HTML report
            Then the feature shows its mirrored path
            And that it has no test file

        Scenario: Execution
            Given a scenario is implemented
            When the reader unfolds the scenario's details in the run's HTML report
            Then the execution shows its id, and the process and thread that ran it

        Scenario: Span
            Given a span wraps work
            When the reader unfolds every fold of the run's HTML report
            Then the span shows its id, its label, and the process and thread that ran it

        Scenario: Log entry with structured detail
            Given an entry is logged with structured detail
            When the reader unfolds every fold of the run's HTML report
            Then the log entry shows its level, message and timestamp
            And its detail, as JSON

        Scenario: Error with a cause and further properties
            Given a scenario's test throws an Error with a cause and further properties
            When the reader unfolds every fold of the run's HTML report
            Then the scenario shows the error's name, message and stack
            And the error's cause and further properties, as JSON

        Scenario: Declared unmet precondition
            Given a scenario declares its precondition unmet with a reason
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the scenario shows the reason

    Rule: Every diagnostic shows in the entry the report places it in

        Scenario: Retried scenario
            Given a scenario fails and then passes on retry
            When the reader unfolds the scenario's details in the run's HTML report
            Then every execution shows beneath the scenario, in the report's order
            And each execution shows its own status

        Scenario: Example's executions
            Given examples of a parameterised scenario are implemented
            When the reader unfolds an example's details in the run's HTML report
            Then the example's executions show beneath its row
            And no other example's executions show there

        Scenario: Entry logged in a test
            Given a scenario logs an entry
            When the reader unfolds every fold of the run's HTML report
            Then the entry shows in the execution's logs
            And nowhere else on the page

        Scenario: Entry logged in a test's span
            Given a scenario logs an entry inside a span
            When the reader unfolds every fold of the run's HTML report
            Then the entry shows in the span's logs
            And nowhere else on the page

        Scenario: Entry logged in a hook
            Given a hook logs an entry outside any span
            When the reader unfolds every fold of the run's HTML report
            Then the entry shows in the run's logs
            And nowhere else on the page

        Scenario: Span attached to its entry
            Given <a span> wraps work
            When the reader unfolds every fold of the run's HTML report
            Then the span shows in <its entry>
            And nowhere else on the page

            Examples:
              | a span            | its entry                |
              | a feature's span  | the feature              |
              | a rule's span     | the rule                 |
              | a scenario's span | the scenario's execution |

        Scenario: Execution that threw
            Given <a test that threw>
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the error shows beneath the scenario

            Examples:
              | a test that threw                                 |
              | a test that throws after its precondition is met  |
              | a test that throws before its precondition is met |

        Scenario: Span that threw
            Given a span wraps work that throws an Error
            When the reader unfolds every fold of the run's HTML report
            Then the error shows on the span

        Scenario: Binding failure
            Given a feature's test file fails binding validation
            When the reader unfolds the feature in the run's HTML report
            Then the feature shows the failure's name and message

    Rule: Spans nest within the span that handed them out

        Scenario: Nested spans
            Given a scenario's span hands a child span to its work
            And the child hands a span of its own to its work
            When the reader unfolds every fold of the run's HTML report
            Then each span shows within the span that handed it out

    Rule: What stopped a claim shows beneath it, with its details still folded

        Scenario: Scenario's error
            Given a scenario's test throws an Error
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the error's name and message show beneath the scenario's steps
            And the scenario's details are still folded

        Scenario: Example's error
            Given an example of a parameterised scenario throws an Error
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the error shows beneath the example's row
            And no error shows beneath an example that passed

        Scenario: Retried scenario's error
            Given a scenario fails and then passes on retry
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the error shows beneath the scenario
            And names the execution that threw it

        Scenario: Unmet precondition's reason
            Given a scenario declares its precondition unmet with a reason
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the reason shows beneath the scenario's steps
            And the scenario's details are still folded

    Rule: Logs, spans and stacks start folded

        Scenario: Run's logs
            Given a hook logs an entry outside any span
            When the run's HTML report is opened
            Then the run's logs are folded beneath the run

        Scenario: Feature's and rule's spans
            Given a feature's span and a rule's span each wrap work
            When the reader unfolds the feature and its rule in the run's HTML report
            Then the feature's spans are folded in the feature's details
            And the rule's spans are folded in the rule's details

        Scenario: Error's stack
            Given a scenario's test throws an Error
            When the reader unfolds the scenario's feature in the run's HTML report
            Then the error's name and message show
            And its stack is folded beneath them

    Rule: An execution shows its Given and behaviour phases apart

        Scenario: Precondition met
            Given a scenario's test passes
            When the reader unfolds the scenario's details in the run's HTML report
            Then the execution shows how long its Given phase took, from its start to the instant its precondition was met
            And how long its behaviour phase took, from that instant to its end

        Scenario: Precondition never met
            Given <a test that never meets its precondition>
            When the reader unfolds the scenario's details in the run's HTML report
            Then the execution shows its whole duration as its Given phase
            And shows no behaviour phase

            Examples:
              | a test that never meets its precondition          |
              | a test that throws before its precondition is met |
              | a test that declares its precondition unmet       |

    Rule: Ended entries show their start and duration

        Scenario: Execution, span, rule and feature
            Given a scenario under a rule wraps work in a span
            When the reader unfolds every fold of the run's HTML report
            Then the execution, the span, the rule and the feature each show their start and duration

        Scenario: Test that times out
            Given a scenario's test times out
            When the reader unfolds the scenario's details in the run's HTML report
            Then the execution shows its start and duration
            And is not marked unfinished

    Rule: Entries the record stops in are marked unfinished

        Scenario: Process dying after the precondition is met
            Given a scenario's test under a rule is running its behaviour phase when its process dies
            When the reader unfolds every fold of the run's HTML report
            Then the execution, its behaviour phase, the rule and the feature are each marked unfinished
            And the execution, the rule and the feature each show their start, with no duration

        Scenario: Span still running when its test times out
            Given a scenario's span is still running when its test times out
            When the reader unfolds every fold of the run's HTML report
            Then the span is marked unfinished
            And the execution shows its start and duration

    Rule: Features and rules where nothing ran show no interval

        Scenario: Unimplemented feature
            Given a feature has no test file
            When the reader unfolds the feature's details in the run's HTML report
            Then the feature shows no interval
            And is not marked unfinished

    Rule: The run's logs are grouped by the process and thread that wrote them

        Scenario: Hooks logging in several processes
            Given hooks log entries outside any span in several processes
            When the reader unfolds the run's logs in the run's HTML report
            Then the run's logs show one group per process and thread
            And the groups in the order of their first entries
            And each group's entries in the report's order

    Rule: Every log entry shows, whatever its level

        Scenario: Entries at every level
            Given a scenario logs an entry at every level
            When the reader unfolds the scenario's details in the run's HTML report
            Then every entry shows, debug entries included
