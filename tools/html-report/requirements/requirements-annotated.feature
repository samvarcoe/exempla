Feature: HTML Report - Requirements, Annotated
    User Story: As a stakeholder, I want the run's requirements as a readable page with each claim's status beside it, so that I can see which claims hold without reading code or test output

    Notes:
      - The page renders the acceptance report of the run's execution record. Every status it shows is the report's (core/requirements/acceptance-report/)
      - A scenario's details are its executions, and an example's are its own. What the details show, and what shows without unfolding them, is specified in diagnostics-beside-the-claim.feature
      - The page's file, its escaping and its anchors are specified in a-page-to-pass-around.feature
      - Folding and unfolding every entry at once is specified in folding.feature
      - Filtering the page to the statuses the reader selects is specified in filtering-by-status.feature

    Out of scope:
      - Filtering by tag
      - Counts of a feature's or a rule's scenarios, and of a parameterised scenario's examples: the run alone counts
      - A verdict on the run: the runner's exit code is the verdict

    Rule: The page opens on the run

        Scenario: Run of a specification
            Given a run wrote its execution record
            When the run's HTML report is opened
            Then the page opens on the run's start and tag expression
            And the run's metadata, as JSON
            And the run's status
            And how many of the run's scenarios carry each status
            And the page's title names the run's status and its start, in UTC

        Scenario: Run with no tag expression or metadata
            Given a run with no tag expression and no metadata wrote its execution record
            When the run's HTML report is opened
            Then the page shows that the run had no tag expression
            And that the run had no metadata

    Rule: The page's bar stays in view as the page scrolls

        Scenario: Page scrolled to its end
            Given the run's HTML report, unfolded throughout, is longer than the reader's window
            When the reader scrolls to the end of the page
            Then the page's bar is in view

    Rule: Every entry shows its status by name

        Scenario: Entries of every status
            Given a run's scenarios between them carry every status
            When the reader unfolds every feature and rule in the run's HTML report
            Then every feature, rule, scenario and example shows the report's name for its status
            And each example's status shows beside its row

    Rule: Every status says what it means

        Scenario: Status hovered over
            Given a run wrote its execution record
            When the reader hovers over a status in the run's HTML report
            Then the status shows what it says of a claim, in the acceptance report's words

    Rule: The run counts its scenarios by status

        Scenario: Scenarios of several statuses
            Given a run's scenarios carry some statuses and not others
            When the run's HTML report is opened
            Then the run's counts list each status a scenario carries, most severe first
            And no status that no scenario carries

        Scenario: Feature with scenarios inside and outside rules
            Given a feature has scenarios outside any rule and scenarios under rules
            When the run's HTML report is opened
            Then the run's counts tally every scenario in the feature, its rules' included

        Scenario: Run across several features
            Given a run's scenarios span several features
            When the run's HTML report is opened
            Then the run's counts tally every scenario in every feature

        Scenario: Parameterised scenario
            Given a parameterised scenario has examples of different statuses
            When the run's HTML report is opened
            Then the scenario counts once in the run's counts
            And counts under its own status

    Rule: Elements follow the specification's order

        Scenario: Several features
            Given a run's scenarios span several features
            When the run's HTML report is opened
            Then the features read in the specification's order

        Scenario: Feature of scenarios
            Given a feature has several scenarios, each with several steps
            When the reader unfolds the feature in the run's HTML report
            Then the feature's scenarios read in order
            And each scenario reads its steps in order

        Scenario: Feature with a Background
            Given a feature declares a Background
            When the reader unfolds the feature in the run's HTML report
            Then the Background reads before the feature's scenarios

        Scenario: Feature with rules
            Given a feature has several scenarios outside any rule, then several rules, each with several scenarios
            When the reader unfolds the feature and its rules in the run's HTML report
            Then the feature reads its scenarios outside any rule, then its rules, each in order
            And each rule reads its scenarios in order

        Scenario: Rule with a Background
            Given a feature's rule declares a Background
            When the reader unfolds the feature and the rule in the run's HTML report
            Then the rule's Background reads before the rule's scenarios

        Scenario: Parameterised scenario with several Examples sections
            Given a parameterised scenario has several Examples sections, each with several rows
            When the reader unfolds its feature in the run's HTML report
            Then the scenario's Examples sections read in order
            And each Examples section reads its rows in order

    Rule: Gherkin content reads as written

        Scenario: Feature of scenarios
            Given a feature has scenarios with steps, And and But among their keywords
            When the reader unfolds the feature in the run's HTML report
            Then the feature reads its keyword and name as written
            And each scenario reads its keyword and name as written
            And each step reads its keyword and text as written

        Scenario: Feature with a Background
            Given a feature declares a Background with a name, a description and steps
            When the reader unfolds the feature in the run's HTML report
            Then the Background reads its keyword, name, description and steps as written

        Scenario: Feature with rules
            Given a feature has rules
            When the reader unfolds the feature and its rules in the run's HTML report
            Then each rule reads its keyword and name as written

        Scenario: Rule with a Background
            Given a feature's rule declares a Background with a name, a description and steps
            When the reader unfolds the feature and the rule in the run's HTML report
            Then the rule's Background reads its keyword, name, description and steps as written

        Scenario: Parameterised scenario
            Given a parameterised scenario has placeholders in its steps
            And an Examples section with a name and columns beyond its first
            When the reader unfolds its feature in the run's HTML report
            Then the scenario reads its steps with their placeholders intact
            And the Examples section reads its keyword and name as written
            And the Examples section reads its header and each row's cells in order

        Scenario: Step with a data table
            Given a scenario has a step with a data table
            When the reader unfolds its feature in the run's HTML report
            Then the step reads the data table's rows in order, each with its cells in order
            And no row is set apart as a header

        Scenario: Step with a doc string
            Given a scenario has a step with a doc string that declares a media type
            And the doc string's content spans several lines with differing indentation
            When the reader unfolds its feature in the run's HTML report
            Then the step reads the doc string's content as written, its lines and indentation kept
            And the doc string's media type as written

        Scenario: Doc string without a media type
            Given a scenario has a step with a doc string that declares no media type
            When the reader unfolds its feature in the run's HTML report
            Then the step reads the doc string's content as written
            And shows no media type

        Scenario: Tagged and described elements
            Given a feature, its rules, its scenarios and their Examples sections each carry tags and a description
            And a description spans several lines with differing indentation
            When the reader unfolds the feature and its rules in the run's HTML report
            Then each element reads its tags and description as written
            And each description keeps its lines and their indentation

        Scenario: Feature written with alternative keywords
            Given a feature file declares its elements with alternative keywords where Gherkin offers them
            When the reader unfolds the feature and its rules in the run's HTML report
            Then the feature, its rules, its Backgrounds, its scenarios and their Examples sections each read their keyword as written

    Rule: Features and rules start folded

        Scenario: Page as opened
            Given a run's scenarios between them carry every status
            When the run's HTML report is opened
            Then every feature is folded, showing its name and its status
            And no feature's Gherkin shows

        Scenario: Unfolded feature's rules
            Given a feature has rules whose scenarios carry different statuses
            When the reader unfolds the feature in the run's HTML report
            Then each rule shows, folded to its name and its status
            And no rule's Gherkin shows

        Scenario: Unfolded feature
            Given a feature has scenarios outside any rule and scenarios under rules
            When the reader unfolds the feature and its rule in the run's HTML report
            Then the feature's Gherkin reads in full, every rule and scenario shown

    Rule: Unfolded entries fold from their own line

        Scenario: Scenario as its feature unfolds
            Given a scenario has steps
            When the reader unfolds its feature in the run's HTML report
            Then the scenario is unfolded, its steps shown

        Scenario: Unfolded entry's line
            Given the run's HTML report holds <an unfolded entry>
            When the reader selects the entry's line
            Then the entry shows its name and its status
            And nothing the entry holds shows

            Examples:
              | an unfolded entry |
              | a feature         |
              | a rule            |
              | a scenario        |

    Rule: Details start folded beneath their entry

        Scenario: Plain scenario
            Given a scenario under a rule is implemented
            When the reader unfolds its feature and its rule in the run's HTML report
            Then the scenario's details are folded beneath it

        Scenario: Parameterised scenario
            Given a parameterised scenario's examples are implemented, under a rule
            When the reader unfolds its feature and its rule in the run's HTML report
            Then each example's details are folded beneath its row

        Scenario: Scenario with no execution
            Given a scenario the run never executed
            When the reader unfolds its feature in the run's HTML report
            Then the scenario shows that it has no details

    Rule: A folded entry's information icon unfolds the entry along with its details

        Scenario: Folded entry's line
            Given the run's HTML report holds <a folded entry>
            When the reader selects the entry's line
            Then the entry unfolds
            And its details stay folded

            Examples:
              | a folded entry |
              | a feature      |
              | a rule         |
              | a scenario     |

        Scenario: Folded entry's information icon
            Given the run's HTML report holds <a folded entry>
            When the reader selects the entry's information icon
            Then the entry unfolds
            And its details unfold with it
            And the page's address does not change

            Examples:
              | a folded entry |
              | a feature      |
              | a rule         |
              | a scenario     |

    Rule: Headings follow the specification's structure

        Scenario: Folded features
            Given a run's scenarios span several features
            When the run's HTML report is opened
            Then each feature's name is a heading beneath the run's

        Scenario: Unfolded feature's headings
            Given a feature has scenarios outside any rule and scenarios under rules
            When the reader unfolds the feature and its rule in the run's HTML report
            Then each rule's name is a heading beneath the feature's
            And each scenario's name is a heading beneath its rule's
            And each scenario outside any rule has its name as a heading beneath the feature's

    Rule: Every fold opens from the keyboard alone

        Scenario: Fold
            Given the run's HTML report holds <a fold>
            When the reader unfolds it with the keyboard alone
            Then its content shows

            Examples:
              | a fold               |
              | a feature            |
              | a rule               |
              | a folded scenario    |
              | a scenario's details |
              | an example's details |
              | the run's logs       |
              | a feature's details  |
              | a rule's details     |
              | an error's stack     |
