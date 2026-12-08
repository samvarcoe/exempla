Feature: HTML Report - Folding
    User Story: As a stakeholder, I want to set how much of every feature the page shows in one action, so that I can browse a run at the depth that suits what I am looking for

    Notes:
      - The page's folding controls are Fold all, Scenario titles and Unfold all. Each feature's are Scenario titles and Unfold all
      - A page or a feature at its scenario titles has every feature and rule unfolded, and every scenario folded to its name and its status
      - How features, rules, scenarios and details start, and how each folds and unfolds by hand, is specified in requirements-annotated.feature
      - What stopped a claim is specified in diagnostics-beside-the-claim.feature
      - The page's bar staying in view as the page scrolls is specified in requirements-annotated.feature
      - The folding controls on a page filtered by status are specified in filtering-by-status.feature

    Not claimed:
      - Whether an entry the reader folds or unfolds by hand keeps that state while what holds it is folded and unfolded by hand
      - Selecting a folding control from the keyboard
      - Where the page settles when a control folds content above the reader's place

    Out of scope:
      - Folding controls on a rule: a rule folds and unfolds from its own line
      - A fold level in a link to the page

    Rule: Features show their folding controls whether folded or unfolded

        Scenario: Folded feature
            Given a run wrote its execution record
            When the run's HTML report is opened
            Then every feature shows its Scenario titles and Unfold all controls on its line

        Scenario: Unfolded feature
            Given a run wrote its execution record
            When the reader unfolds a feature in the run's HTML report
            Then the feature shows its Scenario titles and Unfold all controls on its line

    Rule: Fold all returns features, rules and scenarios to how the page opened

        Scenario: Fold all from an earlier state
            Given the run's HTML report is <in an earlier state>
            When the reader selects the page's Fold all control
            Then every feature is folded, showing its name and its status
            And no feature's Gherkin shows
            And a subsequently unfolded feature shows each of its rules folded
            And a subsequently unfolded feature or rule shows each of its scenarios unfolded, its steps shown

            Examples:
              | in an earlier state     |
              | as it opened            |
              | at its scenario titles  |
              | unfolded throughout     |
              | partly unfolded by hand |

    Rule: Scenario titles shows every scenario folded to its line

        Scenario: Scenario titles from an earlier state
            Given the run's HTML report is <in an earlier state>
            When the reader selects the page's Scenario titles control
            Then every feature and rule is unfolded
            And every scenario shows its name and its status, those under rules included
            And no scenario's steps show

            Examples:
              | in an earlier state     |
              | as it opened            |
              | at its scenario titles  |
              | unfolded throughout     |
              | partly unfolded by hand |

    Rule: Unfold all unfolds every feature, rule and scenario

        Scenario: Unfold all from an earlier state
            Given a scenario's test throws an Error
            And the run's HTML report is <in an earlier state>
            When the reader selects the page's Unfold all control
            Then every feature, rule and scenario is unfolded
            And every scenario's steps show
            And the error shows beneath its scenario's steps

            Examples:
              | in an earlier state     |
              | as it opened            |
              | at its scenario titles  |
              | unfolded throughout     |
              | partly unfolded by hand |

    Rule: A feature's folding controls act on that feature alone

        Scenario: Feature's Scenario titles from an earlier state
            Given a feature with rules is <in an earlier state>
            And the run's other features are partly unfolded by hand
            When the reader selects the feature's Scenario titles control
            Then the feature and each of its rules is unfolded
            And every scenario in the feature shows its name and its status, those under its rules included
            And none of the feature's scenarios show their steps
            And every other feature is folded and unfolded as it was

            Examples:
              | in an earlier state              |
              | folded                           |
              | unfolded, its rules still folded |
              | at its scenario titles           |
              | unfolded throughout              |
              | partly unfolded by hand          |

        Scenario: Feature's Unfold all from an earlier state
            Given a feature with rules is <in an earlier state>
            And the run's other features are partly unfolded by hand
            When the reader selects the feature's Unfold all control
            Then the feature and each of its rules and scenarios is unfolded
            And every scenario in the feature shows its steps
            And every other feature is folded and unfolded as it was

            Examples:
              | in an earlier state              |
              | folded                           |
              | unfolded, its rules still folded |
              | at its scenario titles           |
              | unfolded throughout              |
              | partly unfolded by hand          |

    Rule: Folding controls leave details, stacks and the run's logs as they are

        Scenario: Folded details, stack and logs
            Given a scenario's test throws an Error
            And a hook logs an entry outside any span
            And the scenario's details, the error's stack and the run's logs are folded
            When the reader selects <an Unfold all control>
            Then the scenario's details are still folded
            And the error's stack is still folded beneath the error's name and message
            And the run's logs are still folded

            Examples:
              | an Unfold all control                       |
              | the page's Unfold all control               |
              | the scenario's feature's Unfold all control |

        Scenario: Unfolded details, stack and logs
            Given the reader has unfolded a scenario's details, the stack of the scenario's error and the run's logs
            When the reader selects <an Unfold all control>
            Then the scenario's details, the stack and the run's logs are still unfolded

            Examples:
              | an Unfold all control                       |
              | the page's Unfold all control               |
              | the scenario's feature's Unfold all control |

        Scenario: Details, stack and logs unfolded before Fold all
            Given the reader has unfolded a feature's details, the stack of an error in the feature and the run's logs
            When the reader selects the page's Fold all control
            Then the feature shows its name and its status, with neither its details nor the stack
            And the run's logs are still unfolded
            And the feature's details and the stack are unfolded once the reader unfolds the feature again

        Scenario: Stack and logs unfolded before Scenario titles
            Given the reader has unfolded the stack of a scenario's error and the run's logs
            When the reader selects <a Scenario titles control>
            Then the stack does not show
            And the run's logs are still unfolded
            And the stack is unfolded once the reader unfolds the scenario again

            Examples:
              | a Scenario titles control                        |
              | the page's Scenario titles control               |
              | the scenario's feature's Scenario titles control |

    Rule: Entries fold and unfold by hand after a folding control

        Scenario: Unfolding a feature after Fold all
            Given the reader has selected the page's Fold all control in the run's HTML report
            When the reader selects a feature's line
            Then the feature unfolds
            And every other feature is still folded

        Scenario: Unfolding a scenario after Scenario titles
            Given the reader has selected the page's Scenario titles control in the run's HTML report
            When the reader selects a scenario's line
            Then the scenario's steps show
            And every other scenario is still folded

        Scenario: Folding a scenario after Unfold all
            Given the reader has selected the page's Unfold all control in the run's HTML report
            When the reader selects a scenario's line
            Then the scenario shows its name and its status
            And none of its steps show
            And every other scenario is still unfolded

    Rule: The page's bar holds the page's folding controls

        Scenario: Page as opened
            Given a run wrote its execution record
            When the run's HTML report is opened
            Then the page's bar holds the page's Fold all, Scenario titles and Unfold all controls

    Rule: Every folding control says what it does

        Scenario: Folding control hovered over
            Given a run wrote its execution record
            When the reader hovers over <a folding control> in the run's HTML report
            Then the control shows: "<its name>"

            Examples:
              | a folding control                   | its name        |
              | the page's Fold all control         | Fold all        |
              | the page's Scenario titles control  | Scenario titles |
              | the page's Unfold all control       | Unfold all      |
              | a feature's Scenario titles control | Scenario titles |
              | a feature's Unfold all control      | Unfold all      |
