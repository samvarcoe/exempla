# Bring every design doc up to one standard

*Raised 2026-10-21 in an audit of the design docs.*

## Problem

The execution record and acceptance report docs were reworked to a standard: a motivation a curious reader recognises, stories that say why, and requirements grouped by value. The other 24 design docs predate it. Most are sound underneath, but they share weak story sentences, stories carrying too many AC, and decision tables holding facts that belong elsewhere. Five need their frame settled again.

## Approach

1. **Personas.** Settled in [`docs/README.md`](../../docs/README.md#audiences): Testers, Stakeholders, Integrators and Contributors.
2. **The standard.** Write down what a good design doc looks like, drawn from the two reworked docs. It includes a story-finding aid: ask what each persona wants from the feature, and keep the answers that are distinct values.
3. **Patterns.** List the symptoms behind every issue below, each with its remedy.
4. **Mechanical sweeps.** Patterns that need no dialogue, applied across docs in a few doc-only changes: personas, decision rows over budget or holding host and version facts, stale figures, test-strategy asides in AC. The overhaul docs are left out, since their stories are rewritten anyway. Done for the docs below; what remains needs the standard's removal test or a dialogue.
5. **Per-doc reworks.** Each as a change of its own, in the order below.

## Settled

- Contributor-facing docs (adapters, utils, tests, examples) meet the same standard, with a curious contributor as the reader.

## Docs

Ratings: a **reframe** rewrites some stories or AC; an **overhaul** settles the frame again and regroups the feature files.

Core's design docs are reworked under [core design doc reworks](./core-design-doc-reworks.md), which carries their findings from this audit.

### Overhaul, in order

| Doc | Main issue |
|---|---|
| [Logger](../../utils/logger/design.md) | Six stories split by module surface, attribution AC duplicated across two, a test-convenience story. Scopes AC4 is specified in `capture.feature`, which the Scopes block does not link |
| [Harness](../../adapters/harness/design.md) | Several features in one doc (the mutation bridge stands apart), 29 decision rows |

### Reframe

| Doc | Main issue |
|---|---|
| [Gherkin](../../utils/gherkin/design.md) | Stories name the mechanism; first story's AC restate scenarios; *Errors carry no file path* gives the caller's form as `<problem> [<path>]`, which a parse failure's wrapper does not follow |
| [Driver](../../adapters/driver/design.md) | 19 decision rows, many module layout or host facts; whether the runner-neutral why belongs here |

### Feature descriptions

Done: every feature description holds only orientation, boundary figures, acknowledged omissions and pointers to externalised policy, in the `Notes:` form. The type claims no scenario backs are in [type-level acceptance](./type-level-acceptance.md).

### Meeting the standard

[Serialiser](../../utils/serialiser/design.md), [Reporters](../../adapters/reporter/design.md), [Mutation gate](../../adapters/mutation-gate/design.md), [Runner variants](../../adapters/runner-variants/design.md), [The support matrix](../../tests/packaging/design.md), [Performance tests](../../tests/performance/design.md) and [The example project](../../examples/design.md).

## Out of scope

- Changing a decision a rework surfaces as contested. It goes through [contested decisions](../contested-decisions.md), though a rework of the doc that records it is the place to answer the challenge.

## Done when

The standard and patterns are written down, and every doc above meets the standard.
