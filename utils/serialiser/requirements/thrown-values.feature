Feature: Serialiser - Thrown Values
    User Story: As an integrator, I want any thrown value recorded with a name and a message, so that every failure on the record reads the same way whatever was thrown

    Notes:
      - Thrown detail is what serialiseThrown returns for a thrown value
      - How a thrown Error's fields are copied is specified in errors.feature

    Rule: Thrown Errors take the error shape

        Scenario: Thrown Error
            Given an Error wrapping an Error cause and carrying own enumerable properties
            When the thrown value is serialised
            Then the thrown detail records the error's name, message and stack trace
            And the thrown detail's cause records the cause's name, message and stack trace
            And the thrown detail records the error's own enumerable properties

    Rule: Thrown values other than Errors are named by their type

        Scenario: Non-Error value with a string message property
            Given a non-Error value with a string message property
            When the thrown value is serialised
            Then the thrown detail's name is the type of the thrown value
            And the thrown detail's message is the thrown value's message property
            And the thrown detail carries no stack trace

        Scenario: Non-Error value without a string message property
            Given <a non-Error value without a string message property>
            When the thrown value is serialised
            Then the thrown detail's name is the type of the thrown value
            And the thrown detail's message is the string form of the thrown value
            And the thrown detail carries no stack trace

            Examples:
              | a non-Error value without a string message property |
              | a string                                             |
              | an object with no message property                   |
              | an object whose message property is not a string     |
              | an undefined value                                   |
