Feature: Supported Runners - Vitest
    User Story: As a team running Vitest, I want to plug Exempla into my Vitest configuration, so that my specification runs on the runner my project already uses

    Notes:
      - A runner is wired to Exempla in its own configuration: a line that loads Exempla's entry point, and any setting Exempla requires there. The scenarios here claim a runner whose settings break a requirement
      - Every other scenario holds on a runner configured as its guide shows, on every runner variant (adapters/harness/requirements/harness.feature)
      - A configuration that never loads the entry point is specified in configuration/mandatory-configuration.feature
      - Hook order is the runner's own setting. On a runner that offers no such setting, the scenarios about it do not apply, and are skipped there

    Out of scope:
      - A Vitest configuration with several projects

    Rule: A run is refused unless the framework runs after-hooks in registration order

        Scenario: Hook order other than registration order
            Given the execution record holds a previous run's events
            And the runner's configuration has <a hook order other than registration order>
            When the test suite is executed
            Then an error is thrown: "Exempla requires [setting] in your runner's configuration, so after-hooks run in registration order"
            And no tests are executed
            And the previous run's events are untouched

            Examples:
                | a hook order other than registration order          |
                | no hook order set, leaving the runner's default     |
                | a hook order that runs after-hooks in reverse order |
                | a hook order that runs after-hooks concurrently     |
