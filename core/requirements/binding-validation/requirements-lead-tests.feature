Feature: Binding Validation - Requirements Lead Tests
    User Story: As a stakeholder, I want a requirement with no test yet to be permitted, so that requirements can be agreed ahead of the tests that check them, without failing the run

    Notes:
      - A scenario or Examples row with no test shows in the run (test-api/scenarios-without-a-test.feature), on the record (execution-record/bindings-on-the-record.feature) and in the report (acceptance-report/every-scenario-accounted-for.feature)
      - A feature file with no test file is on the record (execution-record/requirements-snapshot.feature) and in the report (acceptance-report/every-scenario-accounted-for.feature)

    Rule: A test is matched to the feature file by its scenario name

        Scenario: Unimplemented scenarios in feature file
            Given there are scenarios in the feature files that are not implemented
            When the test suite is executed
            Then no error is thrown

    Rule: Each example matches a row in its Examples table

        Scenario: Row without a matching example
            Given a row in the scenario's Examples table does not match any example
            When the test suite is executed
            Then no error is thrown

    Rule: Every feature file in the requirements set is validated when the run opens

        Scenario: Feature file with no test file
            Given the requirements set holds a well-formed feature file with no test file
            When the test suite is executed
            Then no error is thrown
