Feature: Logger - Mirroring
    User Story: As a test author, I want diagnostic output to mirror to the console by level, so that interactive runs surface relevant information without flooding the terminal with low-level noise

    Notes:
      - Levels are ordered debug < info < warn < error
      - The record is unaffected by the console level (capture.feature)
      - Mirroring of log events appended through the control surface is specified in control-surface.feature

    Out of scope:
      - Console level overrides per logging scope
      - Patching the global console
      - Console methods beyond the five level methods

    Scenario: Tool that accepts a ConsoleLike
        Given a tool that accepts a ConsoleLike parameter for its diagnostics
        And a logger with a destination attached is supplied to the tool in place of Node's console
        When the tool emits diagnostics at every level through its dependency
        Then the destination holds a log event for each call
        And each event's level matches the method the tool called

    Rule: The console level determines which entries reach the console

        Scenario: Default console level
            Given a logger created with no console level specified
            When entries are logged at every level
            Then only the error entry is mirrored
            And the console level is error

        Scenario: Console level changed mid-stream
            Given a logger with the console level set to info
            When the console level is changed to silent and an info entry is logged
            Then the info entry is not mirrored
            And the console level is silent

        Scenario: Console level
            Given a logger with the console level set to <a console level>
            When entries are logged at every level
            Then entries at or above the console level are mirrored
            And no entry below the console level is mirrored

            Examples:
              | a console level |
              | debug           |
              | info            |
              | warn            |
              | error           |
              | silent          |

    Rule: Entries are mirrored through the console method for their level

        Scenario: Log call with an object argument
            Given a logger with mirroring enabled for the call's level
            When an entry is logged with an object argument
            Then the mirrored console output is the same string as the recorded message

        Scenario: Log call with detail
            Given a logger with mirroring enabled for the call's level
            When an entry is logged with structured detail
            Then the detail snapshot is delivered alongside the message through the matching console method

        Scenario: Log call with an Error as detail
            Given a logger with mirroring enabled for the call's level
            When an entry is logged with an Error as detail
            Then the error as the event's detail records it is delivered alongside the message through the matching console method

        Scenario: Log call at each level
            Given a logger with mirroring enabled for the call's level
            When an entry is logged at <a level>
            Then the mirrored output is delivered through the matching console method

            Examples:
              | a level |
              | debug   |
              | info    |
              | warn    |
              | error   |

    Rule: log is an alias for info

        Scenario: Log call's recorded level
            Given a logger with a destination attached
            When an entry is logged via the log method
            Then the log event has level info

        Scenario: Log call's mirror destination
            Given a logger with mirroring enabled for info
            When an entry is logged via the log method
            Then the entry is delivered through console.log
