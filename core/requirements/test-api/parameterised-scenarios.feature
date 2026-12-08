Feature: Test API - Parameterised Scenarios
    User Story: As a tester, I want to define a parameterised scenario once and supply its examples in test code, so that I can test multiple variations of the same behaviour without duplicating requirements or test code

    Notes:
      - Specified elsewhere:
        - each example's precondition (precondition-validation/)
        - validating the examples array and its match to the feature file (binding-validation/)
        - extracting and validating the Examples rows (utils/gherkin/requirements/gherkin.feature)
        - tag filtering (tag-filtering.feature)
        - placeholders for rows with no example (test-api/scenarios-without-a-test.feature)
        - an example's native arguments and options (test-api/native-tests.feature)
        - the order an example's tests run in (test-api/specification-order.feature)
        - a parameterised scenario inside a rule (test-api/specification-shaped-tests.feature)

    Out of scope:
      - Examples columns beyond the first as parameters

    Rule: Each example runs as its own test

        Scenario: Scenario with multiple examples
            Given a parameterised scenario with multiple examples is implemented
            When the test suite is executed
            Then a test is generated for each example
            And each test is named after its example
            And the test parent suite is set to the scenario name
            And the example parameters are available in the test function

        Scenario: Scenario with a single example
            Given a parameterised scenario with a single example is implemented
            When the test suite is executed
            Then a test is generated for the example

        Scenario: Scenario with hooks in scope
            Given a parameterised scenario has hooks in its enclosing scope
            When the test suite is executed
            Then each hook runs in the correct lifecycle phase

        Scenario: Scenario with a failing example
            Given a parameterised scenario with a failing example is implemented
            When the test suite is executed
            Then the failing example's test fails
            And the other examples' tests pass
