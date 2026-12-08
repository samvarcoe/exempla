Feature: Binding Validation - Refusals Name the Fix
    User Story: As a tester, I want every binding refusal to say what is wrong and which file to open, so that a broken binding is fixed from its error alone

    Notes:
      - Each refusal's message is specified with the check that raises it, in the other files of binding-validation/

    Scenario: Non-Error throw in suite callback
        Given the suite callback throws a value that is not an Error instance
        When the test suite is executed
        Then an error is thrown reporting the value's message
        And the error does not name the test file
