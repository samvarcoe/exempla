# Core's snapshot scenarios, organised by structure

*Raised 2026-11-13 in reviewing the HTML report's requirements, whose Gherkin scenarios were organised the same way.*

## Symptom

`core/requirements/execution-record/requirements-snapshot.feature` groups its Gherkin claims by the facet checked, not by the situation:

- *Gherkin content is carried as written* titles several scenarios for a facet: *Element keywords*, *Scenario steps*, *Parameterised scenario steps*, *Examples sections*, *Tagged elements*, *Described elements*
- Order sits under *Every admitted feature file is in the snapshot, whether or not a test binds it*, an invariant about membership
- *Feature structure in file order* is a catch-all that claims the order of every structure at once

## What it needs

- Order as the invariant of a Rule of its own, apart from membership and content
- Each scenario a feature-file structure, such as a feature with a Background or a parameterised scenario, with Thens for what the snapshot carries for it
- A structure may recur under several Rules, where each Rule's focus is distinct
- Renamed scenarios carry their tests in the same edit

The HTML report's [`requirements-annotated.feature`](../../tools/html-report/requirements/requirements-annotated.feature) is a worked example: *Elements follow the specification's order* beside *Gherkin content reads as written*.

## Done when

Every scenario under the snapshot's order and content Rules names a feature-file structure, and no Rule mixes order with membership or content.
