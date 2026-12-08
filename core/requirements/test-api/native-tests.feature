Feature: Test API - Native Tests
    User Story: As a tester, I want each scenario to take everything the framework gives its own tests, so that each scenario has the framework's full power, as a native test would

    Notes:
      - Native options, and the forms of asking for native arguments a framework refuses, are the framework's own. On a runner whose framework offers none of a kind, the scenarios about that kind do not apply, and are skipped there

    Not claimed:
      - Native argument types with no runner's entry point named or with several
      - The types of native options

    Out of scope:
      - What a native argument or a native option does
      - What a hook receives
      - Callback-style test functions, such as Mocha's done callback
      - Native options per example

    Rule: Test functions receive Exempla's helpers among their native arguments

        Scenario: Test function using native arguments
            Given <a test function> uses Exempla's helpers and its native arguments
            When the test suite is executed
            Then Exempla's helpers are available in its first parameter
            And each native argument is available where the framework hands it to a native test's function

            Examples:
                | a test function            |
                | a scenario's test function |
                | an example's test function |

    Rule: Native arguments are typed as the framework types them

        Scenario: Test function type-checked against its runner's entry point
            Given the project's TypeScript configuration names one runner's entry point
            And <a test function> uses its native arguments
            When the test files are type-checked
            Then each native argument has the type the framework gives it on a native test

            Examples:
                | a test function            |
                | a scenario's test function |
                | an example's test function |

    Rule: A scenario's native options reach the framework as given

        Scenario: Scenario registered with a native option
            Given <a scenario> is registered with a native option
            When the test suite is executed
            Then the framework holds the option as given for each of its tests

            Examples:
                | a scenario               |
                | a plain scenario         |
                | a parameterised scenario |

    Rule: Native arguments are asked for by the framework's own rule

        Exempla's helpers are set aside: the framework never reads their names as native arguments.

        Scenario: Native arguments asked for in a form the framework refuses
            Given a test function asks for native arguments in a form the framework refuses on a native test
            When the test suite is executed
            Then the scenario is refused as the framework refuses a native test asking in that form
