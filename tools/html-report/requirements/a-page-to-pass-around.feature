Feature: HTML Report - A Page to Pass Around
    User Story: As a tester, I want the page as one self-contained file that is safe to open and can link to any claim, so that I can attach it to CI, a ticket or a message and it opens anywhere

    Notes:
      - The anchor format is part of the page's documented contract, so a consumer builds a link from the acceptance report alone
      - An address that names statuses after its anchor, and the links of a page filtered by status, are specified in filtering-by-status.feature

    Out of scope:
      - Writing the page to a file: the consumer writes the string where it needs it
      - Anchors on executions and spans

    Rule: One call returns the whole page

        Scenario: Rendering a run's report
            Given a run wrote its execution record
            When the consumer renders the HTML report from the run's acceptance report
            Then a complete HTML document is returned
            And no file is written

    Rule: The page needs nothing beyond its own file

        Scenario: Page opened from disk
            Given the run's HTML report is saved to a file
            When the reader opens the file
            Then the page makes no request beyond its own file
            And reads as it does served over HTTP

    Rule: The report's text reads as written, never as markup

        Scenario: Markup in the report's text
            Given markup appears in every text the report carries
            When the reader unfolds every fold of the run's HTML report
            Then every text reads as written, its markup included
            And no script the text carries runs

    Rule: Entries have anchors built from their coordinates

        Scenario: Link to an entry
            Given a run's specification has <an entry>
            When the reader follows a link to the run's HTML report, anchored by the entry's coordinates
            Then the page opens at the entry
            And the entry shows, every fold around it unfolded

            Examples:
              | an entry                    |
              | a feature                   |
              | a rule                      |
              | a scenario outside any rule |
              | a scenario under a rule     |
              | an example                  |

        Scenario: Linked scenario's steps
            Given a scenario has steps
            When the reader follows a link to the run's HTML report, anchored by the scenario's coordinates
            Then the scenario is unfolded, its steps shown

        Scenario: Coordinates a URL fragment escapes
            Given a scenario's name holds spaces, punctuation and letters beyond ASCII
            When the reader follows a link to the run's HTML report, anchored by the scenario's coordinates
            Then the page opens at the scenario

        Scenario: Rule and scenario sharing a name
            Given a feature has a rule and a scenario with the same name
            When the reader follows a link to the run's HTML report, anchored by the coordinates of <one of the two>
            Then the page opens at <one of the two>

            Examples:
              | one of the two |
              | the rule       |
              | the scenario   |

    Rule: Entries link to themselves

        Scenario: Link beside an entry's name
            Given a run's specification has <an entry>
            When the reader unfolds what holds the entry in the run's HTML report
            And follows the link beside the entry's name
            Then the page's address carries the entry's anchor
            And the page is at the entry

            Examples:
              | an entry   |
              | a feature  |
              | a rule     |
              | a scenario |

    Rule: Instants read in UTC wherever the page is rendered or opened

        Scenario: Page rendered and opened away from UTC
            Given a run wrote its execution record
            When the run's HTML report is rendered and opened on machines set to time zones other than UTC
            Then every instant on the page reads in UTC
