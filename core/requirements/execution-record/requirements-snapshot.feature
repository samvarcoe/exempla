Feature: Execution Record - Requirements Snapshot
    User Story: As a stakeholder, I want the record to carry the requirements the run was checked against, so that it can be read on its own, later and elsewhere, without the repository it came from

    Notes:
      - The requirements set and its validation are specified in binding-validation/requirements-checked-before-any-test-runs.feature. This feature specifies the run event that carries it
      - Which scenarios a tag expression selects is specified in utils/gherkin/requirements/gherkin.feature
      - How metadata is validated is specified in configuration/run-scoped-configuration.feature, and how it is serialised in utils/serialiser/requirements/
      - How the report reads a snapshot feature with no binding event, with or without its test file, is specified in acceptance-report/every-scenario-accounted-for.feature
      - How Gherkin content is read from a feature file, including table cells and doc string indentation, is specified in utils/gherkin/requirements/gherkin.feature. This feature specifies the content the snapshot carries

    Out of scope:
      - Comments and line numbers
      - Gherkin dialects other than English

    Rule: The snapshot is on the record before any test executes

        Scenario: Run event opens the record
            Given executionRecordFile is configured
            When the test suite is executed
            Then the first event of the execution record is the run event
            And the run event carries the snapshot

    Rule: Every admitted feature file is in the snapshot, whether or not a test binds it

        Scenario: Feature file a test binds
            Given the requirements set holds a feature file a test binds
            When the test suite is executed
            Then the snapshot holds the feature with every scenario
            And the feature records its mirrored path

        Scenario: Feature file with no test file
            Given the requirements set holds a well-formed feature file with no test file
            When the test suite is executed
            Then the snapshot holds the feature with every scenario
            And the feature records its mirrored path

        Scenario: Feature files in path order
            Given the requirements declaration matches feature files in a directory and its subdirectories
            When the test suite is executed
            Then the snapshot holds the features in the order of their file paths

        Scenario: Feature structure in file order
            Given a feature has top-level scenarios, rules with scenarios and a parameterised scenario
            When the test suite is executed
            Then the snapshot feature holds its top-level scenarios in the feature file's order
            And its rules in the feature file's order, each holding its scenarios in the feature file's order
            And the parameterised scenario holds its Examples sections in the feature file's order, each holding its rows in the table's row order
            And a plain scenario holds no Examples sections

    Rule: Features record whether the test set holds their test file

        Scenario: Test file the run binds
            Given the test set holds a test file at a feature file's mirrored path
            And the run binds the test file
            When the test suite is executed
            Then the snapshot feature records that its test file exists

        Scenario: Test file the run does not load
            Given the test set holds a test file at a feature file's mirrored path
            And the run is narrowed to another test file
            When the test suite is executed
            Then the snapshot feature records that its test file exists

        Scenario: No test file at the mirrored path
            Given the test set holds no test file at a feature file's mirrored path
            And <what sits there> sits at the mirrored path below the test root
            When the test suite is executed
            Then the snapshot feature records that it has no test file

            Examples:
              | what sits there                                         |
              | nothing                                                 |
              | a file whose suffix the test declaration does not match |

    Rule: Gherkin content is carried as written

        Scenario: Element keywords
            Given a feature file declares its elements with alternative keywords where Gherkin offers them
            When the test suite is executed
            Then the snapshot feature, its rules, its Backgrounds, its scenarios and their Examples sections each record their keyword as written

        Scenario: Scenario steps
            Given a scenario has steps
            And no step has a doc string or a data table
            When the test suite is executed
            Then the snapshot scenario carries the steps in order
            And each step records its keyword as written
            And each step records its text as written
            And step keywords carry no trailing whitespace
            And no step carries a doc string or a data table

        Scenario: Steps with And and But keywords
            Given a scenario has steps with And and But keywords
            When the test suite is executed
            Then each such step records And or But as its keyword, not the semantic keyword it continues

        Scenario: Step with a doc string
            Given a scenario has a step with a doc string that declares a media type
            When the test suite is executed
            Then the step records the doc string's content as written
            And the step records the doc string's media type as written

        Scenario: Doc string without a media type
            Given a scenario has a step with a doc string that declares no media type
            When the test suite is executed
            Then the step records the doc string's content as written
            And the doc string's media type is null

        Scenario: Step with a data table
            Given a scenario has a step with a data table
            When the test suite is executed
            Then the step records the data table's rows in order
            And each row records its cells in order
            And no row is set apart as a header

        Scenario: Parameterised scenario steps
            Given a feature has a parameterised scenario
            And placeholders appear in its step text, in a step's data table and in a step's doc string
            When the test suite is executed
            Then the snapshot scenario carries the steps with their placeholders intact
            And the data table's cells carry their placeholders intact
            And the doc string's content carries its placeholders intact

        Scenario: Examples sections
            Given a parameterised scenario has two Examples sections, each with columns beyond its first
            And the first section has a name
            And the second section has no name
            When the test suite is executed
            Then the snapshot scenario carries both Examples sections in the feature file's order
            And each section records its table's header and rows in the table's order
            And each row records its name and every cell in order, its name's cell included
            And the first section records its name as written
            And the second section records an empty name

        Scenario: Tagged elements
            Given a feature has tags on the feature
            And tags on a rule
            And tags on a scenario under that rule
            And tags on the scenario's Examples section
            When the test suite is executed
            Then the snapshot feature carries the feature's tags
            And the rule carries the rule's tags
            And the scenario carries only the scenario's own tags
            And the Examples section carries only its own tags

        Scenario: Described elements
            Given a feature has description text under the feature
            And description text under a rule
            And description text under a scenario
            And description text under the scenario's Examples section
            And the feature's description spans multiple lines with differing indentation
            When the test suite is executed
            Then the snapshot feature carries the feature's description as written
            And the rule carries the rule's description as written
            And the scenario carries the scenario's description as written
            And the Examples section carries its description as written
            And each description is recorded without its common leading indentation

        Scenario: Elements without tags or descriptions
            Given a feature has no tags on any element
            And no description text on any element
            When the test suite is executed
            Then the snapshot feature, its rules, its scenarios and their Examples sections carry empty tags
            And the snapshot feature, its rules, its scenarios and their Examples sections carry empty descriptions

        Scenario: Feature with a Background
            Given a feature file declares a feature Background with a name and description text
            When the test suite is executed
            Then the snapshot feature carries the Background's name, description, and steps as written
            And the description is recorded without its common leading indentation
            And no rule or scenario carries the Background's content

        Scenario: Rule with a Background
            Given a feature file declares a Background in a rule
            And the Background has a name and description text
            When the test suite is executed
            Then the snapshot rule carries the Background's name, description, and steps as written
            And neither the feature nor any scenario carries the Background's content

        Scenario: Elements without Backgrounds
            Given a feature file declares no Background on any element
            When the test suite is executed
            Then the snapshot feature carries no Background content
            And its rules carry no Background content

    Rule: The tag filter shapes the snapshot as it shapes the run

        Scenario: Implemented scenario excluded by the tag expression
            Given a feature contains an implemented scenario that is excluded by the tag expression
            When the test suite is executed
            Then the snapshot feature does not hold the scenario

        Scenario: Unimplemented scenario excluded by the tag expression
            Given a feature contains an unimplemented scenario that is excluded by the tag expression
            When the test suite is executed
            Then the snapshot feature does not hold the scenario

        Scenario: Rule with all scenarios excluded by the tag expression
            Given all scenarios under a rule are excluded by the tag expression
            When the test suite is executed
            Then the snapshot feature holds no such rule

        Scenario: Feature with every scenario excluded by the tag expression
            Given every scenario in a feature is excluded by the tag expression
            When the test suite is executed
            Then the snapshot holds no such feature

        Scenario: Snapshot and binding event under one tag expression
            Given the tag expression excludes some implemented scenarios and some unimplemented scenarios of a feature a test binds
            When the test suite is executed
            Then the snapshot feature's scenarios are exactly the union of the binding event's bound and unimplemented sets

    Rule: The run event carries the tag expression as configured

        Scenario: No tag expression configured
            Given executionRecordFile is configured
            And no tag expression is configured
            When the test suite is executed
            Then the run event records an empty tag expression

        Scenario: Tag expression configured
            Given executionRecordFile is configured
            And a tag expression is configured
            When the test suite is executed
            Then the run event records the tag expression as configured

    Rule: The run event carries the metadata as declared

        Scenario: No metadata configured
            Given executionRecordFile is configured
            And no metadata is configured
            When the test suite is executed
            Then the run event records empty metadata

        Scenario: Metadata with nested structure
            Given executionRecordFile is configured
            And metadata is configured with a nested JSON object
            When the test suite is executed
            Then the run event records the metadata exactly as declared

        Scenario: Metadata containing a value with its own JSON form
            Given executionRecordFile is configured
            And metadata is configured containing a value that defines its own JSON form
            When the test suite is executed
            Then the run event records that value in its JSON form

        Scenario: Metadata containing an Error
            Given executionRecordFile is configured
            And metadata is configured containing an Error wrapping an Error cause and carrying own enumerable properties
            When the test suite is executed
            Then the run event records the error's name, message and stack trace in the error's place
            And the recorded error's cause records the cause's name, message and stack trace
            And the recorded error records its own enumerable properties

        Scenario: Metadata mutated after configuration
            Given executionRecordFile is configured
            And metadata is configured
            And the metadata object is mutated after configuration
            When the test suite is executed
            Then the run event records the metadata exactly as declared
