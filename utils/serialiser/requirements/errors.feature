Feature: Serialiser - Errors
    User Story: As a tester, I want an error recorded with its reason and its fields wherever it lands on the record, so that a failure can be investigated from the record alone

    Notes:
      - The error shape is how the serialiser copies an Error, wherever it lands in a value. What thrown detail adds is specified in thrown-values.feature
      - A scenario that names no form uses the lenient form

    Not claimed:
      - An Error in a value whose toJSON throws

    Out of scope:
      - An error's non-enumerable fields beyond its name, message, stack, cause and an AggregateError's errors

    Rule: Errors are recorded with their name, message and stack trace

        Scenario: Error at the top level
            Given an Error with no cause and no own enumerable properties
            When the error is serialised
            Then the copy records the error's name, message and stack trace
            And the copy carries no other property

        Scenario: Error nested in a value
            Given a value holding an Error below its top level
            When the value is serialised
            Then the copy records the nested error's name, message and stack trace in the error's place
            And the copy records the rest of the value as JSON writes it

        Scenario: Error wrapping an Error cause
            Given an Error wrapping an Error cause
            When the error is serialised
            Then the copy records the error's name, message and stack trace
            And the copy's cause records the cause's name, message and stack trace

        Scenario: Error wrapping a non-Error cause
            Given an Error wrapping a non-Error cause
            When the error is serialised
            Then the copy records the error's name, message and stack trace
            And the copy's cause records the cause as JSON writes it

        Scenario: Error carrying own enumerable properties
            Given an Error carrying own enumerable properties
            When the error is serialised
            Then the copy records the error's name, message and stack trace
            And the copy records each own enumerable property as JSON writes it

        Scenario: Error whose class defines toJSON
            Given an Error whose class defines a toJSON method
            When the error is serialised
            Then the copy records the error's name, message and stack trace
            And the toJSON method's output is not recorded

        Scenario: Error mutated after the call
            Given an Error carrying own enumerable properties
            When the error is serialised and subsequently mutated
            Then the copy is unaffected by the mutation

    Rule: Only Errors are recorded in the error shape

        Scenario: Error-like plain object
            Given a plain object with a message and a stack property and a toJSON method
            When the value is serialised
            Then the copy records the toJSON method's output

    Rule: AggregateErrors are recorded with the errors they gather

        Scenario: AggregateError of Errors
            Given an AggregateError gathering several Errors
            When the error is serialised
            Then the copy records the aggregate's name, message and stack trace
            And the copy's errors record each gathered error's name, message and stack trace, in order

        Scenario: AggregateError gathering a non-Error value
            Given an AggregateError gathering an Error and a non-Error value
            When the error is serialised
            Then the copy's errors record the Error's name, message and stack trace
            And the copy's errors record the non-Error value as JSON writes it, in its place

    Rule: Error properties that cannot be serialised degrade on their own

        Scenario: Error property that cannot be serialised
            Given an Error with <a property that cannot be serialised>
            When the error is serialised
            Then no error is thrown
            And the copy records that property as its formatted-string rendering
            And the copy records the error's name, message and stack trace
            And the copy records the error's other properties as JSON writes them

            Examples:
              | a property that cannot be serialised                      |
              | an own property holding a value that cannot be serialised |
              | an own property referring back to the error               |
              | a cause that cannot be serialised                         |
              | gathered errors that cannot be serialised                 |

    Rule: Errors take the same shape in the strict form

        Scenario: Error in a value serialised in the strict form
            Given a value holding an Error wrapping an Error cause and carrying own enumerable properties
            When the value is serialised in the strict form
            Then the copy records the error's name, message and stack trace in the error's place
            And the copy's cause records the cause's name, message and stack trace
            And the copy records the error's own enumerable properties

        Scenario: Error property that cannot be serialised in the strict form
            Given a value holding an Error with an own property holding a value that cannot be serialised
            When the value is serialised in the strict form
            Then no error is thrown
            And the copy records that property as its formatted-string rendering
            And the copy records the error's name, message and stack trace

        Scenario: AggregateError in a value serialised in the strict form
            Given a value holding an AggregateError gathering several Errors
            When the value is serialised in the strict form
            Then the copy records the aggregate's name, message and stack trace in the aggregate's place
            And the copy's errors record each gathered error's name, message and stack trace, in order
