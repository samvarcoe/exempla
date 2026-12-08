Feature: Acceptance Report - One Answer per Scenario
    User Story: As a tester, I want one answer per scenario whatever the run did to it, so that retries, repeated runs and dying processes never hide a result or invent one

    Notes:
      - An execution's status is read from what its test function did, never from the runner's verdict for the test
      - The statuses of a scenario with no execution are specified in every-scenario-accounted-for.feature, and those of the entries above a scenario in one-answer-for-the-specification.feature
      - Soft assertions are the runner's own. On a runner that offers none, the scenarios about them do not apply, and are skipped there
      - On a runner whose skip takes no reason, the scenario about a skip with one does not apply, and is skipped there
      - How a failed soft assertion counts, other than before the precondition is resolved, and how an expected failure reads, are specified in test-api/every-check-counts.feature

    Not claimed:
      - Mixes of executions no retry produces, such as two passing executions, two skipped ones, a skipped execution beside a passing one, or a record that stops in one execution of several

    Out of scope:
      - Acting on a status

    Rule: Each execution's status comes from its own events

        Scenario: Passing scenario
            Given a passing acceptance test is implemented
            When the acceptance report is produced
            Then the execution entry's status is passed
            And the scenario entry's status is passed
            And the execution entry carries no error and no reason

        Scenario: Failing scenario
            Given a failing acceptance test is implemented
            When the acceptance report is produced
            Then the execution entry's status is failed
            And the scenario entry's status is failed
            And the execution entry carries the error's name, message and stack trace
            And the execution entry carries no reason

        Scenario: Setup throwing before the precondition is met
            Given an acceptance test whose setup throws an Error before the precondition is met
            When the acceptance report is produced
            Then the execution entry's status is blocked
            And the scenario entry's status is blocked
            And the execution entry carries the error's name, message and stack trace
            And the execution entry carries no reason

        Scenario: Soft assertion failing before the precondition is met
            Given an acceptance test in which a soft assertion fails before the precondition is met
            When the acceptance report is produced
            Then the execution entry's status is blocked
            And the scenario entry's status is blocked
            And the execution entry carries the failure's name, message and stack trace
            And the execution entry carries no reason

        Scenario: Soft assertion failing before the precondition is declared unmet
            Given an acceptance test in which a soft assertion fails before the precondition is declared unmet
            When the acceptance report is produced
            Then the execution entry's status is blocked
            And the scenario entry's status is blocked
            And the execution entry carries the failure's name, message and stack trace
            And the execution entry carries no reason

        Scenario: Precondition declared unmet
            Given an acceptance test that declares its precondition unmet
            When the acceptance report is produced
            Then the execution entry's status is skipped
            And the scenario entry's status is skipped
            And the execution entry carries the stated reason
            And the execution entry carries no error

        Scenario: Framework skip with a reason before the precondition is met
            Given an acceptance test that skips itself through the framework with a reason before the precondition is met
            When the acceptance report is produced
            Then the execution entry's status is skipped
            And the scenario entry's status is skipped
            And the execution entry carries the reason
            And the execution entry carries no error

        Scenario: Framework skip without a reason before the precondition is met
            Given an acceptance test that skips itself through the framework without a reason before the precondition is met
            When the acceptance report is produced
            Then the execution entry's status is skipped
            And the scenario entry's status is skipped
            And the execution entry carries the reason: "native skip called during test -- use given.unmet(reason) if you would like to annotate skipped tests"
            And the execution entry carries no error

        Scenario: Framework skip after the precondition is met
            Given an acceptance test that skips itself through the framework after the precondition is met
            When the acceptance report is produced
            Then the execution entry's status is failed
            And the scenario entry's status is failed
            And the execution entry carries the error's message: "A native skip may not be called after given.met()"
            And the execution entry carries no reason

        Scenario: Scenario exceeding its timeout
            Given an acceptance test that exceeds its timeout
            When the acceptance report is produced
            Then the execution entry's status is inconclusive
            And the scenario entry's status is inconclusive
            And the execution entry carries no error and no reason

        Scenario: Process dying during the scenario
            Given an acceptance test whose process dies while it runs
            And the test logged an entry before the death
            When the acceptance report is produced
            Then the execution entry's status is inconclusive
            And the scenario entry's status is inconclusive
            And the execution entry's logs hold the entry

        Scenario: After-each hook that throws
            Given an after-each hook that throws is registered
            And a passing acceptance test is implemented
            When the acceptance report is produced
            Then the execution entry's status is passed
            And the scenario entry's status is passed
            And the execution entry carries no error

    Rule: A scenario's or example's status is the agreement of its executions

        Scenario: Every execution ending the same way
            Given the framework executes a scenario more than once
            And every execution <ends the same way>
            When the acceptance report is produced
            Then the scenario entry holds one execution entry per execution
            And the scenario entry's status is the status its executions share

            Examples:
              | ends the same way   |
              | fails               |
              | exceeds its timeout |

        Scenario: Executions disagreeing
            Given the framework executes a scenario more than once
            And <executions end differently>
            When the acceptance report is produced
            Then the scenario entry holds one execution entry per execution
            And the scenario entry's status is unstable

            Examples:
              | executions end differently                           |
              | one execution fails and another passes               |
              | one execution exceeds its timeout and another passes |
              | one execution is blocked and another passes          |
              | one execution exceeds its timeout and another fails  |
              | one execution fails and another is blocked           |

        Scenario: Skipped execution beside another
            Given the framework executes a scenario more than once
            And one execution is skipped and another <does not skip>
            When the acceptance report is produced
            Then the scenario entry holds one execution entry per execution
            And the scenario entry's status is the other execution's status

            Examples:
              | does not skip       |
              | fails               |
              | exceeds its timeout |

        Scenario: Example executed more than once
            Given the framework executes an example of a parameterised scenario more than once
            And one execution fails and another passes
            When the acceptance report is produced
            Then the example entry holds one execution entry per execution
            And the example entry's status is unstable
