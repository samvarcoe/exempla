Feature: Harness
    User Story: As a contributor, I want to run test files on a named runner from one call and read one shape back, so that the suites stay runner agnostic and a new runner changes none of them

    Notes:
      - runTests launches the runner variant its environment names, in a project, over the test files to run. It returns the runner's exit code, its evidence and the tracepoints the run's fixtures recorded
      - Inside the run, the harness serves the fixtures: it records their tracepoints, registers their hooks on the launched runner, names their tests and supplies a native option
      - Every scenario holds on every runner variant, and launches with a variant named unless it states otherwise
      - What the evidence holds is specified in evidence.feature

    Not claimed:
      - A run naming test files in a project whose configuration selects its own
      - The order between tracepoints that different tests recorded
      - An error thrown after its test finished
      - What the error reports for a file that throws a value with no message

    Out of scope:
      - Console output
      - A run timeout

    Rule: The project's configuration governs the run

        Scenario: Configuration selecting the run's files
            Given a project whose configuration selects test files
            When the caller launches a run naming no test files
            Then the evidence accounts for every test the configuration selects
            And the evidence holds no other verdicts

        Scenario: Configuration loading a setup file
            Given a project whose configuration loads a setup file
            When the caller launches a run
            Then the run's tests observe what the setup file established

        Scenario: Configuration setting a run option
            Given a project whose configuration sets a retry
            And a test file with a test that fails once and then passes
            When the caller launches a run
            Then the test is reported as passed

        Scenario: Paths relative to the project
            Given test files whose tests resolve paths against the working directory
            When the caller launches a run
            Then the run's tests observe the project as the working directory

    Rule: A run executes on the variant the launch's environment names

        Scenario: Variant named by the caller's environment
            Given the caller's environment names a variant
            When the caller launches a run
            Then the run's tests execute on the runner the variant names
            And the run's tests execute in the execution mode the variant names
            And the run's tests read the variant from their environment

        Scenario: Project whose configuration contradicts the execution mode
            Given a project whose configuration contradicts the variant's execution mode on every setting the mode decides
            When the caller launches a run
            Then the run's tests execute in the execution mode the variant names

        Scenario: Variant named in the environment given to runTests
            Given the caller's environment names a variant
            When the caller launches a run naming a variant in the environment given to runTests
            Then the run's tests execute on the runner that environment names
            And the run's tests execute in the execution mode that environment names
            And the run's tests read that variant from their environment

    Rule: What the harness is given reaches the run

        Scenario: Run naming several test files
            Given a project configured to have its test files named
            And other test files in the project
            When the caller launches a run naming several test files
            Then the evidence accounts for every test in every named file
            And the evidence holds no other verdicts

        Scenario: Run with environment variables
            Given test files whose tests read the environment
            When the caller launches a run with environment variables
            Then the supplied variables are visible to the run's tests

    Rule: A run executes the hooks its test files register

        Scenario: Hooks at every scope
            Given a test file registering every hook type at the top level and in a nested suite
            When the caller launches a run
            Then each hook runs at its point in the lifecycle, at its scope

    Rule: Hooks registered through the harness are the launched runner's own hooks

        Scenario: Hooks registered through the harness at every scope
            Given a test file registering every hook type through the harness, at the top level and in a nested suite
            When the caller launches a run
            Then each hook runs at its point in the lifecycle, at its scope
            And each per-test hook is handed the framework's per-test context

    Rule: The harness names the test a test function serves

        Scenario: Test functions reading their test's name
            Given tests at several depths
            And each test's function throws unless the harness names the test it serves
            When the caller launches a run
            Then every test is reported as passed
            And the evidence holds no other verdicts

    Rule: The harness supplies a native option the running framework governs tests by

        Scenario: Test registered with the supplied native option
            Given a test registered with the native option the harness supplies
            When the caller launches a run
            Then the test's verdict differs from the verdict it reaches without the option

        Scenario: Runner whose framework takes no native options
            Given a test that throws if the harness supplies a native option
            When the caller launches a run on a runner whose framework takes no native options
            Then the test is reported as passed

    Rule: runTests returns what the run produced

        Scenario: Run whose tests all pass
            Given test files whose tests all pass
            When the caller launches a run
            Then the exit code is zero
            And every test is reported as passed
            And no tracepoints are returned

        Scenario: Run containing a failing test
            Given test files containing a failing test
            When the caller launches a run
            Then the exit code is non-zero
            And the failing test is reported as failed
            And every other test is reported as passed

        Scenario: Test files recording tracepoints
            Given several test files whose hooks and tests record tracepoints
            When the caller launches a run
            Then every tracepoint the files recorded is returned
            And the tracepoints recorded for each test are in the order they were recorded
            And no other tracepoints are returned

    Rule: A tracepoint is recorded only in a run the harness launched

        Scenario: Tracepoint recorded outside a launched run
            When a fixture records a tracepoint in a process the harness did not launch
            Then an error is thrown: "Tracepoint recorded outside a run the harness launched: [tracepoint]"

    Rule: runTests throws if the run fails outside its tests

        Scenario: Environment naming no variant
            Given the environment the launch carries holds <an unusable variant name>
            When the caller launches a run
            Then an error is thrown: "<refusal>"
            And no test runs

            Examples:
                | an unusable variant name                    | refusal                                                              |
                | no runner                                   | VARIANT_RUNNER is not set (runners: [runners])                       |
                | no execution mode                           | VARIANT_MODE is not set (available modes for [runner]: [modes])      |
                | a runner matching none                      | VARIANT_RUNNER names no runner: "[name]" (runners: [runners])        |
                | an execution mode the runner does not offer | "[name]" is not a valid mode for [runner] (available modes: [modes]) |

        Scenario: Project that does not exist
            When the caller launches a run in a project directory that does not exist
            Then an error is thrown: "Project does not exist: [project]"

        Scenario: Project without configuration in the form a consumer writes
            Given an existing project directory holding <no configuration in the form a consumer writes>
            When the caller launches a run
            Then an error is thrown: "No [runner] configuration found in project: [project]"

            Examples:
                | no configuration in the form a consumer writes        |
                | no configuration at all                               |
                | configuration only in another form its runner accepts |

        Scenario: Test file that does not exist
            When the caller launches a run naming a test file that does not exist
            Then an error is thrown: "Test file does not exist: [file]"

        Scenario: Test file that throws as it loads
            Given a test file that throws <at a point in its loading>
            When the caller launches a run
            Then an error is thrown
            And the error reports the file's error

            Examples:
                | at a point in its loading       |
                | at the top level                |
                | in a suite callback as it registers |

        Scenario: Test file that throws a value with no message as it loads
            Given a test file that throws a value that has no message as it loads
            When the caller launches a run
            Then an error is thrown

        Scenario: Run with no test files
            Given a project whose configuration selects no test files
            When the caller launches a run naming no test files
            Then an error is thrown: "No test files found"

        Scenario: Runner process killed by a signal
            Given a test file whose test kills its own process with a signal
            When the caller launches a run
            Then an error is thrown: "Run killed by signal: [signal]"

        Scenario: Tracepoints recorded before the run failed
            Given a test file that records a tracepoint and then <fails the run>
            When the caller launches a run
            Then an error is thrown
            And the error carries the tracepoint the file recorded, and no other

            Examples:
                | fails the run                       |
                | throws as it loads                  |
                | kills its own process with a signal |

    Rule: One run cannot affect the result of another

        Scenario: Run following one launched with environment variables
            Given the caller holds an environment variable
            And a completed run launched with that variable overridden and a further variable set
            When the caller launches a further run
            Then the further variable is not visible to the run's tests
            And the overridden variable holds the caller's own value

        Scenario: Run following a completed run
            Given a completed run whose tests passed, failed and were skipped, and whose fixtures recorded tracepoints
            When the caller launches a further run of other test files
            Then the evidence accounts for every test in the further run's files
            And the evidence holds no other verdicts
            And only the tracepoints the further run's files recorded are returned
            And the exit code is the further run's own
