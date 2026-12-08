# Tag Filtering

## Motivation

Tags in feature files mark scenarios with metadata (`@smoke`, `@slow`, `@wip`), and a tag expression selects which subset runs. Without tag filtering, authors fall back on the runner's title filter (Mocha's `--grep`, Vitest's `-t`), which matches test title strings. That pushes filter tokens into scenario names:

```typescript
scenario('[smoke] New user signs up with valid details', async ({ given }) => {
    // ...
});

scenario('[slow][api] Bulk import processes 10,000 records', async ({ given }) => {
    // ...
});
```

```bash
npx mocha --grep '\[smoke\]'
```

The names now carry filtering baggage that has nothing to do with the behaviour they describe. The tokens clutter the output, make feature files harder to read, and couple the naming of requirements to the mechanics of selection. A title filter is text matching: it knows nothing of metadata, inheritance or boolean logic. The other workarounds are no better: commenting out scenarios (easy to forget, invisible to CI), splitting files along filtering lines rather than domain lines, or running everything and scanning for the results that matter.

Cucumber's tags keep the filtering concern out of the names. Tags live in the feature file beside the specification, so anyone who reads it sees that a scenario is `@smoke` or `@slow`. Tag expressions give proper boolean logic (`and`, `or`, `not`, parentheses), and tags cascade: a tag on a feature applies to every scenario in it. A CI pipeline can run `@smoke` on every push and everything nightly; a developer can focus on `@wip`. Selection becomes explicit, auditable, and independent of file layout and naming.

## Story: Tag Filtering

As a tester, I want to be able to use tag expressions so that I can control which tests are executed based on the tags that are applied in the feature files

### Acceptance Criteria

- AC1: Scenarios matching the tag expression run
- AC2: Scenarios not matching the tag expression do not run
- AC3: Exempla honours the scenario selection computed at extraction, a rule's tags included; the tag-inheritance cases are specified with [Scenario Selection](../../utils/gherkin/design.md#story-scenario-selection)
- AC4: When no tag expression is configured, every scenario runs
- AC5: An invalid tag expression is rejected when configuration is applied
- AC6: Tag filtering applies to a parameterised scenario as a whole: all of its examples run or none do
- AC7: A rule or feature whose every scenario is excluded does not run, its hooks included
- AC8: A tag expression admitting no scenario in the requirements set is rejected when configuration is applied
- AC9: Tag filtering applies to scenarios with no test exactly as to tests: an excluded scenario leaves no trace

### Specifications

| Requirement | Test |
|---|---|
| [`tag-filtering.feature`](../requirements/tag-filtering.feature) | [`tag-filtering.spec.ts`](../tests/acceptance/specs/tag-filtering.spec.ts) |

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Selected by Cucumber tags | Scenarios are selected by tags in the feature file and a Cucumber tag expression | Selection metadata stays out of scenario names and sits where everyone who reads the specification sees it, with boolean logic and inheritance. Cucumber's own parser keeps the syntax Cucumber's, so its docs are the reference. Rejected: the runner's title filter, which puts filter tokens in the names |
| An excluded scenario leaves no trace | It is not registered with the framework and is absent from the snapshot (AC2) | Exclusion means "not in this run": a `@smoke` run of 50 scenarios should show 50 results. Rejected: registering excluded scenarios as placeholder or skipped tests, which conflates exclusion with the run's own reasons for not running a test and buries the selected set |
| An emptied feature or rule registers as a skipped suite | A rule or feature whose every scenario is excluded registers as a skipped suite: its callback runs, and the framework never enters it | An emptied feature or rule must leave no trace, as its scenarios do, so none of its hooks may run. Rejected: not registering it, which either leaves its callback unrun, so its bindings go unvalidated, or runs it outside any suite, where a hook it declares attaches to the parent |
| A parameterised scenario is selected whole | All its examples run or none do (AC6) | Its examples share one structure; excluding some contradicts that premise. Rejected: tags on individual `Examples:` tables, which the parser preserves, to filter groups of rows |
| A run admitting nothing fails | The run fails when it opens, naming the expression (AC8) | A run that selects no scenario can demonstrate nothing, and an expression that matches no tag is almost always mistyped. Rejected: opening the run, which most runners pass with no test run and whose report holds no claim. Cost: a job whose tag no scenario carries yet fails until one does |
| The tag expression applies to placeholders | An excluded scenario leaves no placeholder (AC9) | Exclusion means "not in this run" whether or not a test exists yet: a `@smoke` run should show the smoke set and its own gaps, not every gap in the suite. Rejected: placeholders for every unbound scenario whatever the filter |
| Validated before filtering | Every binding is matched against the whole feature file, then the tag expression selects | A misspelled name is a structural error whatever this run selects. Rejected: validating only the selected scenarios, which lets a filter hide a broken binding until a run selects it |

## Out of Scope

- **Per-file tag expressions.** One expression applies to the whole run, so the record states one selection.
- **A command-line flag or environment variable.** The expression is set in the configuration file, which can read `process.env` itself, as the example project does.
- **Custom tag semantics.** Tags decide which scenarios run, never how they are interpreted.
- **Tag-based reporting or grouping.** The [snapshot](./execution-record.md#story-requirements-snapshot) carries tags where they are written; a consumer that wants a view by tag computes it from the report.
