Feature: HTML Report - Filtering by Status
    User Story: As a tester, I want to filter the page to the statuses I select, so that I can find the scenarios that did not pass without reading past those that did

    Notes:
      - The reader selects statuses in two places: the run's counts, and the Status menu in the page's bar. With no status selected the page shows every scenario
      - A hidden entry shows nowhere on the page, whatever the reader unfolds. A shown entry is one that is not hidden, folded or unfolded
      - A page as it opened has every feature and rule folded, and every scenario unfolded beneath them, as requirements-annotated.feature specifies
      - Details, stacks and logs are as the reader left them when each is folded or unfolded as before, those beneath a fold once that fold reopens, as folding.feature specifies of its controls
      - A scenario is matched on its own status, and a parameterised scenario on the status its examples roll up to
      - The filter follows an entry's anchor in the page's address. Its format is in docs/reference/html-report.md
      - The run's counts, and the page's bar staying in view as the page scrolls, are specified in requirements-annotated.feature
      - The folding controls are specified in folding.feature

    Not claimed:
      - Selecting a status from the keyboard
      - Whether a change to the selection adds an entry to the browser's history
      - What becomes of the parts of an address the page does not recognise once the address follows the selection
      - An address that repeats its status parameter
      - An address the reader follows while the page is already open

    Out of scope:
      - Filtering a parameterised scenario's examples
      - Filtering by tag or log level
      - Remembering the selection between visits
      - Counts of what a filtered page shows

    Rule: Only scenarios with a selected status are shown

        Scenario: One status selected
            Given a run's scenarios carry several statuses
            When the reader selects one of those statuses in the run's HTML report
            Then every scenario with that status shows
            And every other scenario is hidden

        Scenario: Several statuses selected
            Given a run's scenarios carry several statuses
            When the reader selects some of those statuses and not others in the run's HTML report
            Then every scenario with a selected status shows
            And every other scenario is hidden

        Scenario: Parameterised scenario with a selected status
            Given a parameterised scenario has examples of different statuses
            When the reader selects the scenario's status in the run's HTML report
            Then the scenario shows
            And every one of its examples shows, those of other statuses included

        Scenario: Parameterised scenario with an example of a selected status
            Given a parameterised scenario has an example with a status the scenario does not carry
            And another scenario carries that status
            When the reader selects that status in the run's HTML report
            Then the parameterised scenario is hidden

    Rule: Features and rules are shown when one of their scenarios is

        Scenario: Feature with matching and other scenarios
            Given a feature has scenarios of several statuses
            When the reader selects one of those statuses in the run's HTML report
            Then the feature shows
            And its Gherkin reads only the scenarios with that status

        Scenario: Feature with no matching scenario
            Given a feature has no scenario with a status that another feature's scenarios carry
            When the reader selects that status in the run's HTML report
            Then the feature is hidden

        Scenario: Rule with no matching scenario
            Given a feature has a scenario outside any rule with a status that none of its rule's scenarios carry
            When the reader selects that status in the run's HTML report
            Then the feature shows
            And the rule is hidden

        Scenario: Feature with matching scenarios only under a rule
            Given a feature has a rule whose scenario carries a status that no scenario outside the rule carries
            When the reader selects that status in the run's HTML report
            Then the feature and the rule show
            And the feature's scenarios outside the rule are hidden

    Rule: Filtering leaves every status and count as the report gives it

        Scenario: Statuses and counts on a filtered page
            Given a feature has scenarios of several statuses under a rule
            When the reader selects one of those statuses in the run's HTML report
            Then the run, the feature and the rule each show the status they showed with no status selected
            And each of the run's counts is as it was with no status selected

    Rule: The run's counts and the Status menu each switch statuses on and off

        Scenario: Selecting a status
            Given a run's scenarios carry several statuses
            When the reader selects one of those statuses in <a place>
            Then only the scenarios with that status show

            Examples:
              | a place          |
              | the run's counts |
              | the Status menu  |

        Scenario: Deselecting one of several statuses
            Given the reader has selected several statuses in the run's HTML report
            When the reader deselects one of them in <a place>
            Then only the scenarios with a status still selected show

            Examples:
              | a place          |
              | the run's counts |
              | the Status menu  |

    Rule: The Status menu lists the statuses of the run's counts

        Scenario: Run with some statuses and not others
            Given a run's scenarios carry some statuses and not others
            When the reader opens the Status menu in the run's HTML report
            Then the menu lists each status a scenario carries, most severe first
            And how many scenarios carry each
            And no status that no scenario carries
            And the menu offers Clear

    Rule: The run's counts and the Status menu show the same selection

        Scenario: No status selected
            Given a run wrote its execution record
            When the run's HTML report is opened
            Then no status shows as selected in the run's counts or the Status menu
            And the Status menu is not highlighted

        Scenario: Status selected in one place
            Given a run's scenarios carry several statuses
            When the reader selects one of those statuses in <one place>
            Then the status shows as selected in the run's counts
            And in the Status menu
            And no other status shows as selected in either
            And the Status menu is highlighted

            Examples:
              | one place        |
              | the run's counts |
              | the Status menu  |

        Scenario: Status deselected in one place
            Given the reader has selected several statuses in the run's HTML report
            When the reader deselects one of them in <one place>
            Then the status no longer shows as selected in the run's counts
            And no longer in the Status menu
            And every other selected status still shows as selected in both

            Examples:
              | one place        |
              | the run's counts |
              | the Status menu  |

    Rule: The page's bar holds the Status menu

        Scenario: Page as opened
            Given a run wrote its execution record
            When the run's HTML report is opened
            Then the page's bar holds the Status menu

    Rule: Shown features, rules and scenarios unfold whenever the selection changes

        Scenario: First status selected
            Given a scenario's test throws an Error
            When the reader selects the scenario's status in the run's HTML report
            Then every shown feature and rule is unfolded
            And every shown scenario's steps show
            And the error shows beneath its scenario's steps

        Scenario: Selection changed after folding by hand
            Given the reader has selected several statuses in the run's HTML report
            And has folded by hand a feature, a rule and a scenario that the change leaves shown
            When the reader <changes the selection>
            Then every shown feature and rule is unfolded
            And every shown scenario's steps show

            Examples:
              | changes the selection                  |
              | selects a further status               |
              | deselects one of the selected statuses |

    Rule: Emptying the selection returns features, rules and scenarios to how the page opened

        Scenario: Only selected status deselected
            Given the reader has selected a status in the run's HTML report
            When the reader <empties the selection>
            Then every feature, rule and scenario is as the page opened
            And no status shows as selected in the run's counts or the Status menu

            Examples:
              | empties the selection                    |
              | deselects the status in the run's counts |
              | deselects the status in the Status menu  |
              | selects Clear in the Status menu         |

        Scenario: Clear with several statuses selected
            Given the reader has selected several statuses in the run's HTML report
            When the reader selects Clear in the Status menu
            Then every feature, rule and scenario is as the page opened
            And no status shows as selected in the run's counts or the Status menu

    Rule: Changes to the selection leave details, stacks and the run's logs as the reader left them

        Scenario: Selection changed after unfolding details, a stack and the run's logs
            Given the reader has selected a status in the run's HTML report
            And has unfolded one shown scenario's details, the stack of its error and the run's logs
            When the reader <changes the selection>
            Then the scenario's details, the stack and the run's logs are as the reader left them
            And every other scenario's details are as the reader left them, folded

            Examples:
              | changes the selection            |
              | selects a further status         |
              | selects Clear in the Status menu |

    Rule: The page's address follows the selection

        Scenario: Statuses selected out of severity order
            Given a run's scenarios carry several statuses
            When the reader selects several of those statuses in the run's HTML report, a less severe one first
            Then the page's address names the selected statuses, most severe first

        Scenario: Last status deselected
            Given the reader has selected a status in the run's HTML report
            When the reader deselects the status
            Then the page's address names no status

        Scenario: Page opened at an entry's anchor
            Given the reader has followed a link to the run's HTML report, anchored by a scenario's coordinates
            When the reader selects the scenario's status
            Then the page's address carries the scenario's anchor
            And names the selected status

    Rule: Links beside names carry the selection

        Scenario: Link beside a shown entry's name
            Given the reader has selected the status of a scenario under a rule in the run's HTML report
            When the reader follows the link beside the name of <a shown entry>
            Then the page's address carries the entry's anchor
            And names the selected status
            And the page is at the entry
            And the status is still selected

            Examples:
              | a shown entry          |
              | the scenario's feature |
              | the scenario's rule    |
              | the scenario           |

    Rule: Statuses named in an address are selected as the page opens

        Scenario: Address naming statuses
            Given a run's scenarios carry several statuses
            When the reader opens the run's HTML report at an address naming some of those statuses, a less severe one first
            Then those statuses show as selected in the run's counts and the Status menu
            And only the scenarios with those statuses show
            And every shown feature and rule is unfolded
            And every shown scenario's steps show
            And the page's address is as the reader gave it

        Scenario: Address anchored at a shown entry
            Given a scenario under a rule has steps
            When the reader opens the run's HTML report at an address anchored by the coordinates of <a shown entry> and naming the scenario's status
            Then the page opens at the entry
            And only the scenarios with that status show
            And the scenario is unfolded, its steps shown

            Examples:
              | a shown entry          |
              | the scenario's feature |
              | the scenario's rule    |
              | the scenario           |

        Scenario: Address anchored at a hidden entry
            Given a scenario does not carry a status that another scenario carries
            When the reader opens the run's HTML report at an address anchored by the scenario's coordinates and naming that status
            Then only the scenarios with that status show
            And the page opens at its top

    Rule: Unrecognised parts of an address's filter are ignored

        Scenario: Unrecognised part beside a status
            Given a run's scenarios carry several statuses
            When the reader opens the run's HTML report at an address naming one of those statuses beside <an unrecognised part>
            Then that status alone shows as selected
            And only the scenarios with that status show
            And the page's address is as the reader gave it

            Examples:
              | an unrecognised part                     |
              | a status name the report does not define |
              | a parameter the page does not recognise  |
              | an empty status name                     |

        Scenario: Status parameter with no value
            Given a run wrote its execution record
            When the reader opens the run's HTML report at an address whose status parameter has no value
            Then no status shows as selected in the run's counts or the Status menu
            And every feature, rule and scenario is as the page opened
            And the page's address is as the reader gave it

    Rule: Selections that match no scenario are reported

        Scenario: Address naming only a status no scenario carries
            Given no scenario in a run carries one of the report's statuses
            When the reader opens the run's HTML report at an address naming that status
            Then the page says: "No scenario matches a selected status"
            And offers to clear the selection
            And every feature is hidden
            And the run's start, status and counts still show
            And the Status menu is highlighted

        Scenario: Clearing from the page's offer
            Given the run's HTML report is open at an address naming only a status no scenario carries
            When the reader accepts the page's offer to clear the selection
            Then every feature, rule and scenario is as the page opened
            And the page no longer says: "No scenario matches a selected status"
            And no status shows as selected in the run's counts or the Status menu

    Rule: Selected statuses that no scenario carries stay selected until the selection is cleared

        Scenario: Address naming a carried status beside an uncarried one
            Given no scenario in a run carries one of the report's statuses
            When the reader opens the run's HTML report at an address naming that status beside one a scenario carries
            Then only the scenarios with the carried status show
            And the carried status shows as selected in the run's counts and the Status menu
            And neither lists the uncarried status

        Scenario: Selection changed with an uncarried status selected
            Given the run's HTML report is open at an address naming a carried status beside an uncarried one
            When the reader selects a further status
            Then the page's address names all three statuses, most severe first

        Scenario: Only carried status deselected with an uncarried status selected
            Given the run's HTML report is open at an address naming a carried status beside an uncarried one
            When the reader deselects the carried status
            Then the page says: "No scenario matches a selected status"
            And the Status menu is highlighted

        Scenario: Clear with an uncarried status selected
            Given the run's HTML report is open at an address naming a carried status beside an uncarried one
            When the reader selects Clear in the Status menu
            Then the page's address names no status
            And the Status menu is not highlighted

    Rule: Folding controls act on a filtered page's shown entries alone

        Scenario: Fold all on a filtered page
            Given the reader has selected a status in the run's HTML report
            When the reader selects the page's Fold all control
            Then every shown feature is folded, showing its name and its status
            And every feature with no scenario of that status is still hidden
            And the status is still selected
            And a subsequently unfolded feature reads only its scenarios with that status

        Scenario: Scenario titles on a filtered page
            Given the reader has selected a status in the run's HTML report
            When the reader selects the page's Scenario titles control
            Then every shown feature and rule is unfolded
            And every scenario with that status shows its name and its status, with none of its steps
            And every other scenario is still hidden
            And the status is still selected

        Scenario: Unfold all on a filtered page
            Given the reader has selected a status in the run's HTML report
            And has folded a shown feature by hand
            When the reader selects the page's Unfold all control
            Then every shown feature, rule and scenario is unfolded
            And every scenario without that status is still hidden
            And the status is still selected

        Scenario: Feature's folding control on a filtered page
            Given a feature has scenarios of several statuses
            And the reader has selected one of those statuses in the run's HTML report
            When the reader selects the feature's <folding control> control
            Then the feature's scenarios with that status are <as the control leaves them>
            And the feature's other scenarios are still hidden
            And the status is still selected

            Examples:
              | folding control | as the control leaves them         |
              | Scenario titles | folded to their names and statuses |
              | Unfold all      | unfolded, their steps shown        |
