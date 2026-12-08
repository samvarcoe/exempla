# HTML Report

The contract for rendering an [acceptance report](./acceptance-report.md) as a page that people read: the feature files, annotated with what the run showed. The behavioural claims are specified in [tools/html-report/requirements/](../../tools/html-report/requirements/).

## The operation

```typescript
import { writeFileSync } from 'node:fs';
import { acceptanceReport } from 'exempla';
import { htmlReport } from 'exempla/html-report';

writeFileSync('output/acceptance.html', htmlReport(acceptanceReport('output/acceptance.jsonl')));
```

Every [example project](../../examples/) renders its runs this way, with `npm run report`.

```typescript
declare function htmlReport(report: AcceptanceReport): string;
```

- The call returns a whole HTML document as a string and writes nothing. Where the page goes is the caller's choice.
- The page is one file. Its styles, script and icons are inline, and it makes no request, so it reads the same opened from disk as served.
- Text from the report always displays as written: Gherkin, log messages and their detail, errors and metadata. None of it runs or renders as markup.
- Every instant reads in UTC, whatever the time zone of the machine that renders or opens the page.
- The folding controls, the status filter and a folded entry's information icon need the page's inline script. Where a viewer blocks it, the page shows every scenario, and each entry folds and unfolds from its line.

Claims: the operation and the file in [a-page-to-pass-around.feature](../../tools/html-report/requirements/a-page-to-pass-around.feature), and the folding controls in [folding.feature](../../tools/html-report/requirements/folding.feature).

## Anchors

Every feature, rule, scenario and example has an anchor, so a link can open the page at it. A script that holds the acceptance report can build the link from the report alone, without the page:

```
#feature:<name>/rule:<name>/scenario:<name>/example:<name>
```

- Each `<name>` is the entry's `name` in the report, passed through `encodeURIComponent`.
- A level the entry does not sit under is left out. A scenario outside any rule has no `rule:` level, and only an example has an `example:` level.
- The anchor is the same in every run, as long as the names stay the same.
- Opening a link unfolds every fold around its entry.

For the README's feature, the scenario *Email address already registered*, under the rule *Invalid registrations create no account*:

```
output/acceptance.html#feature:User%20Registration/rule:Invalid%20registrations%20create%20no%20account/scenario:Email%20address%20already%20registered
```

Executions and spans have no anchors. A link goes to their scenario or example.

Claims: anchors and the links beside each name in [a-page-to-pass-around.feature](../../tools/html-report/requirements/a-page-to-pass-around.feature).

## The status filter

A reader filters the page to the scenarios whose status they select, from the run's counts or the bar's *Status* menu. The page's address follows the selection, so a link can open the page filtered:

```
#<anchor>?status=<status>,<status>
```

- The filter comes after the [anchor](#anchors), written as a query string. A link to the whole page has no anchor, so its filter follows `#` directly.
- `status` lists the selected statuses by their names in the report, separated by commas. Without it, no status is selected and the page shows every scenario.
- Anchor names are percent-encoded, so the first raw `?` in the fragment starts the filter.
- A status name or parameter the page does not recognise is ignored, and the rest of the filter still applies.
- An address with an anchor opens at that entry, with the filter applied.

For the README's run, only the blocked and failed scenarios:

```
output/acceptance.html#?status=failed,blocked
```

The same filter, opened at the blocked scenario:

```
output/acceptance.html#feature:User%20Registration/rule:Invalid%20registrations%20create%20no%20account/scenario:Email%20address%20already%20registered?status=failed,blocked
```

Claims: in [filtering-by-status.feature](../../tools/html-report/requirements/filtering-by-status.feature).
