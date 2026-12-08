Feature: User Registration

  Scenario: New user registers with valid details
    Given the user has an email address that is not already registered
    When the user registers with that email address
    Then an account is created for that email address

  Rule: Invalid registrations create no account

    Scenario: Email address already registered
      Given the user's email address is already registered
      When the user registers with that email address
      Then no account is created
      And the user is told: "Registration failed"

    Scenario: Invalid email address format
      When the user registers with <an invalid email address>
      Then no account is created
      And the user is told: "Enter a valid email address"

      Examples:
        | an invalid email address        |
        | an empty string                 |
        | an address missing the @ symbol |
        | whitespace only                 |
