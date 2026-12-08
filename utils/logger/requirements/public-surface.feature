Feature: Logger - Public Surface
    User Story: As a test author, I want the logger to expose only the operations intended for use in tests, so that nothing I can call corrupts the execution record and no method name misleads about what it does

    Notes:
      - The public operations are debug, info, log, warn, error, setConsoleLevel and getConsoleLevel
      - The control surface is specified in control-surface.feature

    Not claimed:
      - The type-level surface

    Scenario: Consumer inspects the logger
        Given a logger
        Then it exposes exactly the public operations
