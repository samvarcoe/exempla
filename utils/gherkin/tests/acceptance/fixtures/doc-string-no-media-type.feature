Feature: Doc String Without Media Type
  Scenario: Untyped doc string
    Then the user is told:
      """
      This link can no longer be used
      """
