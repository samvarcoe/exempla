# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
Feature: HTML Report Examples Sections

  Scenario: Order is charged in its currency
    Given an order of <an amount> in <a currency>
    Then the customer is charged <the charge>

    Examples: Eurozone
      | a currency | an amount | the charge |
      | euro       | 10        | €10.00     |
      | cent       | 0.5       | €0.50      |

    Examples: Elsewhere
      | a currency | an amount | the charge |
      | sterling   | 10        | £10.00     |
      | penny      | 0.5       | £0.50      |
