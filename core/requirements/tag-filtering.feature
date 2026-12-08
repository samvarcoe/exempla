Feature: Tag Filtering
    User Story: As a tester, I want to be able to use tag expressions so that I can control which tests are executed based on the tags that are applied in the feature files

    Notes:
      - Tag expression syntax reference: https://cucumber.io/docs/cucumber/api/#tag-expressions
      - Which scenarios an expression selects, through tag inheritance and combination, is specified in utils/gherkin/requirements/gherkin.feature. This feature claims the run honours that selection
      - Specified elsewhere:
        - registering placeholder tests for scenarios with no test (test-api/scenarios-without-a-test.feature)
        - the snapshot the expression shapes (execution-record/requirements-snapshot.feature)
        - the binding event's sets, and the absence of any event for an excluded scenario (execution-record/bindings-on-the-record.feature)

    Scenario: No tag expression configured
        Given no tag expression is configured
        And the scenario has tags
        When the test suite is executed
        Then the scenario is run

    Scenario: Scenario matching the tag expression
        Given the configured tag expression matches the scenario
        When the test suite is executed
        Then the scenario is run

    Scenario: Scenario not matching the tag expression
        Given the configured tag expression does not match the scenario
        When the test suite is executed
        Then the scenario is not run

    Scenario: Invalid tag expression
        Given an invalid tag expression is set
        When the test suite is executed
        Then an error is thrown: "Tag expression \"[expression]\" could not be parsed because of syntax error: [the parser's reason] [[configuration file]]"
        And no tests are executed

    Scenario: Tag expression admitting no scenario
        Given the configured tag expression excludes every scenario of the requirements set
        When the test suite is executed
        Then an error is thrown: "Configuration option \"tagExpression\" admits no scenario: \"[expression]\" [[configuration file]]"
        And no tests are executed

    Rule: Tags apply to a parameterised scenario as a whole

        Scenario: Included by tag expression
            Given a parameterised scenario has tags that include it in the tag expression
            When the test suite is executed
            Then all of the examples are run

        Scenario: Excluded by tag expression
            Given a parameterised scenario has tags that exclude it from the tag expression
            When the test suite is executed
            Then none of the examples are run

    Rule: Hooks do not run for a fully excluded rule or feature

        Scenario: Rule whose every scenario is excluded
            Given the configured tag expression excludes every scenario of a rule
            And the rule has hooks at each scope boundary
            When the test suite is executed
            Then none of the rule's hooks run
            And the scenarios outside the rule are run
            And the test suite passes

        Scenario: Feature whose every scenario is excluded
            Given the configured tag expression excludes every scenario of a feature
            And the feature has hooks at each scope boundary
            And another feature has a scenario the tag expression matches
            When the test suite is executed
            Then none of the excluded feature's hooks run
            And the other feature's scenario is run
            And the test suite passes

    Rule: Unimplemented scenarios are filtered by tag

        Scenario: Unimplemented scenario matching the tag expression
            Given the configured tag expression matches an unimplemented scenario
            When the test suite is executed
            Then the test results include a placeholder test for the scenario

        Scenario: Unimplemented scenario excluded by the tag expression
            Given the configured tag expression does not match an unimplemented scenario
            When the test suite is executed
            Then the test results include no placeholder test for the scenario
