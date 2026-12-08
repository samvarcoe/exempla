# HTML Report

## Motivation

Exempla rests on two promises: requirements written collaboratively, and results shaped like the requirements. The [acceptance report](../../core/design/acceptance-report.md) carries the second, but it is a return value. Reading it means writing code, so the stakeholders it serves cannot read it, and the collaboration ends where the run begins.

Take the [example project](../../examples/)'s run. A delivery lead asks whether registration works. The runner says one test failed. The report says more: one claim passed, and *Email address already registered* is `blocked`, because its Given could not reach the database. The system's behaviour was never contradicted. But the only way to see that is to read the JSON, or to write a script that walks it. Every team that wants that answer in front of its stakeholders writes its own viewer, and each one draws a different line around the same data.

The HTML report is that viewer, built once. It renders the feature files, annotated with what the run showed, as a single page. A stakeholder reads it as a requirements document with evidence attached. A tester reads the same page to find why a claim did not pass. It is a tool in its own right, and a reference implementation for teams that want something bespoke, since it reads nothing beyond the report's public contract.

## Story: Requirements, Annotated

As a stakeholder, I want the run's requirements as a readable page with each claim's status beside it, so that I can see which claims hold without reading code or test output

### Acceptance Criteria

- AC1: The page renders every feature, rule, scenario and example the report holds, in specification order, with its Gherkin content as written, so a feature file and its rendering correspond one to one
- AC2: Every feature, rule, scenario and example shows its status in the report's vocabulary. No two statuses are told apart by colour alone, and each says what it means on hover
- AC3: The run alone counts: how many of its scenarios have each status, listing only the statuses at least one scenario has, most severe first
- AC4: The page opens on the run: its start, metadata, tag expression and status. The page's title names the run's status and start
- AC5: Features, rules and scenarios are navigable by heading and by keyboard
- AC6: The page opens with every feature and rule folded to its name and status, whatever the run showed
- AC7: A folded entry's line unfolds the entry and leaves its details folded. Its information icon unfolds both, in place
- AC8: An unfolded feature or rule reads its Gherkin as written, its scenarios open to their steps. What it holds that folds stays folded: a feature's rules, and every entry's details behind its information icon
- AC9: An unfolded feature, rule or scenario folds from its own line
- AC10: The page's bar stays in view wherever the page is scrolled

### Notes

- A parameterised scenario counts once in the run's counts, under the status its examples roll up to
- An entry's details are what the run recorded for it beyond its Gherkin and status: a feature's or rule's facts and spans, a scenario's or example's executions

### Specifications

| Requirement | Test |
|---|---|
| [`requirements-annotated.feature`](./requirements/requirements-annotated.feature) | [`requirements-annotated.spec.ts`](./tests/acceptance/specs/requirements-annotated.spec.ts) |

## Story: Folding

As a stakeholder, I want to set how much of every feature the page shows in one action, so that I can browse a run at the depth that suits what I am looking for

### Acceptance Criteria

- AC1: One action returns every feature, rule and scenario to how the page opened: features and rules folded, and scenarios open to their steps beneath them
- AC2: One action shows every scenario's name and status, those under rules included, with each scenario folded to its line
- AC3: One action unfolds every feature, rule and scenario, so the page reads every step and what stopped each claim
- AC4: No folding control opens or folds an entry's details, a stack or the run's logs. Those a control hides beneath a fold are as the reader left them when the fold reopens
- AC5: Each control acts once and holds nothing: the reader folds and unfolds by hand afterwards as before
- AC6: The page's controls sit in the bar, so they stay in reach wherever the page is scrolled. Every control shows its name on hover
- AC7: Each feature carries the two actions that open, scoped to that feature and its rules: its scenario titles, and everything unfolded. On a folded feature each unfolds the feature too

### Notes

- The page's controls are *Fold all*, *Scenario titles* and *Unfold all*. A feature's are *Scenario titles* and *Unfold all*
- A feature folds from its own line, and a rule and a scenario fold and unfold from theirs
- The story serves every reader of the page, testers as much as stakeholders

### Specifications

| Requirement | Test |
|---|---|
| [`folding.feature`](./requirements/folding.feature) | [`folding.spec.ts`](./tests/acceptance/specs/folding.spec.ts) |

## Story: Filtering by Status

As a tester, I want to filter the page to the statuses I select, so that I can find the scenarios that did not pass without reading past those that did

