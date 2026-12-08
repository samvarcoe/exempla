# Gherkin Parsing

## Motivation

Exempla reads feature files, extracts their scenarios, and checks that the test code matches the declared requirements. Something must turn a `.feature` file into structured data Exempla can compare against registered tests.

Binding validation reaches down to examples. A parameterised scenario's `Examples:` table names the examples its tests must cover, and Exempla matches `scenario.each()` entries against the table's rows.

The extraction also feeds the [snapshot](../../core/design/execution-record.md#story-requirements-snapshot). The `run` event carries the Gherkin content of every feature the tag expression selects, as written. That content comes from here. Whatever the snapshot promises downstream, the extraction must promise the snapshot.

Cucumber's AST is shaped for Cucumber: location metadata, ids and message types no consumer reads. Without a boundary, those shapes leak into every module that reads a feature file.

## Story: Gherkin Parsing

As a contributor, I want to parse Gherkin feature files and extract scenarios so that tests can be linked to requirements

### Acceptance Criteria

- AC1: A feature definition is extracted from a feature file
- AC2: A missing file is rejected with a distinct error
- AC3: A file containing no feature is rejected with a distinct error
- AC4: Malformed Gherkin is rejected with a distinct error
- AC5: Scenarios are extracted from features
- AC6: Scenarios nested within rules are extracted
- AC7: Scenarios with duplicate names in the same scope are rejected, with an error naming the scope
- AC8: The extracted structure preserves each rule's name
- AC9: The extracted structure preserves each rule's tags
- AC10: The extracted structure preserves each rule's scenarios
- AC11: Features containing rules with duplicate names are rejected
- AC12: A parse failure carries the underlying error as its cause: the diagnostics are never discarded
- AC13: Scenarios in different scopes may share a name

### Specifications

| Requirement | Test |
|---|---|
| [`gherkin.feature`](requirements/gherkin.feature) | [`gherkin.spec.ts`](tests/acceptance/specs/gherkin.spec.ts) |

## Story: Examples Extraction

As a contributor, I want a scenario's Examples rows extracted and validated with the feature definition, so that binding validation can match tests to individual examples

### Acceptance Criteria

- AC1: Each scenario's example names are extracted with the feature definition
- AC2: A scenario without Examples rows yields no example names
- AC3: All Examples tables under one scenario are flattened into a single set of example names
- AC4: An example name is taken from its row's first-column cell
- AC5: The header row is never a data row
- AC6: Duplicate row names within a scenario are rejected
- AC7: Blank row names (empty or whitespace-only) are rejected
- AC8: Example names are extracted alike under every scenario keyword, with or without Examples tables
- AC9: A header-only Examples table (no data rows) is rejected

### Notes

- Matching examples against the extracted rows belongs to [binding-validation](../../core/design/binding-validation.md); generating tests from examples belongs to [the test API](../../core/design/test-api.md#story-parameterised-scenarios)

### Specifications

| Requirement | Test |
|---|---|
| [`gherkin.feature`](requirements/gherkin.feature) | [`gherkin.spec.ts`](tests/acceptance/specs/gherkin.spec.ts) |

## Story: Gherkin Content Extraction

As a contributor, I want the extracted feature definition to carry the Gherkin content of every feature, rule and scenario, so that downstream consumers can render requirements without re-reading the file

### Acceptance Criteria

- AC1: Extracted scenarios carry each step's keyword as written in the file
- AC2: Extracted scenarios carry each step's text as written in the file
- AC3: Extracted features carry their description text as written
- AC4: Extracted rules carry their description text as written
- AC5: Extracted scenarios carry their description text as written
- AC6: A feature, rule, scenario or Examples section without a description yields an empty description
- AC7: Placeholder text is not expanded, in step text, data tables or doc strings
- AC8: `And`/`But` keywords are not normalised
- AC9: Extracted features, rules, Backgrounds, scenarios and Examples sections carry their keyword as written
- AC10: Extracted scenarios carry each Examples section whole: its keyword, name, description, tags, header and every row's cells, in the file's order
- AC11: Extracted steps carry their data table's rows and cells as written
- AC12: Extracted steps carry their doc string's content and media type as written

### Notes

- The content serves the [snapshot](../../core/design/execution-record.md#story-requirements-snapshot) (Requirements Snapshot AC6), whose design decisions say why it is carried as it is: Examples sections whole, a row's cells with its name, a data table as rows only, a doc string's media type without its delimiter, and no comments or line numbers

### Specifications

| Requirement | Test |
|---|---|
| [`gherkin.feature`](requirements/gherkin.feature) | [`gherkin.spec.ts`](tests/acceptance/specs/gherkin.spec.ts) |

## Story: Scenario Selection

As a contributor, I want extracted scenarios marked for execution against a tag expression, so that consumers can select tests without re-deriving the document's tag inheritance

### Acceptance Criteria

- AC1: Every extracted scenario is marked as selected or not by the tag expression
- AC2: A scenario is evaluated against its own tags combined with those of its feature and enclosing rule, never its Examples sections' tags
- AC3: When no tag expression is supplied, every scenario is marked for execution
- AC4: An invalid tag expression is rejected with a distinct error

### Specifications

| Requirement | Test |
|---|---|
| [`gherkin.feature`](requirements/gherkin.feature) | [`gherkin.spec.ts`](tests/acceptance/specs/gherkin.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Owned definition types | Extraction returns the module's own definition types, mapped field by field from the AST | A projection carries exactly what consumers read, so no Cucumber type crosses the interface. Rejected: re-exporting or extending the `@cucumber/messages` types, which drags location and id metadata into every consumer |
| A step is not a definition | Features, rules, scenarios and backgrounds take the `Definition` suffix; a step is plain `Step` | Those four form the document's structure. A step is content inside one of them. Rejected: `StepDefinition` for symmetry, which reuses the name of Cucumber's glue layer, the layer this project defines itself against |
| Selection marks, never filters | Every scenario carries `execute`, computed at extraction (Scenario Selection AC1, AC2) | Tag inheritance follows the document structure, which only this module walks. Rejected: filtering unselected scenarios out, since structural validation needs the full set whatever the run selects. Rejected: exposing effective tags for the consumer to evaluate, which re-derives selection in every consumer |
| The tag expression is a string | `getFeatureDefinition` parses the expression on every call | A parsed expression would carry a Cucumber type across the boundary, and a parse per file is cheap. A direct call then rejects an invalid expression (Scenario Selection AC4); in a run, core has already rejected it when the run opened. Rejected: core passing its parsed expression, saving one parse per file |
| Names unique per scope | Scenario names are unique within the feature's top level or their rule (Gherkin Parsing AC7, AC13) | Everything that identifies a scenario keys on its coordinates, and Gherkin never required file-wide uniqueness. A rule's context legitimately tells same-named scenarios apart. Rejected: file-wide uniqueness, a constraint nothing needs |
| Examples hygiene at extraction | Header-only tables and blank or duplicate row names are rejected for every scenario, implemented or not (Examples Extraction AC6, AC7, AC9) | These are defects in the document, detectable with no test code, like duplicate scenario names. Rejected: leaving them to binding validation, which pairs only scenarios implemented with `scenario.each()` and allows a row with no test, so the mistake would pass silently |
| Examples tables flattened | A scenario's example names are the union of its tables' rows (Examples Extraction AC3) | Splitting rows across tables is presentational: each row still names one example of the scenario, and each section is carried whole as content (Gherkin Content Extraction AC10). Duplicates are checked across the union, as scenario names are within a scope. Rejected: names unique per table, which lets two examples of one scenario share a coordinate |
| Names live on the rows | A scenario's example names are read from the rows of its Examples sections. The definition carries no separate list of names | Each row carries its name beside its cells, so the name has one home. Rejected: a flat list of names beside the sections, which states every name twice. Cost: a consumer flattens the tables to list a scenario's names |
| Errors carry no file path | Every message names the problem or the offending element | Core holds the path it passed and appends it once, as `<problem> [<path>]`. Rejected: embedding the path, which either duplicates the caller's or forces two formats |
| One wrapper, the cause attached | Whatever fails while reading or parsing the file becomes the cause of one `Failed to parse feature file` error (Gherkin Parsing AC12) | The cause carries the parser's line and column, or the read error's code, so the wrapper need not classify. Rejected: a distinct error per read failure (a directory, a permissions error), a classification the cause already provides |

## Out of Scope

- **Step semantics.** Steps, data tables and doc strings are extracted as content. Nothing matches or interprets them.
- **Tags on an Examples section selecting rows.** They are extracted as content, but every row of a scenario is selected with the scenario, so a section's tags select nothing.
- **Placeholder validation.** Step wording, header names and placeholder use are the author's discipline, not validated structure.
