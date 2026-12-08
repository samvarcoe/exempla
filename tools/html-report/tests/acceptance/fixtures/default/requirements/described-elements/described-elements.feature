# Fixture: test input for tools/html-report/requirements/requirements-annotated.feature
@billing @smoke
Feature: HTML Report Described Elements
  Customers pay for their orders by card.
    Saved cards are offered first.

  @cards
  Rule: Saved cards are offered first
    A customer with no saved card enters one.

    @checkout
    Scenario: Customer pays with a saved card
      The card on file is charged.

      Given a customer with a saved card

    @regional
    Scenario: Customer pays in a currency
      The order is charged in its currency.

      Given an order in <a currency>

      @eurozone
      Examples: Eurozone currencies
        Currencies of the eurozone members.

        | a currency |
        | euro       |
