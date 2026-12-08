Feature: Run-Scoped Configuration
    User Story: As a tester, I want a central, run-safe place to configure Exempla, so that every result in a run reflects a single, unambiguous configuration

    Notes:
      - Each option's effect is specified with its own feature:
        - specification: binding-validation/requirements-checked-before-any-test-runs.feature
        - tagExpression: tag-filtering.feature
        - executionRecordFile: execution-record/portable-record.feature
        - metadata: execution-record/requirements-snapshot.feature
      - Metadata is checked by the serialiser's strict form. Which values it rejects is specified in utils/serialiser/requirements/values.feature

    Not claimed:
      - Which failure is reported when more than one option is at fault

    Out of scope:
      - Processes other than a test run, such as listing tests, watch mode or an editor integration
      - A run launched from inside a test
      - Programmatic runs

    Rule: A run executes under exactly one configuration

        Scenario: Configuration file evaluated once per run
            Given the configuration file leaves a trace of each evaluation
            When the test suite is executed
            Then the configuration file is evaluated exactly once

    Rule: Configuration is validated when the entry point loads

        Scenario: Invalid option value
            Given the execution record holds a previous run's events
            And an option has an invalid value
            When the test suite is executed
            Then an error is thrown
            And no tests are executed
            And the previous run's events are untouched

        Scenario: Execution record location that cannot be written
            Given the execution record option points to a location that cannot be written
            When the test suite is executed
            Then an error is thrown
            And no tests are executed

        Scenario: Tag expression that is not a string
            Given the tag expression option holds a value that is not a string
            When the test suite is executed
            Then an error is thrown: "Configuration option \"tagExpression\" must be a string [[configuration file]]"
            And no tests are executed

        Scenario: Execution record option that is not a string
            Given the execution record option holds a value that is not a string
            When the test suite is executed
            Then an error is thrown: "Configuration option \"executionRecordFile\" must be a string [[configuration file]]"
            And no tests are executed

        Scenario: Empty execution record path
            Given the execution record option is an empty string
            When the test suite is executed
            Then an error is thrown: "Configuration option \"executionRecordFile\" must not be empty [[configuration file]]"
            And no tests are executed

        Scenario: Specification that is not an object
            Given the specification option holds <a value that is not an object>
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification\" must be an object [[configuration file]]"
            And no tests are executed

            Examples:
                | a value that is not an object |
                | a string                      |
                | an array                      |
                | a null value                  |

        Scenario: Requirements declaration that is not a string
            Given the requirements declaration holds a value that is not a string
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.requirements\" must be a string [[configuration file]]"
            And no tests are executed

        Scenario: Test declaration that is not a string
            Given the test declaration holds a value that is not a string
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.tests\" must be a string [[configuration file]]"
            And no tests are executed

        Scenario: Unknown declaration in the specification
            Given the specification option holds a declaration Exempla does not recognise
            When the test suite is executed
            Then an error is thrown: "Configuration option \"specification.[option]\" is not recognised: valid options are \"requirements\" and \"tests\" [[configuration file]]"
            And no tests are executed

        Scenario: Metadata that is not an object
            Given the metadata option holds <a value that is not an object>
            When the test suite is executed
            Then an error is thrown: "Configuration option \"metadata\" must be an object [[configuration file]]"
            And no tests are executed

            Examples:
                | a value that is not an object |
                | a string                      |
                | an array                      |
                | a null value                  |

        Scenario: Metadata containing an unsupported value
            Given the metadata option contains an unsupported value
            When the test suite is executed
            Then an error is thrown: "Configuration option \"metadata\" must be JSON-serialisable: \"[key]\" is [kind] [[configuration file]]"
            And no tests are executed

        Scenario: Metadata containing a circular structure
            Given the metadata option contains a circular structure
            When the test suite is executed
            Then an error is thrown: "Configuration option \"metadata\" must be JSON-serialisable: [reason] [[configuration file]]"
            And no tests are executed

        Scenario: Unknown option
            Given the configuration holds an option Exempla does not recognise
            When the test suite is executed
            Then an error is thrown: "Configuration option \"[option]\" is not recognised: valid options are \"executionRecordFile\", \"metadata\", \"specification\" and \"tagExpression\" [[configuration file]]"
            And no tests are executed

    Rule: Each run starts a fresh record

        Scenario: Pre-existing execution record
            Given the execution record holds a previous run's events
            When the test suite is executed
            Then the execution record holds only the current run's events

    Rule: A finished run is never joined

        Scenario: Environment inherited from a finished run
            Given the environment holds the variables of a finished run
            When the test suite is executed
            Then the run executes under the configuration file's options
            And the finished run's execution record is untouched
