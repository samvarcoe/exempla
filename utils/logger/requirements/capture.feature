Feature: Logger - Capture
    User Story: As a test author, I want every diagnostic message put on the record as immutable structured data, so that I can build reports and assertions on what was logged without fighting the console

    Notes:
      - The envelope is specified in control-surface.feature, and the logging scope stamped on it in scopes.feature
      - Which entries reach the console is specified in mirroring.feature
      - The formatted message is the message argument as Node's util.format renders it
      - Detail is serialised in the serialiser's lenient form. How each value serialises, an Error included, is specified in utils/serialiser/requirements/

    Scenario: Logging an entry
        Given a logger with a destination attached
        When an entry is logged
        Then the destination holds a log event when the call returns
        And the event records the level
        And the event records the formatted message
        And the event records the instant of the call
        And the event carries no detail

    Scenario: Log call below the console level
        Given a logger with a destination attached
        And the console level set to info
        When a debug entry is logged
        Then the destination holds the debug event
        And no console output is produced

    Scenario: Silent console level
        Given a logger with a destination attached
        And the console level set to silent
        When entries are logged at every level
        Then the destination holds an event for every entry
        And no console output is produced

    Scenario: Log call with structured detail
        Given a logger with a destination attached
        When an entry is logged with structured detail
        Then the event's message is the formatted message argument alone
        And the event records the detail as a serialised snapshot

    Scenario: Logged object mutated after the call
        Given a logger with a destination attached
        And a mutable object
        When the object is logged and subsequently mutated
        Then the event's message is unaffected by the mutation

    Scenario: Detail mutated after the call
        Given a logger with a destination attached
        And a mutable object
        When the object is logged as detail and subsequently mutated
        Then the event's detail is unaffected by the mutation

    Scenario: Detail that cannot be serialised
        Given a logger with a destination attached
        When an entry is logged with detail that cannot be serialised
        Then no error is thrown
        And the event's detail is the detail's formatted-string rendering

    Scenario: Log call with an Error as detail
        Given a logger with a destination attached
        And an Error wrapping an Error cause and carrying own enumerable properties
        When the error is logged as detail
        Then the event's detail records the error's name, message and stack trace
        And the detail's cause records the cause's name, message and stack trace
        And the event's detail records the error's own enumerable properties

    Rule: A level method never requires a destination

        Scenario: Log call with no destination attached
            Given a logger with no destination attached
            And the console level set at or below the call's level
            When an entry is logged
            Then no error is thrown
            And the entry is mirrored to the console
            And the entry does not appear on a subsequently attached destination
