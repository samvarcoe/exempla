Feature: Binding Validation - Every Test Answers to a Requirement
    User Story: As a stakeholder, I want every test matched to a requirement, at every level from the feature file down to the example, so that a passing test always demonstrates a claim in the specification

    Notes:
      - The parser validates each feature file's structure as the requirements set is read (utils/gherkin/requirements/gherkin.feature). So every Examples row has a unique, non-blank name, and a scenario has rows exactly when it has an Examples table
      - Specified elsewhere:
        - declaring the specification, and validating the requirements set as the run opens (binding-validation/requirements-checked-before-any-test-runs.feature)
        - binding a feature file by its mirrored path, in nested and shared-root layouts (test-api/specification-shaped-tests.feature)
        - a second feature() call in one test file (binding-validation/one-test-per-requirement.feature)
        - the record of a validation failure (execution-record/bindings-on-the-record.feature)

    Rule: Test files in the test set need a feature file at their mirrored path

        Scenario: Test file with no feature file at its mirrored path
            Given <a test file> in the test set has no feature file at its mirrored path
            When the test suite is executed
            Then an error is thrown: "Test files need a feature file at their mirrored path: [test file path] needs [feature file path]"
            And no tests are executed

            Examples:
              | a test file                                 |
              | a test file the runner loads                |
              | a test file the runner's selection excludes |
              | a test file that binds no feature file      |

        Scenario: Several test files with no feature file at their mirrored path
            Given several test files in the test set have no feature file at their mirrored path
            When the test suite is executed
            Then an error is thrown: "Test files need a feature file at their mirrored path: [each test file path with the feature file path it needs]"
            And no tests are executed

    Rule: Bindings come only from test files in the test set

        Scenario: Test file in the test set
            Given a test file in the test set binds the feature file at its mirrored path
            When the test suite is executed
            Then no error is thrown

        Scenario: Test declaration carrying a ./ segment
            Given the test declaration carries a ./ segment <at a position>
            And a test file it matches binds the feature file at its mirrored path
            When the test suite is executed
            Then no error is thrown

            Examples:
              | at a position         |
              | leading the pattern   |
              | following a separator |

        Scenario: Test file outside the test set
            Given <a test file the test declaration does not match> binds a feature file in the requirements set
            When the test suite is executed
            Then an error is thrown: "Test file is not in the test set declared by the configuration file: \"[test declaration]\" [[test file path]]"
            And no tests are executed

            Examples:
              | a test file the test declaration does not match         |
              | a test file outside the test root                       |
              | a test file without the test suffix                     |
              | a test file differing from the declaration only in case |

        Scenario: Test file outside the test set binding a path naming no file
            Given a test file outside the test set binds a path naming no file
            When the test suite is executed
            Then an error is thrown: "Test file is not in the test set declared by the configuration file: \"[test declaration]\" [[test file path]]"
            And no tests are executed

        Scenario: Test file outside the test set binding no feature file
            Given the runner loads a test file outside the test set that binds no feature file
            When the test suite is executed
            Then no error is thrown
            And the test file's tests are executed

    Rule: Test files bind only the feature file at their mirrored path

        Scenario: Requirements declaration carrying a ./ segment
            Given the requirements declaration carries a ./ segment <at a position>
            And a test file binds the feature file at its mirrored path
            When the test suite is executed
            Then no error is thrown

            Examples:
              | at a position         |
              | leading the pattern   |
              | following a separator |

        Scenario: Path other than the mirrored path
            Given a test file in the test set binds <a path other than its mirrored path>
            When the test suite is executed
            Then an error is thrown: "feature() should name \"[mirrored path]\" instead of \"[bound path]\" [[test file path]]"
            And no tests are executed

            Examples:
              | a path other than its mirrored path          |
              | another feature file's path                  |
              | a path naming no file                        |
              | a path differing only in case                |
              | a path with a leading ./ segment             |
              | a path carrying the requirements suffix      |
              | a path from the working directory            |
              | an absolute path                             |
              | a path climbing out of the requirements root |

    Rule: A test is matched to the feature file by its scenario name

        Scenario: Implemented scenarios in feature file
            Given <a test> with a name that matches a scenario in the feature file is implemented
            When the test suite is executed
            Then no error is thrown

            Examples:
              | a test                   |
              | a plain scenario         |
              | a parameterised scenario |

        Scenario: Unrecognised scenario names
            Given <a test> with a name that does not exist in the feature file is implemented
            When the test suite is executed
            Then an error is thrown: "Feature: \"[feature name]\" contains tests with no matching scenario in the feature file: [unmatched scenario names] [[test file path]]"

            Examples:
              | a test                   |
              | a plain scenario         |
              | a parameterised scenario |

    Rule: Rules are validated against the feature file

        Scenario: Unrecognised rule name
            Given a rule is registered with a name that does not match any rule in the feature file
            When the test suite is executed
            Then an error is thrown: "Feature: \"[feature name]\" contains rules with no matching rule in the feature file: [unmatched rule names] [[test file path]]"

        Scenario: Unrecognised scenario within a rule
            Given a scenario is registered inside a rule
            And the scenario name does not match any scenario in that rule
            When the test suite is executed
            Then an error is thrown: "Feature: \"[feature name]\" contains tests with no matching scenario in the feature file: [unmatched scenario names] [[test file path]]"

        Scenario: Test registered at wrong level
            Given a scenario is registered at the top level
            And the scenario only exists inside a rule in the feature file
            When the test suite is executed
            Then an error is thrown: "Feature: \"[feature name]\" contains tests with no matching scenario in the feature file: [unmatched scenario names] [[test file path]]"

        Scenario: Rule registered inside another rule
            Given a rule is registered inside another rule's callback
            When the test suite is executed
            Then an error is thrown: "Rule \"[rule name]\" is registered inside another rule [[test file path]]"

    Rule: A parameterised scenario defines at least one uniquely named example

        Scenario: No examples provided
            Given a parameterised scenario with no examples is implemented
            When the test suite is executed
            Then an error is thrown: "Parameterised scenario \"[scenario name]\" has no examples [[test file path]]"

    Rule: Each example matches a row in its Examples table

        Scenario: Examples with matching rows
            Given every example matches a row in the scenario's Examples table
            When the test suite is executed
            Then no error is thrown

        Scenario: Example without a matching row
            Given an example with <an unmatchable name> does not match any row in the scenario's Examples table
            When the test suite is executed
            Then an error is thrown: "Parameterised scenario \"[scenario name]\" has examples with no matching row in the Examples table: [unmatched example names] [[test file path]]"

            Examples:
              | an unmatchable name    |
              | a misspelled name      |
              | an empty name          |
              | a whitespace-only name |

    Rule: A scenario's Examples rows determine its implementation form

        Scenario: Plain implementation of a scenario with Examples rows
            Given a scenario with Examples rows is implemented with a plain scenario call
            When the test suite is executed
            Then an error is thrown: "Scenario \"[scenario name]\" has Examples rows and must be implemented with scenario.each() [[test file path]]"

        Scenario: Parameterised implementation of a scenario without Examples rows
            Given a scenario without an Examples table is implemented as a parameterised scenario
            When the test suite is executed
            Then an error is thrown: "Parameterised scenario \"[scenario name]\" has no Examples rows in the feature file [[test file path]]"
