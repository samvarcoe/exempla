@performance
Feature: Performance Template

  Background:
    Given the measured world is prepared

  Scenario: Passing scenario
    Given a prepared world
    When the scenario executes
    Then the outcome is recorded

  Scenario: Skipped scenario
    Given a precondition that does not apply
    When the scenario executes
    Then the skip is recorded

  Scenario: Blocked scenario
    Given a precondition that cannot be established
    When the scenario executes
    Then the blockage is recorded

  Scenario: Failing scenario
    Given a prepared world
    When the scenario executes
    Then the failure is recorded

  Scenario: Unimplemented scenario
    Given a prepared world
    When the scenario has no matching test
    Then the gap is reported as pending work

  @parameterised
  Scenario: Parameterised scenario
    Given a prepared world
    When <the example> executes
    Then the outcome is recorded

    Examples:
      | the example |
      | example 1   |
      | example 2   |
      | example 3   |
      | example 4   |
      | example 5   |

  Rule: Rule 1

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 2

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 3

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 4

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 5

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 6

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 7

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 8

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |

  Rule: Rule 9

    Background:
      Given the rule world is prepared

    Scenario: Passing scenario
      Given a prepared world
      When the scenario executes
      Then the outcome is recorded

    Scenario: Skipped scenario
      Given a precondition that does not apply
      When the scenario executes
      Then the skip is recorded

    Scenario: Blocked scenario
      Given a precondition that cannot be established
      When the scenario executes
      Then the blockage is recorded

    Scenario: Failing scenario
      Given a prepared world
      When the scenario executes
      Then the failure is recorded

    Scenario: Unimplemented scenario
      Given a prepared world
      When the scenario has no matching test
      Then the gap is reported as pending work

    @parameterised
    Scenario: Parameterised scenario
      Given a prepared world
      When <the example> executes
      Then the outcome is recorded

      Examples:
        | the example |
        | example 1   |
        | example 2   |
        | example 3   |
        | example 4   |
        | example 5   |
