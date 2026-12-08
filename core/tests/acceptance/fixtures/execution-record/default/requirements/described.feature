# Fixture: test input for requirements/execution-record/requirements-snapshot.feature
Feature: Reporting Described
    User Story: As a report consumer, I want descriptions carried in the report
      - so that derived reports can render them without reading the feature file

    Background:
        Given some shared setup

    Scenario: Described scenario
        A scenario description line.

        Examples:
            An Examples description line.

            | example      |
            | only example |

    Rule: A described rule
        A rule description line.

        Background:
            Given some rule setup

        Scenario: Rule scenario
