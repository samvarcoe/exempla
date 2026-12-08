Feature: Supported Runners - WebdriverIO
    User Story: As a test author on the WebdriverIO testrunner, I want to run my specification on it as a supported runner, so that adopting Exempla in a browser-testing project needs no second runner

    Notes:
      - A runner is wired to Exempla in its own configuration: a line that loads Exempla's entry point, and any setting Exempla requires there. The scenarios here claim a runner whose settings break a requirement
      - Every other scenario holds on a runner configured as its guide shows, on every runner variant (adapters/harness/requirements/harness.feature)
      - A configuration that never loads the entry point is specified in configuration/mandatory-configuration.feature
      - Framework choice is the runner's own setting. On a runner that offers no such setting, the scenarios about it do not apply, and are skipped there

    Rule: A run is refused unless the runner runs its tests on the framework Exempla's entry point supports

        Scenario: Test framework other than the one the entry point supports
            Given the execution record holds a previous run's events
            And the runner's configuration selects a test framework other than the one Exempla's entry point supports
            When the test suite is executed
            Then an error is thrown: "Exempla requires [setting] in your runner's configuration, so tests run on [framework], the framework [entry point] supports"
            And no tests are executed
            And the previous run's events are untouched
