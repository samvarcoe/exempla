Feature: Evidence
    User Story: As a contributor, I want what each runner reports of its run, in one vocabulary, so that Exempla's claims about registration and execution are checked against the runner rather than against itself

    Notes:
      - Each runner's reporter writes the runner's verdicts as evidence, in one vocabulary across runners
      - Every scenario holds on every runner variant (harness.feature)
      - A run the runner did not conclude, and an error the runner reports outside any test, such as a test file that throws as it loads, are specified in harness.feature
      - On a runner whose skip takes no reason, the scenario about a skip with one does not apply, and is skipped there

    Not claimed:
      - Whether, and in what state, the runner reports a test the framework never runs because a hook failed
      - The reason for a test that throws a value with no message

    Out of scope:
      - A test's timing and output

    Rule: Every test the runner reports appears in the evidence exactly once

        Scenario: Test at any depth
            Given a test registered <at a position in the suite tree>
            When the caller launches a run
            Then the evidence holds exactly one verdict for the test
            And the evidence holds no other verdicts
            And the verdict carries the test's name
            And the verdict's path names each enclosing suite, outermost first, and nothing else

            Examples:
                | at a position in the suite tree    |
                | outside any suite                  |
                | directly under the top-level suite |
                | inside a nested suite              |
                | inside a doubly nested suite       |

        Scenario: Tests spread across several files
            Given several test files, each registering several tests
            When the caller launches a run
            Then the evidence holds exactly one verdict for every test in every file
            And the evidence holds no other verdicts

        Scenario: Tests sharing a name in different suites
            Given tests registered with the same name in different suites
            When the caller launches a run
            Then the evidence holds one verdict per test
            And the evidence holds no other verdicts
            And each verdict's path places it in its own suite

    Rule: Verdicts report the state the runner assigned

        Scenario: Test whose function completes
            Given a registered test whose function completes
            When the caller launches a run
            Then the test is reported as passed
            And the verdict carries no reason

        Scenario: Test whose function throws
            Given a registered test whose function throws an error
            When the caller launches a run
            Then the test is reported as failed
            And the verdict carries the runner's stated reason, free of console styling

        Scenario: Test whose function throws a value with no message
            Given a registered test whose function throws a value that has no message
            When the caller launches a run
            Then the test is reported as failed

    Rule: Skipped tests are reported as skipped

        Scenario: Skipped test
            Given a registered test <that is skipped>
            When the caller launches a run
            Then the evidence holds exactly one verdict for the test
            And the evidence holds no other verdicts
            And the test is reported as skipped

            Examples:
                | that is skipped                                |
                | declared skipped                               |
                | that skips itself partway through its function |

        Scenario: Test that skips itself with a reason
            Given a registered test that skips itself partway through its function, with a reason
            When the caller launches a run
            Then the test is reported as skipped
            And the verdict carries the runner's stated reason

    Rule: Hooks leave no verdicts of their own

        Scenario: Run whose test files register hooks
            Given a test file registering every hook type around its tests
            When the caller launches a run
            Then the evidence holds exactly one verdict per test
            And the evidence holds no other verdicts

        Scenario: Suite whose hook fails before its tests
            Given a suite holding several tests, whose hook fails before them
            When the caller launches a run
            Then the evidence accounts for every test outside the failing suite
            And the evidence holds at most one verdict for each test in the failing suite
            And the evidence holds no other verdicts
