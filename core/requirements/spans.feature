Feature: Spans
    User Story: As a tester, I want to name a piece of work wherever it runs, so that its timing, logs and failure are on the record and I can trace what happened in a run, around and within its tests

    Notes:
      - A span names a piece of work: span(label, work) runs it and puts it on the record
      - Specified elsewhere:
        - a span's events and how its work ended (execution-record/complete-record.feature)
        - the scope a span and its logs belong to (execution-record/every-fact-in-its-scope.feature)
        - how the report presents a span (acceptance-report/every-diagnostic-in-its-entry.feature), and its interval (acceptance-report/requirements-view.feature)

    Not claimed:
      - A span called after its scope has ended

    Rule: A span returns what its work returns

        Scenario: Synchronous work
            Given a scenario's span wraps synchronous work that returns a value
            When the test suite is executed
            Then the span returns the value synchronously

        Scenario: Asynchronous work
            Given a scenario's span wraps asynchronous work that resolves to a value
            When the test suite is executed
            Then the span returns a promise
            And the promise resolves to the value once the work settles

    Rule: A span rethrows its work's error untouched

        Scenario: Synchronous work that throws
            Given a scenario's span wraps synchronous work that throws
            When the test suite is executed
            Then the span throws synchronously
            And the thrown value is the one the work threw

        Scenario: Asynchronous work that rejects
            Given a scenario's span wraps asynchronous work that rejects
            When the test suite is executed
            Then the span returns a promise that rejects
            And the rejection value is the one the work rejected with

    Rule: A span leaves the result of its work unchanged

        Scenario: Work wrapped in a span
            Given a test suite in which <a piece of work> is wrapped in a span
            When the test suite is executed
            Then the test results are identical to those of the same test suite without the span
            And every scenario's status in the acceptance report is the one it reads without the span

            Examples:
              | a piece of work                                             |
              | a test's work that completes                                |
              | a test's work that throws after the precondition is met     |
              | a test's work that throws before the precondition is met    |
              | a test's synchronous work that throws, its span not awaited |
              | a test's work that declares the precondition unmet          |
              | a test's work that exceeds the test's timeout               |
              | a setup hook's work that throws                             |
              | a teardown hook's work that throws                          |

    Rule: Span labels are non-empty strings

        Scenario: Invalid label
            Given a scenario calls its span with <an invalid label>
            When the test suite is executed
            Then the test fails
            And the failure message is: "A span's label must be a non-empty string, received: [label]"
            And the work does not run
            And no span event is written

            Examples:
              | an invalid label             |
              | an empty string              |
              | whitespace only              |
              | a value that is not a string |

    Rule: Spans are refused while a feature or rule callback registers

        Scenario: Span called during registration
            Given a span is called in a <element> callback as it registers
            When the test suite is executed
            Then an error is thrown: "span(\"[label]\") was called while the <element> callback registers: call it in a hook or a test [[test file path]]"
            And the work does not run

            Examples:
              | element   |
              | feature   |
              | rule      |
