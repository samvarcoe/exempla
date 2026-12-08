Feature: Mandatory Configuration
    User Story: As a tester, I want a run that never loaded its configuration to fail at its first binding, so that a wiring mistake is a named error rather than a run that silently executes under defaults

    Notes:
      - A runner whose configuration loads the entry point but breaks a setting Exempla requires is specified in supported-runners/

    Rule: Every run is opened before its first binding

        Scenario: Binding in a process with no run
            Given the runner's configuration does not load Exempla's entry point
            When the test suite is executed
            Then an error is thrown: "feature() was called in a process with no run: load Exempla's entry point in your runner's configuration, so the run opens before any test file"
            And no tests are executed