### Acceptance Criteria

- AC1: When statuses are selected, the page shows only the scenarios with one of those statuses
- AC2: When no status is selected, the page shows every scenario
- AC3: A feature or rule is shown when at least one of its scenarios is shown, and hidden otherwise
- AC4: Filtering changes no status or count on the page
- AC5: Each line in the run's counts switches its status on or off in the filter
- AC6: The bar offers the same choices, so the filter can be changed wherever the page is scrolled
- AC7: Both places list only the statuses that at least one scenario has
- AC8: Both places show which statuses are selected
- AC9: One action deselects every status
- AC10: Whenever the selection changes, every feature and rule with a matching scenario unfolds, and its scenarios show their steps
- AC11: When the last status is deselected, every feature and rule folds again, as when the page was first opened
- AC12: The page's address includes the selected statuses
- AC13: The link beside each name includes the selected statuses
- AC14: A page opened at an address that includes statuses has them selected
- AC15: When no scenario has any of the selected statuses, the page says so and offers to clear the filter
- AC16: Anything in an address's filter that the page does not recognise is ignored, and the rest still applies
- AC17: A status that no scenario has, selected through an address, stays selected until the filter is cleared, and is listed in neither place

### Notes

- A scenario is matched on its own status. A parameterised scenario is matched on its overall status, and is shown with all of its examples
- The bar's control is *Status*, a menu with a checkbox per status and *Clear*. It is highlighted while any status is selected
- The folding controls work on a filtered page as they do on a whole one, and leave the selection alone
- What the page does not recognise in an address's filter: a status name the report does not define, an unknown parameter, an empty name among the statuses. A `status` parameter with no value selects nothing
- A status the report defines and no scenario has can be selected only through an address, and stays in the address as the selection changes
- The page with no matching scenario says: *No scenario matches a selected status*
- A change to the selection leaves every entry's details, every stack and the run's logs as the reader left them, as the folding controls do
- The address keeps its anchor when the selection changes
- Opening a page never changes its address. The address starts following the selection when the reader first changes it, and then lists the selected statuses, most severe first
- A link can name an entry that its own filter hides. The page then opens filtered, at the top. Only a link written by hand does this, because a hidden entry shows no link to copy
- The story serves stakeholders as much as testers: selecting `unimplemented` and `unbound` shows what the run did not cover

### Specifications

| Requirement | Test |
|---|---|
| [`filtering-by-status.feature`](./requirements/filtering-by-status.feature) | [`filtering-by-status.spec.ts`](./tests/acceptance/specs/filtering-by-status.spec.ts) |

## Story: Diagnostics Beside the Claim

As a tester, I want every execution, error, log and span shown in the entry it belongs to, so that I can see why a claim did not pass without the runner's output

### Acceptance Criteria

- AC1: Every field of the report is on the page, the record format version aside
- AC2: Every execution, log, error and span renders in the entry the report places it in, and every span within the span that handed it out
- AC3: An execution shows its Given and its behaviour under test apart, split where its precondition was met
- AC4: An entry the record stops in is marked unfinished, and the page never says why
- AC5: The run's own logs read by the process and thread that wrote them
- AC6: Every interval shows its start, and its duration once it ended; an execution shows how long each phase took
- AC7: What stopped a claim shows beneath its steps or its row without unfolding its details: each execution's error, its stack folded, or the reason its precondition was declared unmet. Logs and spans fold into the entry's details

### Specifications

| Requirement | Test |
|---|---|
| [`diagnostics-beside-the-claim.feature`](./requirements/diagnostics-beside-the-claim.feature) | [`diagnostics-beside-the-claim.spec.ts`](./tests/acceptance/specs/diagnostics-beside-the-claim.spec.ts) |

## Story: A Page to Pass Around

As a tester, I want the page as one self-contained file that is safe to open and can link to any claim, so that I can attach it to CI, a ticket or a message and it opens anywhere

### Acceptance Criteria

- AC1: One public call over an acceptance report returns the whole page, and writes nothing
- AC2: The page is one file that loads nothing from elsewhere, and reads the same opened from disk as served
- AC3: Nothing the report carries runs or renders as markup: Gherkin text, log messages and their detail, errors and metadata all display as written
- AC4: Every feature, rule, scenario and example has an anchor a consumer builds from its coordinates in the report, the same in every run. Each feature, rule and scenario links to its own
- AC5: Every instant reads in UTC, wherever the page is rendered or opened
- AC6: A link to a scenario opens on its steps

