@sign-in
Feature: User Sign-In

  Notes:
    - Signed-in access to an account, with credentials or a resumed session, and recovery of a locked account
    - Accounts are created through User Registration

  Background:
    Given the user has a registered account

  Scenario: Registered user signs in with correct credentials
    When the user signs in with their email address and password
    Then the user is signed in

  Scenario: User signs in through their organisation's identity provider
    Given the user's organisation signs in through an identity provider
    When the user signs in through the identity provider
    Then the user is signed in without entering a password

  Scenario: User returns with an active session
    Given the user has an active session from an earlier visit
    When the user returns
    Then the user is signed in without entering credentials

  Scenario: User signs in with invalid credentials
    When the user attempts to sign in with <invalid credentials>
    Then the user is not signed in
    And the user is told: "Sign-in failed"

    Examples:
      | invalid credentials           |
      | an incorrect password         |
      | an unregistered email address |
      | an empty password             |

  Rule: Three failed sign-in attempts lock the account

    Scenario: Failed attempts below the threshold
      Given the user's account has failed sign-in attempts below the threshold
      When the user signs in with the correct password
      Then the user is signed in

    Scenario: Failure at the lockout threshold
      Given the user's account is one failed attempt from being locked
      When the user attempts to sign in with an incorrect password
      Then the user is not signed in
      And the user is told: "Account locked"

    Scenario: Sign-in to a locked account
      Given the user's account is locked
      When the user attempts to sign in with the correct password
      Then the user is not signed in
      And the user is told: "Account locked"

  @email
  Rule: Account owners recover locked accounts by email

    Scenario: Requesting a reset link
      Given the user's account is locked
      When the user requests a reset link
      Then the user receives an email with a link to reset their password

    Scenario: Resetting the password through the emailed link
      Given the user has received a reset link for their locked account
      When the user resets their password through the link
      Then a subsequent sign-in with the new password signs the user in

    Scenario: Signing in with a stale password
      Given the user has reset their password through the emailed link
      When the user attempts to sign in with their old password
      Then the user is not signed in
      And the user is told: "Sign-in failed"

    @wip
    Scenario: Reusing a reset link
      Given the user has reset their password through the emailed link
      When the user resets their password through the same link again
      Then the password is not reset
      And the user is told: "This link has already been used"
