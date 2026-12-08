# Documentation Guide

The map of Exempla's documentation: who each artefact serves, how the layers relate, and where any question belongs.

## Audiences

Each audience is also a persona: every user story in a design doc names one of these four.

| Audience | Who they are | What they ask | What serves them |
|---|---|---|---|
| **Testers** | Write and run executable specifications, and read what each run shows | Does my specification run, and why did this scenario fail? | The top-level README, the guides, the reference pages and the [troubleshooting page](./troubleshooting.md) |
| **Stakeholders** | Own the requirements: product owners, delivery leads, anyone accountable for what the system must do | What does the system do, and which of those claims hold now? | The feature files, which read as requirements in their own right. The [acceptance report](./reference/acceptance-report.md), which carries each requirement beside its status, and the [HTML report](./reference/html-report.md), which renders it as a page they can read |
| **Integrators** | Build tooling on Exempla's contract, most often on the acceptance report or the [execution record](./reference/execution-record.md) | Exactly what shape is this, and what does it promise? | The reference pages, as interface definitions, exact and complete |
| **Contributors** | Change Exempla itself, including building on its utils and the driver contract | How is this built, and how do I change it safely? | The top-level README's [Contributing](../README.md#contributing) section, which maps every module to its README |

A persona is a role, not a person. A contributor building the acceptance report on the execution record is an integrator in that story.

## The layers

Documentation is layered by granularity, coarse to fine. Each layer is complete at its own granularity, so a reader descends for finer detail, never to fill a gap.

| Layer | Artefact | Granularity |
|---|---|---|
| 1 | [Top-level README](../README.md) | Coarse: what Exempla is, why, what it supports, and where every path starts |
| 2 | `docs/` guide, reference, and troubleshooting pages | Fine: task-shaped paths, exact contracts, full API surfaces, symptom lookup |
| 3 | [Feature files](../core/requirements/) | Finest: every behavioural claim, validated on every run |

Each layer links down for finer grain and never restates it. A reference page states the contract and links the feature files for case-by-case behaviour.

Design docs sit off this ladder. They answer "why is it this way?" with motivation, stories and decisions, and no page above needs one to complete its answer. Each lives beside what it describes:

- `design.md` for a unit with one design, such as [an adapters sub-module](../adapters/driver/design.md), [a utils unit](../utils/logger/design.md) or [a test suite](../tests/performance/design.md)
- `design/<feature>.md` for a unit with several, such as [core](../core/design/)

The [Design Philosophy](./design-philosophy.md) is the project-wide "why".

## Directory map

| Location | Contents |
|---|---|
| [glossary.md](./glossary.md) | The terms Exempla gives its own meaning, one name per concept |
| [reference/](./reference/) | Contract pages: [test API](./reference/test-api.md), [configuration](./reference/configuration.md), [execution record](./reference/execution-record.md), [acceptance report](./reference/acceptance-report.md), [HTML report](./reference/html-report.md), [logger](./reference/logger.md), [Gherkin support](./reference/gherkin.md) |
| [guides/](./guides/) | Setup guides, one per test runner: [Mocha CLI](./guides/mocha.md), [Vitest](./guides/vitest.md), [Playwright](./guides/playwright.md), [WebdriverIO](./guides/webdriverio.md) |
| [troubleshooting.md](./troubleshooting.md) | Symptom-indexed causes and fixes for setup and runtime problems |
| [design-philosophy.md](./design-philosophy.md) | Why the project takes this shape |

## Conventions

- **Pages stand alone.** Agents and other cold readers arrive in any order, so every page is self-contained and uses exact names.
- **One mode per page.** A page is a reference, complete and exact, for lookup. Or it is a guide, selective and task-shaped, to follow. Never both.
- **One home per fact.** Behaviour lives in the feature files, rationale in the design docs, vocabulary in the glossary. Pages link across, never restate.
- **Standard terms first.** Pages use a Gherkin, test runner or plain-English term wherever one exists, in its standard sense. A term enters the [glossary](./glossary.md) only when none does and a user needs it to use Exempla, in the same change that introduces it.
- **Examples are true.** Samples are drawn from or consistent with the [example project](../examples/), which is installed and run against every packed release.
- **Scoped links.** Links appear at the point of relevance, not as a list at the bottom of the page.