### Specifications

| Requirement | Test |
|---|---|
| [`a-page-to-pass-around.feature`](./requirements/a-page-to-pass-around.feature) | [`a-page-to-pass-around.spec.ts`](./tests/acceptance/specs/a-page-to-pass-around.spec.ts) |

## Design

The call, the page's file, its anchors and the status filter its address carries are in the [HTML report reference](../../docs/reference/html-report.md). Source: [`src/`](./src/), entered at [`index.ts`](./src/index.ts).

The page is the feature files, annotated. The requirements read down the left as written, indented as a feature file is. Down the right runs one column of statuses, one for every feature, rule, scenario and example, and beside each status an information icon that unfolds what the run recorded.

- **The bar,** which stays at the top of the window: the page's name, the run's status, the page's folding controls, a group of three icon buttons, and the *Status* menu, which lists a checkbox, pill and count for each line of the run's counts, then *Clear*.
- **The run.** Its specification declarations, tag expression, metadata, identity and start, beside a table of how many scenarios carry each status, each line a control for the status filter. Beneath, a line that counts the run's logs and unfolds them, grouped by process and thread.
- **Each feature,** a card. Its header holds its tags above its keyword and name, with its two folding controls, its status and its information icon centred on the right. It starts folded to that header. Open, it shows its description, its binding failure, its Background, then its scenarios and rules in feature-file order.
- **Each rule,** a band across its feature's card with a header of the same shape, folding the same way.
- **Each scenario,** open within its feature or rule, and folding from its own header. Its description and steps come first, data tables and doc strings included. Then what stopped it: each execution's error with the stack folded, or the reason its precondition was declared unmet, in the colour of that execution's status.
- **Each parameterised scenario,** with its Examples sections whole: every header and cell, and each row's status and information icon beside it, what stopped the example beneath its row.
- **An entry's details,** folded behind its information icon, in a band beneath the entry. A feature's hold its path, test file, interval and spans; a rule's its interval and spans; a scenario's or an example's its executions. Each execution is a row of facts, with its id, process, thread, start, duration and how long its Given and behaviour phases took, then its logs, then its spans nested by parent. The icon is greyed out where the run recorded nothing.

- A duration reads in the unit that suits its size. Each instant carries its whole value in its `datetime` and tooltip, and each duration its milliseconds as its `value`.
- A status reads by its name in a pill of one width, with its own mark, and says what it means on hover.
- The page follows the reader's light or dark colour scheme, and is laid out for a desktop window. Narrower windows, such as a split screen, are accommodated; a phone is not a target.
- Instants read in UTC, and every interval carries its duration, computed when the page is rendered.
- `metadata`, log `detail` and an error's further properties read as indented JSON, as the report holds them.
- Every log shows, whatever its level.

## Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| A view over the report | A pure function from an `AcceptanceReport` to a string; the consumer writes the file after the runner exits | The run writes only the record ([*Read, never written*](../../core/design/acceptance-report.md#design-decisions)), and a string leaves where the page goes to the consumer. Rejected: a reporter that writes the page during the run, which reads a run before it is over |
| The public contract alone | The page reads only the public `AcceptanceReport` shape, and computes its own counts | Nothing a consumer could not build is privileged, so the page stays a reference implementation. Rejected: counts and durations joined to the report for the page, which the report deliberately leaves to readers |
| A subpath export | `htmlReport` is exported from `exempla/html-report`, not the package root | A consumer that only reads the report never loads the page's code. Rejected: the root, beside `acceptanceReport`, which is one import line shorter |
| The run's requirements set | The page renders what the report holds, which is what the tag expression selected | The page is a view, not a second selection. Cost: a page over the whole specification needs a full run |
| A reading, not a verdict | The run's status shows as one of the report's statuses, with no pass or fail branding | The runner's exit code is the verdict ([*The exit code is the verdict*](../../core/design/acceptance-report.md#design-decisions)), and the page gives the specification's account. Rejected: a pass or fail banner, a second verdict that disagrees with the exit code exactly where the report adds something |
| Everything starts folded | Every feature and rule starts folded, whatever its status (Requirements, Annotated AC6) | Every run opens the same way, as a short outline of its features and their statuses. Bringing failures forward is the reader's choice: selecting *failed* in the run's counts shows only the failures, unfolded. Rejected: opening the entries that did not hold, which gives the page a different shape for every run and buries a run with many failures |
| Steps open, details folded | An unfolded feature or rule shows its scenarios' steps, and folds its rules and every entry's details (Requirements, Annotated AC8) | Once open, the page reads as the requirements document, with what the run recorded one click away. Rejected: scenarios folded too, which makes a stakeholder open each one to read what it claims and leaves a test report's titles and statuses. *Scenario titles* gives that outline when the reader asks for it |
| One status per entry | A feature, rule or scenario shows its rolled-up status and no counts; the run alone counts (Requirements, Annotated AC3) | Every status then sits in one column, and the page stays close to the feature file. A rule's counts would only repeat what its scenarios show beneath it. Cost: a folded `failed` feature reads the same whether one scenario failed or thirty, until the status filter shows which. Rejected: counts beside every entry, which need a margin of columns and a key to title them |
| Only the statuses present | The run's counts list only the statuses at least one scenario has (Requirements, Annotated AC3) | Each line is a filter control, and a line that counts zero would filter the page to nothing. A status no scenario has tells a stakeholder nothing about the run. Rejected: all eight with zeros, which keeps one shape across runs. Cost: no page shows the whole vocabulary; each status explains itself on hover |
| Statuses as pills, with a mark and a meaning | A status is its name in a tinted pill of one width, with its own mark and the report's definition as its tooltip (Requirements, Annotated AC2) | One width makes the statuses a column to scan. The mark and the name each tell two statuses apart without colour. The tooltip explains a status a stakeholder will not know, such as `unbound`, at no cost in room. Rejected: coloured text alone, which is fainter than the names and steps beside it; a legend, which spends room on every page to explain eight words |
| What stopped a claim, on the page | An execution's error, or its declared reason, shows in full beneath the scenario's steps or the example's row, coloured by that execution's status. The details do not repeat it (Diagnostics AC7) | A tester reads why a claim did not hold beside its steps, without opening its details. Rejected: the error only in the details, which hides the answer to the page's first question; a one-line summary on the page and the full error in the details, which shows it twice |
| Details in place | An entry's details unfold in a band beneath it, from an information icon beside its status | The details stay beside their claim, in the page's flow, so several can be open at once and find-in-page reaches them. Rejected: a popover or a side panel, which takes the details away from their claim and squeezes logs and stacks; a labelled fold beneath every scenario, which puts a line of chrome under each claim |
| The icon unfolds its entry too | On a folded entry the icon unfolds the entry and its details together; the entry's own line unfolds the entry alone (Requirements, Annotated AC7) | An icon that shows must work, and a reader who selects it wants the details, not one more click. Rejected: an icon that shows only once its entry is open, which leaves a folded entry's details two steps away |
| Folding by actions | The folding controls are three plain buttons, none of which shows as active (Folding AC5) | A highlight claims the page is at a level. One fold by hand, or an anchor link that unfolds around its target, makes the claim false. Rejected: a three-way toggle with a sliding highlight, which either misleads or needs script that watches every fold to clear it |
| *Fold all* is the page as it opened | *Fold all* folds every feature and rule and unfolds every scenario beneath them (Folding AC1) | The page has one folded state, so a feature opened after *Fold all* always reads its steps. Rejected: leaving each scenario as it is, under which what an opened feature shows depends on the control selected before; folding every scenario, which gives a feature opened by hand two readings |
| A feature's line is its fold | A feature carries the two actions that open and no fold button (Folding AC7) | Its line already folds it, as every fold's does. Rejected: the bar's three buttons on every feature, which match the bar but repeat the line beside it |
| A feature's controls always show | A feature's two folding controls show on every feature's line, folded or open | A control that appears on hover is hard to find and out of reach on a touch screen. Rejected: showing them on hover, as the link beside a name does. Cost: two more icons on every feature's line |
| No folding controls on rules | A rule folds and unfolds from its line alone (Folding AC7) | A rule is opened by its feature's controls, and buttons on every band crowd the status column. Cost: a rule's scenarios unfold with the whole feature or one at a time |
| A level between folded and unfolded | *Scenario titles* opens every feature and rule and folds every scenario to its line (Folding AC2) | It is the outline of the run: every claim and its status, at a few lines a feature. Rejected: fold all and unfold all alone, which leave nothing between a list of features and the whole specification |
| Unfolding stops at the steps | *Unfold all* leaves every entry's details folded (Folding AC4) | The controls set how much of the requirements shows. Details are evidence for one claim, opened where the reader is looking. Rejected: unfolding details too, which buries the requirements of a large run under its logs. Cost: no single action opens every log |
| Filtering changes no status or count | Selecting statuses hides scenarios, and every status and count stays as the report gives it (Filtering by Status AC4) | A filtered page and a whole page never disagree about a feature. Rejected: counts of what is showing, which make the run's table say less the more it is used |
| The filter matches scenarios | A scenario is matched on its own status, and its feature, rule and examples show with it (Filtering by Status AC1, AC3) | The run counts scenarios, so clicking a line that counts 11 shows 11. Rejected: matching features and rules on their own status, which shows a `failed` feature's passing scenarios; hiding the other rows of an Examples table, which breaks the table as written |
| The run's counts are a filter control | Each line switches its status on or off (Filtering by Status AC5) | The reader meets the counts first, and the question they raise is "which ones?". A line and its checkbox then work the same way and show the same state. Rejected: a line that replaces the selection, which gives the two controls different rules. Cost: moving from one status to another takes two clicks |
| A menu in the bar | The bar's filter control is one button that opens a list of checkboxes (Filtering by Status AC6) | The list has room for each status's name, pill and count, and the bar gains one button. Rejected: a toggle per status in the bar, which has room only for marks and counts; a second sticky row of named toggles, which takes a line from every page |
| The menu is highlighted, with no count | *Status* is highlighted while any status is selected, and shows nothing more (Filtering by Status AC8) | Once the run's counts scroll away, the highlight is the only sign the page is filtered. Rejected: a count of selected statuses or of scenarios showing, which puts numbers in the bar that are not the report's |
| Filtering unfolds the matches | Every change to the selection unfolds what matches, and clearing it folds the page again (Filtering by Status AC10, AC11) | A reader who selects *failed* wants to read the failures, not a shorter list of folded features. Rejected: leaving the folds alone, which makes every filter two actions. Cost: folds the reader made by hand are lost when the selection changes |
| The filter in the hash | The selected statuses come after the anchor, as `#<anchor>?status=<names>` (Filtering by Status AC12) | A filtered view can be shared, and `htmlReport` keeps taking the report alone. Rejected: the URL's own query string, which a host may route or cache on; options at creation, which fix one view per file. Cost: the format is contract, and a link with a filter needs the page's script to reach its entry |
| A status no scenario has stays selected | Named in an address, it is selected, listed in neither place, and deselected only by clearing the filter (Filtering by Status AC17) | A link that asks for `failed` on a run with no failures then says that nothing matches. Rejected: ignoring it as an unrecognised name, which opens that link on the whole run; listing it with a count of zero, which adds a line that filters to nothing. Cost: the reader cannot deselect it alone |
| The address is left as opened | A page does not rewrite an address that holds things it does not recognise (Filtering by Status AC16) | What it does not recognise has no effect, so there is nothing to correct. Rejected: rewriting the address on opening to what was applied, which is one more behaviour to hold on every engine |
| Keywords step back | Keywords are grey: structural ones bold, step keywords regular, with one space before the step's text | The eye goes to names and step text, which are the requirement. Grey marks a keyword and gets it out of the way at once. Rejected: coloured keywords, which competed with the statuses for what colour means; step text aligned in a column, which read as a table |
| Descriptions as written | A description renders unwrapped, in a block of its own as wide as its entry, line for line as the feature file holds it | Its author broke every line in an editor, so the file's layout is the description's, indentation included. A block of its own sets it apart from the names and steps around it. Rejected: descriptions wrapped as prose, under which an indented line's continuation falls back to the margin. Cost: a line wider than the card scrolls |
| Time of day, date once | Only the run's start reads with its date; every other instant reads as its time of day, and a phase as its duration alone (Diagnostics AC6) | Every instant on the page belongs to one run, so a date and zone on each would repeat the run's start down the page. A scope shows when it opened and how long it lasted. Cost: across midnight a time of day misleads |
| Nothing sticks but the bar | Feature and rule headers scroll away with their content | The bar keeps the run's status in view, and an open feature's header is rarely far above the scenario being read. Rejected: sticky headers at fixed offsets, under which a wrapped name covers the header beneath it, and stacking them at their real heights takes script that measures every header |
| No record format version | The page leaves the record's format version out (Diagnostics AC1) | It describes the record's file, not the run, and no reader of the page acts on it |
| Anchors built from coordinates | The anchor format is documented, so a consumer builds a link from the report alone. Each feature, rule and scenario shows a link to its own anchor beside its name, on hover (A Page to Pass Around AC4) | The commonest link is a CI comment written by a script that holds the report, not the page. Rejected: anchors that are only stable, which leave a script parsing the page. Cost: the format is contract |
| Kind-labelled anchors | Each level of an anchor names its kind, as `rule:<name>` (A Page to Pass Around AC4) | A rule and a scenario outside any rule may share a name, and a feature's levels vary in depth, so the kind is the only sure way to tell them apart. Rejected: positional segments with an empty slot for a scenario outside any rule, as `#F//S`, which a person writing a link by hand gets wrong |
| Instants in UTC | Every instant renders in UTC, whoever opens the page | A static page cannot know its reader's zone, and the generating machine's zone renders one report differently on a laptop and in CI. Cost: a reader converts to local time themselves |
| One report, one file | No history and no merging | Aggregation belongs at the record or report layer, where every consumer gains it. Rejected: merging shard reports in the page |
| No network | CSS and JS inline, no fonts or CDNs | A page that opens from `file://` with no network can be stashed, attached and hosted anywhere. Cost: no shared assets between pages |
| A `tools` module | The page lives in `tools`, which builds on core's public contracts and which core never imports | A tool passes if a consumer could replace it from the public contracts without losing anything Exempla promises. Rejected: core, which would let the page lean on internals |
| Native, semantic HTML first | Structure, folding, instants and durations use the elements made for them, such as `<details>`, `<ol>`, `<dl>`, `<time>`, `<data>` and `<pre>`; script does only what they cannot | Native elements bring keyboard and assistive-technology support (Requirements, Annotated AC5). What is not script needs no browser to mutation-test. Rejected: a client-side framework, which brings a build, a bundle and a JS surface Stryker cannot mutate. Cost: the page needs script, which alone unfolds a folded entry from its icon and works the folding controls |
| Headings in the fold's line | Each feature's, rule's and scenario's heading sits in the `<summary>` that folds it | A folded entry still shows its name, and a native `<details>` hides all but its summary. The browser unfolds a fold around the target of a link or a find-in-page match. Cost: some screen readers read a summary as a button and drop the heading inside it. Rejected: a heading holding a scripted disclosure button, which gives up the browser's unfolding |

