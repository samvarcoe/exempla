Feature: Execution Record - Complete Record
    User Story: As a tester, I want everything a run observed recorded as it happens, so that a run that ran in parallel, retried, ran across contexts or died mid-way still shows exactly what was demonstrated

    Notes:
      - How a thrown value is serialised is specified in utils/serialiser/requirements/thrown-values.feature
      - Soft assertions are the runner's own. On a runner that offers none, the scenarios about them do not apply, and are skipped there
      - On a runner whose skip takes no reason, the scenario about a skip with one does not apply, and is skipped there
      - Specified elsewhere:
        - what span() does with the work it wraps (spans.feature)
        - binding events (execution-record/bindings-on-the-record.feature)
        - which execution, span, scope or run each fact belongs to (execution-record/every-fact-in-its-scope.feature)
        - the envelope every event carries (execution-record/portable-record.feature)
        - Exempla's diagnostic log events at the marker (precondition-validation/)
        - the statuses these facts derive, and how the report reads them (acceptance-report/), a feature with no binding event included
        - how a failed soft assertion counts, other than before the precondition is resolved (test-api/every-check-counts.feature)

    Rule: Every execution is framed by a test-started and a test-ended event

        Scenario: Passing scenario
            Given a passing acceptance test is implemented
            When the test suite is executed
            Then the execution record holds a test-started event at the scenario's coordinates
            And a given-met event
            And a test-function-ended event recording that the test function returned
            And a test-ended event recording that the framework did not abandon the test function
            And every event of the execution carries the same execution id

    Rule: How the test function ended is stamped on the test-function-ended event

        Scenario: Failing scenario
            Given a failing acceptance test is implemented
            When the test suite is executed
            Then the test-function-ended event records that the test function threw
            And the phase is behaviour
            And the event carries the error's name, message and stack trace
            And the test-ended event records that the framework did not abandon the test function

        Scenario: Test throwing an Error with a cause and own properties
            Given an acceptance test that throws an Error wrapping an Error cause and carrying own enumerable properties after the precondition is met
            When the test suite is executed
            Then the test-function-ended event records that the test function threw
            And the phase is behaviour
            And the event carries the error's name, message and stack trace
            And the event carries the cause's name, message and stack trace
            And the event carries the error's own enumerable properties

        Scenario: Setup throwing an Error before the precondition is met
            Given an acceptance test whose setup throws an Error before the precondition is met
            When the test suite is executed
            Then the test-function-ended event records that the test function threw
            And the phase is given
            And the event carries the error's name, message and stack trace
            And no given-met event is written

        Scenario: Setup throwing an Error with a cause and own properties
            Given an acceptance test whose setup throws an Error wrapping an Error cause and carrying own enumerable properties before the precondition is met
            When the test suite is executed
            Then the test-function-ended event records that the test function threw
            And the phase is given
            And the event carries the error's name, message and stack trace
            And the event carries the cause's name, message and stack trace
            And the event carries the error's own enumerable properties

        Scenario: Soft assertion failing before the precondition is met
            Given an acceptance test in which a soft assertion fails before the precondition is met
            When the test suite is executed
            Then the test-function-ended event records that the test function threw
            And the phase is given
            And the event carries the failure's name, message and stack trace
            And no given-met event is written

        Scenario: Soft assertion failing before the precondition is declared unmet
            Given an acceptance test in which a soft assertion fails before the precondition is declared unmet
            When the test suite is executed
            Then the test-function-ended event records that the test function threw
            And the phase is given
            And the event carries the failure's name, message and stack trace
            And no given-unmet event is written

        Scenario: Precondition declared unmet
            Given an acceptance test that declares its precondition unmet
            When the test suite is executed
            Then a given-unmet event carries the stated reason
            And the test-function-ended event records that the precondition was declared unmet
            And the event carries no error
            And no given-met event is written

        Scenario: Framework skip with a reason before the precondition is met
            Given an acceptance test that skips itself through the framework with a reason before the precondition is met
            When the test suite is executed
            Then a given-unmet event carries the reason
            And the test-function-ended event records that the precondition was declared unmet
            And the event carries no error
            And no given-met event is written

        Scenario: Framework skip without a reason before the precondition is met
            Given an acceptance test that skips itself through the framework without a reason before the precondition is met
            When the test suite is executed
            Then a given-unmet event carries the reason: "native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests"
            And the test-function-ended event records that the precondition was declared unmet
            And the event carries no error
            And no given-met event is written

        Scenario: Framework skip after the precondition is met
            Given an acceptance test that skips itself through the framework after the precondition is met
            When the test suite is executed
            Then a given-met event is written
            And the test-function-ended event records that the test function threw
            And the phase is behaviour
            And the event carries the error's message: "A native skip may not be called after given.met()"
            And no given-unmet event is written

    Rule: The test-ended event records whether the framework abandoned the test function

        Scenario: Scenario exceeding its timeout
            Given an acceptance test that exceeds its timeout
            When the test suite is executed
            Then the test-ended event records that the framework abandoned the test function

        Scenario: Scenario exceeding its timeout while an after hook outlasts its test function
            Given an acceptance test <placed> that exceeds its timeout
            And an after-each hook registered in its scope that is still running when the test function concludes
            When the test suite is executed
            Then the test-ended event records that the framework abandoned the test function
            And the execution holds no other test-ended event

            Examples:
              | placed                                              |
              | in the feature                                      |
              | in a rule                                           |
              | as an example of a parameterised scenario           |
              | as an example of a parameterised scenario in a rule |

    Rule: A span is framed by a span-started and a span-ended event

        Scenario: Span in a test
            Given a scenario wraps work in a span
            When the test suite is executed
            Then the execution record holds a span-started event carrying the span's label
            And a span-ended event recording that the work returned
            And the span-ended event carries no error
            And both events carry the same span id
            And both events carry the scenario's coordinates and execution id
            And the span-started event names no parent span

        Scenario: Span in every test
            Given a feature's span wraps work in a before-each hook
            And multiple scenarios are implemented
            When the test suite is executed
            Then the execution record holds one span per scenario
            And each span carries a distinct span id

        Scenario: Spans sharing a label
            Given a scenario wraps two pieces of work in spans with the same label
            When the test suite is executed
            Then the execution record holds two spans carrying the label
            And the two spans carry distinct span ids

    Rule: How a span's work ended is stamped on its span-ended event

        Scenario: Work throwing an Error
            Given a scenario's span wraps <a kind of work> that throws an Error
            When the test suite is executed
            Then the span-ended event records that the work threw
            And the event carries the error's name, message and stack trace

            Examples:
              | a kind of work    |
              | synchronous work  |
              | asynchronous work |

        Scenario: Precondition declared unmet inside a span
            Given a scenario declares its precondition unmet inside a span
            When the test suite is executed
            Then the span-ended event records that the precondition was declared unmet
            And the event carries no error

        Scenario: Framework skip inside a span before the precondition is met
            Given a scenario skips itself through the framework inside a span before the precondition is met
            When the test suite is executed
            Then the span-ended event records that the precondition was declared unmet
            And the event carries no error
            And one given-unmet event is written
            And the test-function-ended event records that the precondition was declared unmet

        Scenario: Framework skip inside a span after the precondition is met
            Given a scenario skips itself through the framework inside a span after the precondition is met
            When the test suite is executed
            Then the span-ended event records that the work threw
            And the event carries the error's message: "A native skip may not be called after given.met()"
            And the test-function-ended event carries the same message

        Scenario: Work that concludes after its test is abandoned
            Given a scenario's span wraps work that exceeds the test's timeout
            And the work concludes after the framework has finished with the test
            When the test suite is executed
            Then the span-ended event records that the work returned
            And the span-ended event follows the execution's test-ended event

        Scenario: Work that never concludes
            Given a scenario's span wraps work that exceeds the test's timeout and never concludes
            When the test suite is executed
            Then the execution record holds the span-started event
            And no span-ended event for that span

    Rule: Events never state a status

        Scenario: Scenario however its test ends
            Given an acceptance test that <ends> is implemented
            When the test suite is executed
            Then no event carries a status

            Examples:
              | ends                |
              | passes              |
              | fails               |
              | fails softly        |
              | is blocked          |
              | is skipped          |
              | exceeds its timeout |

    Rule: Events written before a process dies stay on the record

        Scenario: Process dying during a scenario
            Given a scenario logs an entry after its precondition is met
            And its process dies before the test function ends
            When the test suite is executed
            Then the execution record holds the execution's test-started, given-met and log events
            And no test-function-ended or test-ended event for the execution
