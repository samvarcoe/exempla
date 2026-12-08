# Fixture: test input for tools/html-report/requirements/a-page-to-pass-around.feature
@<b>tag</b>
Feature: "'><img src=x onerror="window.injected='feature name'"><b>feature name</b>
  "'><img src=x onerror="window.injected='feature description'"><b>feature description</b>

  Rule: "'><img src=x onerror="window.injected='rule name'"><b>rule name</b>

    Scenario: "'><img src=x onerror="window.injected='scenario name'"><b>scenario name</b>
      Given "'><img src=x onerror="window.injected='step text'"><b>step text</b>
      And these values:
        | "'><img src=x onerror="window.injected='data table cell'"><b>data table cell</b> |
      Then the user is told:
        """
        "'><img src=x onerror="window.injected='doc string'"><b>doc string</b>
        """

    Scenario: Parameterised claim
      Given <a value>

      Examples:
        | a value              |
        | "'><img src=x onerror="window.injected='examples cell'"><b>examples cell</b> |

    Scenario: Declined claim
