# Rework core's design docs to the standard, once the mirror has landed

*Raised 2026-10-24 in planning the [mirrored specification layout](../../docs/reference/configuration.md#the-mirror), as the last step of organising core's design docs by feature. It takes over core's design docs from [design doc revitalisation](./design-doc-revitalisation.md).*

## Problem

Core's design docs are organised by feature, with one feature file per story. Most of their content still predates the standard that [design doc revitalisation](./design-doc-revitalisation.md) sets:

- **Assembled motivations.** The test API and binding validation docs each joined the motivations of several older docs, and neither argues for the feature against a suite with no Exempla.
- **Stories that name their solution.** Some story sentences name the mechanism or go in a circle, and some stories carry AC across several values.
- **Decision tables holding what belongs elsewhere.** Implementation rows, host facts and rows that fail the removal test.

## Sequencing

After 0.9. The mirror reworked the stories it changed, so each doc is now reworked once, in its final form.

## The rules

Each rework applies that standard and [core's feature file conventions](../../core/README.md#feature-files), with one more rule:

- **Another module's behaviour is a dependency, not a specification.** A story that relies on the driver's or the logger's feature files names them in its Notes.

## Reworks

Each doc is reworked as a change of its own:

| Doc | Rework |
|---|---|
| `test-api.md`, `binding-validation.md` | Write each motivation for the feature, against a suite with no Exempla |
| `configuration.md` | Reframe the motivation, which is in mechanism terms and opens on a list of options. Rename the story that names its solution. Take the test-strategy asides out of the AC |
| `execution-record.md` | Revitalisation's findings: implementation rows |
| `acceptance-report.md` | Prune the 21 decision rows by the removal test |
| `precondition-validation.md` | The first story names the primitive and carries 12 AC across four values. The feature's name is open |
| `tag-filtering.md` | Fix the circular story sentence |
| `supported-runners.md` | Stories per runner, AC that are wiring instructions, the why delegated to the driver doc, and host facts in rows |

## Backlog changes

- **The standard gains the dependency rule** above, which its placement rule does not yet cover.

## Done when

Every doc above meets the standard, and the standard carries the dependency rule.
