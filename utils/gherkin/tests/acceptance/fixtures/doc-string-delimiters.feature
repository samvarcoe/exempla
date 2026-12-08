Feature: Doc String Delimiters
  Scenario: Triple double quotes
    Then the user is told:
      """text/markdown
      A first line
        an indented line
      """

  Scenario: Triple backticks
    Then the user is told:
      ```text/markdown
      A first line
        an indented line
      ```
