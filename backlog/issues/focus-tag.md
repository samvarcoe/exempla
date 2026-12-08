# A `@focus` tag, now that the requirements set is read whole

## Idea

A developer working on one scenario wants to run it alone, without editing the tag expression. A `@focus` tag on a scenario, rule or feature would restrict the run to everything carrying it. With no `@focus` anywhere, the tag expression applies as usual.

Today the same result needs two edits: tag the scenario `@wip` and set the configuration's expression to `@wip`, then undo both.

## Why it is feasible now

Whether any scenario carries `@focus` is a fact about the whole requirements set. An earlier design ruled the tag out because selection happened per file, at registration, where each `specification()` call knows only its own file and parallel workers are isolated.

That no longer holds. The run reads and tag-filters the whole requirements set once, at the plug-in moment, before any worker exists, and writes the selection to the record as the snapshot ([requirements set](../../core/design/binding-validation.md), [execution record](../../core/design/execution-record.md#story-requirements-snapshot)). A corpus-wide `@focus` check fits at that moment, and every worker inherits its outcome.

## Questions for the design phase

- How `@focus` combines with a configured tag expression: replaces it, or intersects with it.
- Whether a focused run should be refused in CI, as several runners do, so a stray tag never narrows a release run silently.
- What the record and the report say about a focused run, so a narrowed report is never read as a whole one ([acceptance report](../../core/design/acceptance-report.md), *The report takes no scope*).
- Whether `@focus` reserves a tag name, and what happens to a project already using it.

## Done when

It is designed, specified and built as a feature, or is rejected with a reason recorded in the tag-filtering design's Out of Scope.
