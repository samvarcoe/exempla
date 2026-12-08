Feature: Execution Record - Every Fact in Its Scope
    User Story: As a tester, I want every fact on the record attributed to where it happened, so that each event and log reads with the execution, span, scope or run it belongs to

    Notes:
      - Which logging scopes Exempla opens is claimed here. The logger's own claims are in utils/logger/requirements/
      - Which span a log event carries is claimed here
      - Specified elsewhere:
        - what span() does with the work it wraps (spans.feature)
        - the envelope every event carries (execution-record/portable-record.feature)
        - console mirroring (utils/logger/requirements/)
        - how the report places each fact (acceptance-report/)

    Not claimed:
      - A scenario the framework executes again other than to retry it, as with a repeat or once per browser
      - Which scenarios the framework runs after an after-each hook fails

    Rule: Events carry the id of the execution they belong to

        Scenario: Scenario under a rule
            Given a scenario is implemented inside a rule
            When the test suite is executed
            Then every event of the execution carries the rule's name in its coordinates

        Scenario: Parameterised scenario
            Given a parameterised scenario with multiple examples is implemented
            When the test suite is executed
            Then each example's execution carries the example's name in its coordinates
            And each example's execution carries a distinct execution id

        Scenario: Same scenario name across features
            Given two features each contain a scenario with the same name
            When the test suite is executed
            Then each execution carries its own feature's name in its coordinates
            And the two executions carry distinct execution ids

        Scenario: Scenario executed again by the framework
            Given an acceptance test that fails on its first execution and passes when the framework executes it again
            When the test suite is executed
            Then the execution record holds two executions at the scenario's coordinates
            And the two executions carry distinct execution ids
            And the first execution's test-function-ended event records that the test function threw
            And the second execution's test-function-ended event records that the test function returned
            And each execution's log events carry that execution's id

    Rule: Spans attach to the scope whose callback handed them out

        Scenario: Feature's span in a before-all hook
            Given a feature's span wraps work in a before-all hook
            When the test suite is executed
            Then the span's events carry the feature's coordinates
            And neither event carries an execution id

        Scenario: Rule's span in a before-all hook
            Given a rule's span wraps work in a before-all hook in the rule
            When the test suite is executed
            Then the span's events carry the rule's coordinates
            And neither event carries an execution id

        Scenario: Feature's span in a before-each hook
            Given a feature's span wraps work in a before-each hook
            When the test suite is executed
            Then each span's events carry the feature's coordinates
            And none of the events carries an execution id

        Scenario: Example's span
            Given an example of a parameterised scenario wraps work in a span
            When the test suite is executed
            Then the span's events carry the example's name in their coordinates
            And the span's events carry the example's execution id

        Scenario: Feature's span called in a test
            Given a scenario under a rule wraps work in the feature's span
            When the test suite is executed
            Then the span's events carry the feature's coordinates
            And neither event carries an execution id

        Scenario: Rule's span called in a test
            Given a scenario under a rule wraps work in the rule's span
            When the test suite is executed
            Then the span's events carry the rule's coordinates
            And neither event carries an execution id

    Rule: A span's children are the spans its work is handed

        Scenario: Nested span
            Given a scenario's span hands a child span to its work
            When the test suite is executed
            Then the child's span-started event names the parent's span id
            And the child's events carry the scenario's coordinates and execution id

        Scenario: Child of a feature's span called in a test
            Given a scenario wraps work in the feature's span
            And that span hands a child span to its work
            When the test suite is executed
            Then the child's span-started event names the parent's span id
            And the child's events carry the feature's coordinates
            And neither of the child's events carries an execution id

        Scenario: Scope's span called while another span is open
            Given a scenario under a rule wraps work in a span
            And that work wraps further work in the rule's span
            When the test suite is executed
            Then the rule's span-started event names no parent span
            And the rule's span events carry the rule's coordinates

    Rule: Hooks are on the record only through their spans

        Scenario: Failing setup hook
            Given a feature has <a setup hook> that fails
            When the test suite is executed
            Then the execution record holds no test-started event for any of the feature's scenarios
            And no test-ended event for any of the feature's scenarios
            And no event records the hook or its failure

            Examples:
              | a setup hook       |
              | a before-all hook  |
              | a before-each hook |

        Scenario: Failing teardown hook
            Given a feature has <a teardown hook> that fails
            When the test suite is executed
            Then the execution of every scenario the framework ran before the hook failed is on the record
            And no event records the hook or its failure

            Examples:
              | a teardown hook    |
              | an after-all hook  |
              | an after-each hook |

    Rule: Log calls are attributed to the execution they run in

        Scenario: Entry logged in a test
            Given a scenario logs an entry
            When the test suite is executed
            Then the execution record holds a log event carrying the entry's level and message
            And the event carries the scenario's coordinates and execution id

        Scenario: Entry logged with structured detail
            Given a scenario logs an entry with structured detail
            When the test suite is executed
            Then the log event carries the entry's detail

        Scenario: Entry logged in a test under a rule
            Given a scenario under a rule logs an entry
            When the test suite is executed
            Then the log event carries the rule's name in its coordinates

        Scenario: Entry logged in an example
            Given an example of a parameterised scenario logs an entry
            When the test suite is executed
            Then the log event carries the example's name in its coordinates
            And the event carries the example's execution id

    Rule: Log calls inside an open span carry the span's id

        Scenario: Entry logged in a test's span
            Given a scenario logs an entry inside a span
            When the test suite is executed
            Then the log event carries the span's id
            And the event carries the scenario's coordinates and execution id

        Scenario: Entry logged in a feature's span
            Given a feature's span in a before-all hook wraps work that logs an entry
            When the test suite is executed
            Then the log event carries the span's id
            And the event carries the feature's coordinates
            And the event carries no execution id

        Scenario: Entry logged in a nested span
            Given a scenario's span hands a child span to its work
            And the child's work logs an entry
            When the test suite is executed
            Then the log event carries the child's span id

        Scenario: Entry logged after a span concludes
            Given a scenario logs an entry after its span concludes
            When the test suite is executed
            Then the log event carries no span id
            And the event carries the scenario's coordinates and execution id

    Rule: Log calls outside any execution or span are attributed to the run

        Scenario: Entry logged in a hook
            Given a feature has <a hook> that logs an entry
            When the test suite is executed
            Then the log event's coordinates are all null
            And the event carries no execution id

            Examples:
              | a hook             |
              | a before-all hook  |
              | a before-each hook |

        Scenario: Entry logged while no feature is executing
            Given an entry is logged while no feature, rule, or scenario is executing
            When the test suite is executed
            Then the log event's coordinates are all null
            And the event carries no execution id
