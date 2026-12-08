Feature: Serialiser - Values
    User Story: As a contributor, I want one call that takes a JSON-safe copy of any value bound for the record, so that a value reads the same wherever it lands and later changes to it never reach the record

    Notes:
      - The serialiser copies a value in one of two forms: the strict form (serialise) and the lenient form (serialiseOrFormat)
      - How an Error anywhere in a value is copied, in either form, is specified in errors.feature

    Rule: Copies hold the value as JSON writes it at the moment of the call

        Scenario: Serialising a value
            Given a nested JSON object
            When the value is serialised in <a form>
            Then the copy equals the value

            Examples:
              | a form           |
              | the strict form  |
              | the lenient form |

        Scenario: Value with its own JSON form
            Given a value that defines its own JSON form
            When the value is serialised in <a form>
            Then the copy records that value in its JSON form

            Examples:
              | a form           |
              | the strict form  |
              | the lenient form |

        Scenario: Property whose value is undefined
            Given a value holding a property whose value is undefined
            When the value is serialised in <a form>
            Then no error is thrown
            And the copy omits that property
            And the copy records the value's other properties

            Examples:
              | a form           |
              | the strict form  |
              | the lenient form |

        Scenario: Value mutated after the call
            Given a mutable object
            When the object is serialised in <a form> and subsequently mutated
            Then the copy is unaffected by the mutation

            Examples:
              | a form           |
              | the strict form  |
              | the lenient form |

    Rule: The strict form accepts only what JSON writes without loss

        Scenario: Object with no prototype
            Given an object with no prototype, holding JSON data
            When the value is serialised in the strict form
            Then the copy holds the object's properties

        Scenario: Value holding an unsupported value
            Given a value holding <an unsupported value>
            When the value is serialised in the strict form
            Then an error is thrown: "\"[key]\" is [kind]"

            Examples:
              | an unsupported value                     |
              | an undefined array element               |
              | a function                               |
              | a symbol                                 |
              | a BigInt                                 |
              | a non-finite number                      |
              | a built-in collection                    |
              | a class instance with only public fields |

        Scenario: Circular structure in the strict form
            Given a circular structure
            When the value is serialised in the strict form
            Then an error is thrown carrying the reason JSON gives for the circular structure

    Rule: The lenient form never throws

        Scenario: Property JSON omits
            Given a value holding a property whose value is <a value JSON omits>
            When the value is serialised in the lenient form
            Then no error is thrown
            And the copy omits that property
            And the copy records the value's other properties

            Examples:
              | a value JSON omits |
              | a function         |
              | a symbol           |

        Scenario: Non-finite number in the lenient form
            Given a value holding a non-finite number
            When the value is serialised in the lenient form
            Then no error is thrown
            And the copy records the number as null

        Scenario: Objects with no enumerable state
            Given a Map and a Set, each holding entries
            When the value is serialised in the lenient form
            Then the copy records each as an empty object

        Scenario: Value JSON cannot write
            Given <a value JSON cannot write>
            When the value is serialised in the lenient form
            Then no error is thrown
            And the copy is the value's formatted-string rendering

            Examples:
              | a value JSON cannot write   |
              | a circular structure        |
              | a value holding a BigInt    |
              | a function at the top level |
