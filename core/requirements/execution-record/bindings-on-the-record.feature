Feature: Execution Record - Bindings on the Record
    User Story: As a tester, I want each test file's binding on the record, so that the record shows which scenarios had a test, and why a file that failed to bind never ran, without the console

    Notes:
      - The binding event records which scenarios a test file binds, and the validation failure, if any. The validation itself is specified in binding-validation/
      - Specified elsewhere:
        - the requirements the run was checked against (execution-record/requirements-snapshot.feature)
        - how the report reads the bound and unimplemented sets (acceptance-report/)

    Rule: Every test file the framework collects writes a binding event

        Scenario: All top-level scenarios implemented
            Given every top-level scenario of a feature is implemented
            When the test suite is executed
            Then the execution record holds a binding event at the feature's coordinates, every copy stating the same facts
            And the bound set holds each scenario with no rule and no example
            And the unimplemented set is empty
            And the event carries no failure

        Scenario: All scenarios under a rule implemented
            Given every scenario under a rule is implemented
            When the test suite is executed
            Then the bound set holds each scenario with the rule's name

        Scenario: Fully implemented parameterised scenario
            Given a parameterised scenario is implemented with an example for every Examples row
            When the test suite is executed
            Then the bound set holds one entry per example, each carrying the example's name

        Scenario: No scenario implemented
            Given a feature file is bound by a test file that implements none of its scenarios
            When the test suite is executed
            Then the execution record holds a binding event at the feature's coordinates, every copy stating the same facts
            And the bound set is empty
            And the unimplemented set holds every scenario

        Scenario: Scenario with no matching test
            Given a feature contains a scenario with no matching test
            When the test suite is executed
            Then the unimplemented set holds the scenario
            And the bound set does not

        Scenario: Rule with no matching rule call
            Given a feature contains a rule with no matching rule call in the test file
            When the test suite is executed
            Then the unimplemented set holds each of the rule's scenarios with the rule's name

        Scenario: Partially implemented parameterised scenario
            Given a parameterised scenario's examples cover only some of its Examples rows
            When the test suite is executed
            Then the bound set holds each covered row
            And the unimplemented set holds each uncovered row

    Rule: Validation failures are recorded under the feature file their test file mirrors

        Scenario: Validation failure in a test file
            Given a test file declares <a validation failure>
            When the test suite is executed
            Then the binding event carries the failure's name, message and stack trace
            And the bound and unimplemented sets are empty
            And no test-started event is written

            Examples:
              | a validation failure                                    |
              | a test with no matching scenario                        |
              | a test in a rule with no matching scenario              |
              | two tests with the same name                            |
              | a parameterised scenario with no examples               |
              | a parameterised scenario with duplicate example names   |
              | an example matching no Examples row                     |
              | a plain implementation of a scenario with Examples rows |

        Scenario: Path other than the mirrored path
            Given a test file in the test set binds <a path other than its mirrored path>
            When the test suite is executed
            Then the binding event at the coordinates of the feature file the test file mirrors carries the failure's name, message and stack trace
            And the bound and unimplemented sets are empty
            And no binding event is written at any other feature's coordinates
            And no test-started event is written

            Examples:
              | a path other than its mirrored path     |
              | another feature file's path             |
              | a path naming no file                   |
              | a path carrying the requirements suffix |

        Scenario: Second feature() call
            Given a test file binds the feature file at its mirrored path
            And the test file calls feature() again with <a path>
            When the test suite is executed
            Then every binding event at the coordinates of the feature file the test file mirrors carries the failure's name, message and stack trace
            And the bound and unimplemented sets are empty
            And no binding event is written at any other feature's coordinates
            And no test-started event is written

            Examples:
              | a path                      |
              | its mirrored path           |
              | another feature file's path |

        Scenario: Validation failure in a file the tag expression excludes whole
            Given every scenario in a feature is excluded by the tag expression
            And a test with a name that does not exist in the feature file is implemented
            When the test suite is executed
            Then the binding event carries the failure's name, message and stack trace

    Rule: Test files outside the test set leave no event

        Scenario: Test file outside the test set
            Given a test file outside the test set binds a feature file in the requirements set
            When the test suite is executed
            Then no binding event is written

    Rule: The tag filter shapes the sets, never the event

        Scenario: Implemented scenario excluded by the tag expression
            Given a feature contains an implemented scenario that is excluded by the tag expression
            When the test suite is executed
            Then the scenario appears in neither set
            And no event of any kind carries the scenario's coordinates

        Scenario: Unimplemented scenario excluded by the tag expression
            Given a feature contains an unimplemented scenario that is excluded by the tag expression
            When the test suite is executed
            Then the scenario appears in neither set
            And no event of any kind carries the scenario's coordinates

        Scenario: File with every scenario excluded by the tag expression
            Given every scenario in a feature is excluded by the tag expression
            When the test suite is executed
            Then the execution record holds a binding event for the feature
            And the bound and unimplemented sets are empty