## Out of Scope

- **The other controls:** the [log level](../../backlog/issues/html-report-log-level.md) and the [tag filter](../../backlog/issues/html-report-tag-filter.md). Each is a later story, and adds a parameter to the address's filter
- **Options at creation.** Every page opens the same way; a link carries the filter a consumer wants it opened with
- **Filtering examples.** A matching parameterised scenario shows every example
- **An address followed on an open page.** The filter is read when the page opens. Whether an address pasted into an open page applies is not claimed
- **Remembering the filter.** A page opened at an address with no filter shows everything, whatever was selected the last time it was open
- **Counts below the run.** A feature's or rule's scenarios by status, and a parameterised scenario's examples. An example's status therefore shows on its row and nowhere in the run's counts, which count scenarios
- **A fold level in a link.** A link unfolds the folds around its entry and whatever its filter matches, and nothing else
- **Keeping the reader's place** when a folding control folds content above it. The browser decides where the page settles
- **An outline by `mirroredPath`.** Features read in specification order
- **Text search.** The browser's find-in-page reaches folded entries and unfolds them
- **Timing waterfalls** of spans, phases and lanes by process and thread. A trace viewer suits them better, through [trace export](../../backlog/issues/trace-export.md)
- **Anchors on executions and spans.** Their ids change every run; a link goes to the scenario or example
- **Truncation.** The page holds the whole report, so a run with heavy log detail makes a heavy page
- **A CLI.** Likely to follow, in `tools`
- **A visual suite,** once the controls have settled the page's look
- **History and aggregation,** trends across runs, and merged shard reports
- **A default record.** Whether a run writes a record with no `executionRecordFile` configured stays [contested](../../backlog/contested-decisions.md)
- **Diagnosis.** The page says nothing the report does not
