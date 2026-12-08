Feature: Binding Validation - Requirements Checked Before Any Test Runs
    User Story: As a tester, I want the run to know its whole specification from the start, so that a defect anywhere in it fails the run before any test executes, whether or not a test binds the file

    Notes:
      - The specification option holds the requirements declaration and the test declaration. Its type validation, and the mechanics every option shares, are specified in configuration/run-scoped-configuration.feature
      - A test file in the test set with no feature file at its mirrored path, and binding from a test file outside the test set, are specified in binding-validation/every-test-answers-to-a-requirement.feature
      - A root or a suffix holds none of *, ?, [, {, ( or \, the characters that open glob syntax. A literal parenthesis is refused with them

    Not claimed:
      - Which failure is reported when more than one declaration is at fault

    Rule: Every run declares its specification

        Scenario: Specification omitted
            Given the configuration holds no specification option
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification\" is required [[configuration file]]"
            And no tests are executed

        Scenario: Requirements declaration omitted
            Given the specification option holds no requirements declaration
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.requirements\" is required [[configuration file]]"
            And no tests are executed

        Scenario: Test declaration omitted
            Given the specification option holds no test declaration
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.tests\" is required [[configuration file]]"
            And no tests are executed

        Scenario: Requirements declaration matching no feature file
            Given the requirements declaration names one root and one suffix, and matches no file
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.requirements\" matches no feature file: \"[requirements declaration]\" [[configuration file]]"
            And no tests are executed

        Scenario: Test declaration matching no test file
            Given the test declaration names one root and one suffix, and matches no file
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.tests\" matches no test file: \"[test declaration]\" [[configuration file]]"
            And no tests are executed

        Scenario: Requirements declaration matching no scenario
            Given every feature file the requirements declaration matches declares no scenario
            And no tag expression is configured
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.requirements\" matches no scenario: \"[requirements declaration]\" [[configuration file]]"
            And no tests are executed

    Rule: Declarations name one root and one suffix

        Scenario: Declarations of the root and suffix shape
            Given both declarations name one root and one suffix, with <roots>
            When the test suite is executed
            Then no error is thrown

            Examples:
              | roots                                             |
              | roots of several segments                         |
              | a root both trees share                           |
              | a requirements root outside the working directory |

        Scenario: Requirements declaration of another shape
            Given the requirements declaration is <a malformed declaration>
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.requirements\" must take the shape \"<root>/**/*<suffix>\": \"[requirements declaration]\" [[configuration file]]"
            And no tests are executed

            Examples:
              | a malformed declaration                                            |
              | an empty string                                                    |
              | a glob with no root                                                |
              | a glob rooted at a ./ segment alone                                |
              | a glob with no recursive segment                                   |
              | a glob with a segment between its recursive segment and its suffix |
              | a glob with a segment after its suffix                             |
              | a glob with an empty suffix                                        |
              | a glob with a wildcard in its root                                 |
              | a glob with a single-character wildcard in its root                |
              | a glob with a character class in its root                          |
              | a glob with a brace group in its root                              |
              | a glob with a parenthesis in its root                              |
              | a glob with a backslash in its root                                |
              | a glob with a wildcard in its suffix                               |
              | a glob with a single-character wildcard in its suffix              |
              | a glob with a character class in its suffix                        |
              | a glob with a brace group in its suffix                            |
              | a glob with a parenthesis in its suffix                            |
              | a glob with a backslash in its suffix                              |

        Scenario: Test declaration of another shape
            Given the test declaration is <a malformed declaration>
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.tests\" must take the shape \"<root>/**/*<suffix>\": \"[test declaration]\" [[configuration file]]"
            And no tests are executed

            Examples:
              | a malformed declaration                                            |
              | an empty string                                                    |
              | a glob with no root                                                |
              | a glob rooted at a ./ segment alone                                |
              | a glob with no recursive segment                                   |
              | a glob with a segment between its recursive segment and its suffix |
              | a glob with a segment after its suffix                             |
              | a glob with an empty suffix                                        |
              | a glob with a wildcard in its root                                 |
              | a glob with a single-character wildcard in its root                |
              | a glob with a character class in its root                          |
              | a glob with a brace group in its root                              |
              | a glob with a parenthesis in its root                              |
              | a glob with a backslash in its root                                |
              | a glob with a wildcard in its suffix                               |
              | a glob with a single-character wildcard in its suffix              |
              | a glob with a character class in its suffix                        |
              | a glob with a brace group in its suffix                            |
              | a glob with a parenthesis in its suffix                            |
              | a glob with a backslash in its suffix                              |

    Rule: Every feature file in the requirements set is validated when the run opens

        Scenario: Directory matching the declaration
            Given the requirements declaration matches a directory as well as feature files
            When the test suite is executed
            Then no error is thrown

        Scenario: File differing from the requirements suffix only in case
            Given a file below the requirements root differs from the requirements suffix only in case
            And its content fails to parse
            When the test suite is executed
            Then no error is thrown

        Scenario: Feature file that fails to parse
            Given the execution record holds a previous run's events
            And a feature file in the requirements set has <a defect>
            When the test suite is executed
            Then an error is thrown: "Feature file \"[feature file path]\" could not be parsed"
            And the cause is: "[the parser's error]"
            And no tests are executed
            And the previous run's events are untouched

            Examples:
              | a defect                 |
              | malformed Gherkin syntax |
              | no feature definition    |

        Scenario: Feature name declared in more than one file
            Given two feature files in the requirements set declare the same feature name
            When the test suite is executed
            Then an error is thrown: "Feature \"[feature name]\" is declared in more than one file: [feature file paths]"
            And no tests are executed
