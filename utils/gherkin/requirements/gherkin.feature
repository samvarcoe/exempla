Feature: Gherkin Parsing
    User Story: As a contributor, I want to parse Gherkin feature files and extract scenarios so that tests can be linked to requirements

    Notes:
      - No error names the file path. Each message names the problem or the offending element, and the caller adds the path (core/requirements/binding-validation/)

    Out of scope:
      - Comments and line numbers
      - Gherkin dialects other than English
      - Validating step wording, Examples header names or placeholder use

    Rule: Feature definitions are extracted from files

        Scenario: Feature file exists
            Given a feature file exists at the specified path
            When the feature definition is extracted
            Then the feature definition is returned
            And the definition carries the feature's name

        Scenario: Feature file does not exist
            Given no file exists at the specified path
            When the feature definition is extracted
            Then an error is thrown: "Feature file not found"

        Scenario: No feature defined in file
            Given a file exists at the specified path but does not contain a feature definition
            When the feature definition is extracted
            Then an error is thrown: "No feature found in file"

        Scenario: Malformed syntax
            Given a file exists at the specified path but contains malformed Gherkin syntax
            When the feature definition is extracted
            Then an error is thrown: "Failed to parse feature file"
            And the cause is: "[the underlying parser error]"

    Rule: The definition carries the feature's structure

        Scenario: Top-level scenarios
            Given a feature contains only top-level scenarios
            When the feature definition is extracted
            Then all top-level scenarios are returned
            And no rules are returned

        Scenario: Scenarios nested within rules
            Given a feature contains scenarios nested within rules
            When the feature definition is extracted
            Then each rule is returned with its name
            And each rule is returned with its scenarios
            And the top-level scenarios are returned separately

        Scenario: Backgrounds at the feature level and within rules
            Given a feature contains a Background at the feature level
            And Backgrounds within rules
            When the feature definition is extracted
            Then the feature is returned with its Background
            And each rule is returned with its Background

    Rule: Names are unique within their scope

        A scenario's scope is the feature's top level or its enclosing rule.
        Rules always scope to the feature.

        Scenario: Duplicate rule names
            Given a feature contains rules with duplicate names
            When the feature definition is extracted
            Then an error is thrown: "Feature: \"[feature name]\" contains rules with duplicate names: [duplicate rule names]"

        Scenario: Duplicate scenario names at the top level
            Given a feature contains top-level scenarios with duplicate names
            When the feature definition is extracted
            Then an error is thrown: "Feature: \"[feature name]\" contains scenarios with duplicate names: [duplicate scenario names]"

        Scenario: Duplicate scenario names within a rule
            Given a feature contains a rule with scenarios with duplicate names
            When the feature definition is extracted
            Then an error is thrown: "Rule: \"[rule name]\" contains scenarios with duplicate names: [duplicate scenario names]"

        Scenario: Shared scenario name across scopes
            Given a feature contains scenarios with the same name in different scopes
            When the feature definition is extracted
            Then the feature definition is returned
            And each scenario is returned in its own scope

    Rule: Extracted elements carry their content as written in the file

        Scenario: Element keywords
            Given a feature file declares an element with the keyword <element keyword>
            When the feature definition is extracted
            Then the element carries its keyword as written, without its colon

            Examples:
              | element keyword   |
              | Feature           |
              | Business Need     |
              | Ability           |
              | Rule              |
              | Background        |
              | Scenario          |
              | Example           |
              | Scenario Outline  |
              | Scenario Template |
              | Examples          |
              | Scenarios         |

        Scenario: Scenario steps
            Given a feature contains scenarios with steps that include And and But keywords
            And no step has a doc string or a data table
            When the feature definition is extracted
            Then each scenario is returned with its steps in order
            And each step carries its keyword as written
            And each step carries its text as written
            And step keywords carry no trailing whitespace
            And the And and But keywords are not normalised to their semantic keywords
            And no step carries a doc string or a data table

        Scenario: Step with a data table
            Given a scenario has a step with a data table
            When the feature definition is extracted
            Then the step carries the data table's rows in order
            And each row carries its cells in order
            And no row is set apart as a header

        Scenario: Step with a doc string
            Given a scenario has a step with a doc string delimited by <a doc string delimiter>
            And the doc string declares a media type
            And the doc string has lines indented beyond its opening delimiter
            When the feature definition is extracted
            Then the step carries the doc string's content as written
            And each line of the content loses only the indentation of the opening delimiter
            And the content carries no delimiter
            And the step carries the doc string's media type as written

            Examples:
              | a doc string delimiter |
              | triple double quotes   |
              | triple backticks       |

        Scenario: Doc string without a media type
            Given a scenario has a step with a doc string that declares no media type
            When the feature definition is extracted
            Then the step carries the doc string's content as written
            And the doc string's media type is null

        Scenario: Elements with tags
            Given a feature has tags
            And a rule has tags
            And a scenario has tags
            And the scenario's Examples section has tags
            When the feature definition is extracted
            Then the feature is returned with its tags as written
            And the rule is returned with its tags as written
            And the scenario is returned with its tags as written
            And the Examples section is returned with its tags as written

        Scenario: Elements with descriptions
            Given a feature contains description text under the feature
            And description text under a rule
            And description text under a scenario
            And description text under the scenario's Examples section
            And the feature's description spans multiple lines with differing indentation
            When the feature definition is extracted
            Then the feature is returned with its description as written
            And the rule is returned with its description as written
            And the scenario is returned with its description as written
            And the Examples section is returned with its description as written
            And each description is returned without its common leading indentation

        Scenario: Elements without descriptions
            Given a feature contains no description text under any element
            When the feature definition is extracted
            Then the feature is returned with an empty description
            And rules are returned with empty descriptions
            And scenarios are returned with empty descriptions
            And Examples sections are returned with empty descriptions

        Scenario: Examples sections
            Given a scenario has two Examples sections
            And the first section has a name
            And the second section has no name
            When the feature definition is extracted
            Then the scenario is returned with both Examples sections in the file's order
            And each section carries its table's header and rows in the file's order
            And each row carries every cell in order, its name's cell included
            And the first section carries its name as written
            And the second section carries an empty name

        Scenario: Table cells
            Given a scenario has <a table> whose cells are padded with whitespace and contain escape sequences
            When the feature definition is extracted
            Then each cell is returned without its surrounding whitespace
            And each escape sequence is returned as the character it stands for

            Examples:
              | a table                  |
              | an Examples table header |
              | an Examples table row    |
              | a step's data table      |

        Scenario: Placeholders in a parameterised scenario
            Given a scenario has an Examples table
            And placeholders appear in its step text, in a step's data table and in a step's doc string
            When the feature definition is extracted
            Then the step text carries its placeholders unexpanded
            And the data table's cells carry their placeholders unexpanded
            And the doc string's content carries its placeholders unexpanded

        Scenario: Background content
            Given a feature contains a Background with a name and description text
            And the Background has steps
            When the feature definition is extracted
            Then the Background is returned with its name as written
            And the Background is returned with its description as written
            And the description is returned without its common leading indentation
            And the Background is returned with its steps in order, carried as scenario steps are

        Scenario: Elements without Backgrounds
            Given a feature contains no Backgrounds
            When the feature definition is extracted
            Then the feature is returned without a Background
            And rules are returned without Backgrounds

    Rule: Example names are extracted with their scenario

        Scenario: Scenario with an Examples table
            Given a feature contains a scenario with an Examples table
            When the feature definition is extracted
            Then the scenario is returned with one example name per entry in the table body
            And each example name is taken from the row's first-column cell
            And the header row does not contribute an example name

        Scenario: Scenario with multiple Examples tables
            Given a feature contains a scenario with multiple Examples tables
            When the feature definition is extracted
            Then the scenario is returned with the example names of all its tables as a single set

        Scenario: Scenario without an Examples table
            Given a feature contains a scenario without an Examples table
            When the feature definition is extracted
            Then the scenario is returned with no example names
            And the scenario is returned with no Examples sections

    Rule: Every Examples table defines at least one row

        Scenario: Header-only Examples table
            Given a feature contains a scenario with a header-only Examples table <table context>
            When the feature definition is extracted
            Then an error is thrown: "Scenario: \"[scenario name]\" contains an Examples table without any rows"

            Examples:
              | table context               |
              | as its only table           |
              | alongside a populated table |

    Rule: A scenario's Examples rows have unique, non-blank names

        Scenario: Duplicate row names
            Given a feature contains a scenario with duplicate Examples row names <duplicate location>
            When the feature definition is extracted
            Then an error is thrown: "Scenario: \"[scenario name]\" contains Examples rows with duplicate names: [duplicate row names]"

            Examples:
              | duplicate location |
              | in the same table  |
              | across two tables  |

        Scenario: Blank row name among valid rows
            Given a feature contains a scenario with valid Examples rows
            And a row with <a blank name>
            When the feature definition is extracted
            Then an error is thrown: "Scenario: \"[scenario name]\" contains an Examples row without a name"

            Examples:
              | a blank name           |
              | an empty name          |
              | a whitespace-only name |

        Scenario: Blank row name in the only row
            Given a feature contains a scenario whose only Examples row has a blank name
            When the feature definition is extracted
            Then an error is thrown: "Scenario: \"[scenario name]\" contains an Examples row without a name"

    Rule: Example names are extracted under every scenario keyword

        Scenario: Plain scenario under each keyword
            Given a feature contains a scenario without an Examples table declared with the keyword <scenario keyword>
            When the feature definition is extracted
            Then the scenario is returned with no example names

            Examples:
              | scenario keyword  |
              | Scenario          |
              | Example           |
              | Scenario Outline  |
              | Scenario Template |

        Scenario: Parameterised scenario under each keyword
            Given a feature contains a scenario with an Examples table declared with the keyword <scenario keyword>
            When the feature definition is extracted
            Then the scenario is returned with its example names

            Examples:
              | scenario keyword  |
              | Scenario          |
              | Example           |
              | Scenario Outline  |
              | Scenario Template |

    Rule: Scenarios are marked for execution by the tag expression

        Scenario: Matching scenario tags
            Given a feature contains a tagged scenario
            When the feature definition is extracted with a tag expression matching the scenario's tags
            Then the scenario is marked for execution

        Scenario: Non-matching scenario tags
            Given a feature contains a tagged scenario
            When the feature definition is extracted with a tag expression not matching the scenario's tags
            Then the scenario is returned
            And the scenario is not marked for execution

        Scenario: Tags inherited from the feature
            Given a tagged feature contains an untagged scenario
            When the feature definition is extracted with a tag expression matching the feature's tags
            Then the scenario is marked for execution

        Scenario: Tags inherited from a rule
            Given a tagged rule contains an untagged scenario
            When the feature definition is extracted with a tag expression matching the rule's tags
            Then the scenario is marked for execution

        Scenario: Tags combined across levels
            Given a tagged feature contains a tagged rule
            And the rule contains a tagged scenario
            When the feature definition is extracted with a tag expression requiring the tags of all three elements
            Then the scenario is marked for execution

        Scenario: Tags on an Examples section
            Given a feature contains a scenario whose Examples section is tagged
            When the feature definition is extracted with a tag expression matching only the Examples section's tags
            Then the scenario is returned
            And the scenario is not marked for execution

        Scenario: No tag expression
            Given a feature contains tagged and untagged scenarios
            When the feature definition is extracted without a tag expression
            Then every scenario is marked for execution

        Scenario: Invalid tag expression
            When the feature definition is extracted with an invalid tag expression
            Then an error is thrown: "Failed to parse tag expression: \"[tag expression]\""
            And the cause is: "[the underlying parser error]"
