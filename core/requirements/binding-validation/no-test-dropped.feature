Feature: Binding Validation - No Test Dropped
    User Story: As a tester, I want every test I register to run or be refused, so that a test I wrote is never silently lost

    Not claimed:
      - That a runner reports no further error beside a refused callback's refusal

    Rule: Scenarios and rules are registered while their callback runs

        Scenario: Scenario registered after its callback returned
            Given a scenario is registered from <a call site> after its feature or rule callback has returned
            When the test suite is executed
            Then that call site fails with an error: "Scenario \"[scenario name]\" is registered after its callback returned: register it while the callback runs [[test file path]]"

            Examples:
              | a call site             |
              | a test                  |
              | a hook                  |
              | another rule's callback |

        Scenario: Rule registered after the feature callback returned
            Given a rule is registered from <a call site> after the feature callback has returned
            When the test suite is executed
            Then that call site fails with an error: "Rule \"[rule name]\" is registered after the feature callback returned: register it while the callback runs [[test file path]]"

            Examples:
              | a call site |
              | a test      |
              | a hook      |

        Scenario: Feature's scenario inside a rule
            Given <a scenario> is registered inside a rule's callback through the feature's scenario
            When the test suite is executed
            Then an error is thrown: "Scenario \"[scenario name]\" is registered inside rule \"[rule name]\" through the feature's scenario: use the scenario the rule callback receives [[test file path]]"

            Examples:
              | a scenario               |
              | a plain scenario         |
              | a parameterised scenario |

    Rule: Feature and rule callbacks register synchronously

        Scenario: Callback returning a promise
            Given a <element> callback registers every test before its first await
            When the test suite is executed
            Then an error is thrown: "The <element> callback returned a promise: register its tests synchronously [[test file path]]"
            And no tests are executed

            Examples:
              | element |
              | feature |
              | rule    |

        Scenario: Registration after an await
            Given a <element> callback registers a test after an await
            When the test suite is executed
            Then an error is thrown: "The <element> callback returned a promise: register its tests synchronously [[test file path]]"
            And no tests are executed

            Examples:
              | element |
              | feature |
              | rule    |
