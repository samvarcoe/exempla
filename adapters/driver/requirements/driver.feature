Feature: Driver
    User Story: As a tester, I want a specification to behave and record identically whichever runner executes it, so that one practice and one record serve every project

    Notes:
      - The driver is the part of an adapter through which core registers the specification on the test framework, and reaches the framework while it runs
      - The framework decides which suites and tests it enters, and the state each test ends in. The scenarios claim how the driver delivers each one the framework enters
      - Every scenario holds on every runner variant (harness.feature), and reads verdicts from the runner's evidence (evidence.feature)
      - Soft assertions and expected failures are the runner's own. On a runner that offers none of a kind, the scenarios about that kind do not apply, and are skipped there

    Not claimed:
      - What the framework does with a suite that holds no test
      - Whether the hooks after a failing hook at the same boundary run
      - Whether the test-ended hook runs for a test the framework never runs because a before-each hook failed

    Out of scope:
      - A query for a suite's file or a test's verdict
      - Checking a test's native options
      - Reading what the framework holds against a test once its function has concluded

    Rule: Fixtures reach only the driver their runner's configuration sets

        Scenario: Fixture loaded where no driver is set
            Given a fixture that reads the driver
            And a runner configuration that sets no driver
            When the caller launches a run
            Then the run fails as the fixture loads, before any test is ruled on
            And the failure names the entry point the configuration does not load

    Rule: Driver suites are the framework's own suites

        Scenario: Suite at the top level
            Given a test registered in a suite at the top level
            When the caller launches a run
            Then the evidence holds exactly one verdict for the test
            And the verdict's path names the suite and nothing else

        Scenario: Suite nested inside another
            Given a test registered in a suite nested inside another
            When the caller launches a run
            Then the verdict's path names each enclosing suite, outermost first, and nothing else

    Rule: A collected suite is handed the file it belongs to

        Scenario: Suite callback reading its file
            Given a suite whose callback registers a test under the file it is handed
            When the caller launches a run
            Then the test is registered under the absolute path of the file the suite is in

    Rule: Driver tests are the framework's own tests

        Scenario: Test whose function completes
            Given a registered test whose function completes
            When the caller launches a run
            Then the test is reported as passed

        Scenario: Test whose function throws
            Given a registered test whose function throws an error
            When the caller launches a run
            Then the test is reported as failed
            And the verdict carries the runner's stated reason

        Scenario: Test using its native arguments
            Given a registered test whose function uses the native arguments the framework hands a native test
            When the caller launches a run
            Then the native arguments are available to the function
            And they behave as they do in a native test

    Rule: Argument names are read by the framework's own rule

        A function asks for native arguments where the framework reads them on a native test function. The caller's own names sit beside them in the first parameter, and the driver sets those aside. A framework that prepares no native argument on demand reads no names.

        Scenario: Function asking for native arguments
            Given a function that asks for native arguments beside the caller's own names
            When the caller reads its argument names
            Then they are the names the framework reads from a native test function asking for the same native arguments

        Scenario: Function asking for no native arguments
            Given <a function asking for no native arguments>
            When the caller reads its argument names
            Then there are none

            Examples:
                | a function asking for no native arguments                          |
                | a function destructuring only the caller's names                   |
                | a function taking no parameter                                     |
                | a function with an empty destructuring before the per-test context |

        Scenario: Function asking for native arguments in a form the framework refuses
            Given a function that asks for native arguments in a form the framework refuses on a native test
            When the caller reads its argument names
            Then an error is thrown carrying the reason the framework gives on a native test

    Rule: Tests are handed the native arguments their argument names ask for

        Scenario: Test asking for native arguments its function does not name
            Given a registered test whose argument names ask for native arguments
            And its function does not name them
            When the caller launches a run
            Then the function is handed every native argument the test asks for
            And they behave as they do in a native test asking for them

    Rule: A function called through the driver is handed the caller's helpers among the test's native arguments

        Where the framework hands a native test function a first argument that can take the helpers, they join it. Where it does not, they stand alone in the first parameter.

        Scenario: Function called with the caller's helpers
            Given a registered test whose function calls a function through the driver with the caller's helpers and the test's native arguments
            When the caller launches a run
            Then the caller's helpers are available in the called function's first parameter
            And each native argument is available where the framework hands it to a native test's function
            And the native arguments behave as they do in a native test

    Rule: Native options govern a test as they govern a native test

        A framework that takes no native options is handed none.

        Scenario: Test registered with a native option
            Given a test registered with a native option
            When the caller launches a run
            Then the option governs the test as it governs a native test registered with it

    Rule: Placeholder tests are never run

        Scenario: Placeholder test beside a running test
            Given a placeholder test registered beside a running test
            And a before-each hook registered in their suite
            When the caller launches a run
            Then the evidence holds exactly one verdict for the placeholder test
            And the placeholder test is reported as skipped
            And the running test is reported as passed
            And the before-each hook runs for the running test alone

    Rule: Skipped suites are registered but never entered

        Scenario: Skipped suite beside a running test
            Given a skipped suite whose callback registers a hook at each scope boundary, and no test
            And a test registered beside it
            When the caller launches a run
            Then the skipped suite's callback runs, handed the file it belongs to
            And none of its hooks runs
            And the evidence holds exactly one verdict, for the running test, reported as passed
            And the exit code is zero

    Rule: The test-ended hook runs for each test when the framework is done with its function

        Scenario: Function that throws
            Given a test-ended hook registered in a suite
            And a test whose function throws an error
            When the caller launches a run
            Then the test-ended hook runs after the function concludes

        Scenario: Function the framework cuts short
            Given a test-ended hook registered in a suite
            And a test whose function outlasts the framework's timeout
            When the caller launches a run
            Then the test-ended hook runs
            And the function has not concluded when it does

        Scenario: Tests in nested suites
            Given a test-ended hook registered once in the outermost suite
            And tests in that suite and in suites nested inside it
            When the caller launches a run
            Then the test-ended hook runs once for every test

        Scenario: Placeholder test beside a test-ended hook
            Given a test-ended hook registered beside a placeholder test
            When the caller launches a run
            Then the test-ended hook does not run for the placeholder test

    Rule: The test-ended hook runs before later after-each hooks in its suite

        Scenario: After-each hook registered after the callback
            Given a test-ended hook registered in a suite, then an after-each hook
            And a test whose function completes
            When the caller launches a run
            Then the test-ended hook runs after the function concludes
            And before the after-each hook

        Scenario: After-each hook in a nested suite
            Given a test-ended hook registered in a suite
            And a test in a suite nested inside it that registers an after-each hook
            When the caller launches a run
            Then the after-each hook runs before the test-ended hook

    Rule: The driver reports the failures held against a test since its function started

        The test's function asks while it runs.

        Scenario: Function whose checks all pass
            Given a test whose function completes with every check passing
            When the caller launches a run
            Then the driver reports no held failures as the function completes

        Scenario: Function with a failed soft assertion
            Given a test in whose function a soft assertion fails
            When the caller launches a run
            Then the driver reports the failure's name, message and stack trace straight after the assertion
            And the message is free of terminal formatting

        Scenario: Function with several failed soft assertions
            Given a test in whose function several soft assertions fail
            When the caller launches a run
            Then the driver reports each failure, in the order the assertions failed

        Scenario: Soft assertion failing on an earlier attempt
            Given a test in whose function a soft assertion fails on its first attempt and passes when the framework retries it
            When the caller launches a run
            Then the driver reports the failure on the first attempt
            And it reports no held failures on the retry

        Scenario: Soft assertion failing in a before-each hook
            Given a before-each hook in which a soft assertion fails
            And a test whose function completes with every check passing
            When the caller launches a run
            Then the driver reports no held failures as the function completes

        Scenario: Expected failure whose checks all pass
            Given a test registered as an expected failure whose function completes with every check passing
            When the caller launches a run
            Then the driver reports no held failures as the function completes

    Rule: A skip stops the current test as not run

        Scenario: Test skipped partway through its function
            Given a registered test whose function skips it partway through
            And a running test beside it
            When the caller launches a run
            Then that test is reported as skipped
            And the code after the skip does not run
            And the running test is reported as passed

    Rule: The driver reports the skip the framework holds against a test

        A skip is any call through which the framework skips a test from inside its function. The test's function asks once the call has thrown. On a framework whose skip takes no reason, the scenario about a skip with one does not apply, and is skipped there.

        Scenario: Skip with a reason
            Given a registered test whose function skips it with a reason
            When the caller launches a run
            Then the driver reports the test skipped, with the reason

        Scenario: Skip without a reason
            Given a registered test whose function skips it without a reason
            When the caller launches a run
            Then the driver reports the test skipped, with no reason

        Scenario: Throw other than a skip
            Given a registered test whose function throws an error
            When the caller launches a run
            Then the driver reports no skip

    Rule: A cancelled skip leaves the test's verdict to what its function does next

        Scenario: Skip cancelled before the function throws
            Given a registered test whose function skips it, cancels the skip, then throws an error
            When the caller launches a run
            Then the test is reported as failed
            And the verdict carries the runner's stated reason

    Rule: Every hook execution resolves to the test it serves

        Scenario: Hooks resolving their test
            Given tests at several depths, some sharing a name across suites
            And a before-each hook, a test-ended hook and an after-each hook that each throw unless they resolve to the test they serve
            When the caller launches a run
            Then every test is reported as passed
            And the evidence holds no other verdicts
            And the exit code is zero

