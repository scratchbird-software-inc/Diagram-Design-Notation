# Interrelationship diagram (`irel.diagram@1`)

Catalogue entry C038, "Interrelationship diagrams". `irel.diagram@1` draws **a set of issues** as boxes placed round a circle, with an
arrow for each influence the author declared between them, and, for each issue, the number of arrows going out and coming in. It shows
what the author said influences what. It never works out causes, it never ranks the issues, and the counts are not evidence of cause.

## What this version covers, and what it does not

The catalogue entry covers directed interrelationship diagrams with author-declared influences and in and out degree counts. It
excludes "causal discovery from arrows or using degree as proof of cause", and so does this version. An issue with many arrows going
out is not called a driver, and an issue with many arrows coming in is not called an outcome: the drawing says nothing of the kind.

## The issues and the influences

| Item | Drawn as |
|---|---|
| The view | **The picture** |
| `object` element | An **issue**: a box on the circle |
| `sysml.trace` connector between two issues | An **influence**: an arrow from the issue that influences to the issue that is influenced |
| `note` | A note. It stands to the right of the picture. It is not an issue |

No role was added. The relation is `sysml.trace` because it is an existing directed link between any two elements that claims nothing
stronger than "is connected to" (the contract says "without claiming any stronger relation") and has its arrowhead at the target.
SBN has no relation role called "influences"; the roles that are closest in meaning (`depends`, `trigger`, `uaf.supports`, `flow`)
each say something more, about needing, starting, helping or moving data. In this profile the rule gives the direction its meaning:
**`connect A to B as sysml.trace` says the author declares that A influences B.**

## Settings

On an issue (`metadata.x_irel`) and on an influence (`metadata.x_irel`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `note` | text | On an issue: a short text drawn in small type under the title. On an influence: read into the arrow's description (not drawn) |

An influence may also carry a label (`connect A to B as sysml.trace : label`). It is drawn on the arrow.

## What is drawn

- The **issues** stand on a circle in the order they are written, the first at the top, the others clockwise. All boxes are alike.
- Each **influence** is a straight arrow from the edge of the box that influences to the edge of the box that is influenced, with the
  arrowhead at the influenced end. When two issues influence each other, the two arrows are drawn as two separate arcs.
- Each box carries two small badges: **out n** (the number of influences leaving the issue) and **in m** (the number arriving).
- A **caption** under the picture: `n issues, m influences`.

Nothing is coloured, ranked or marked as a cause, a driver, an effect or an outcome. **Counts.** An influence written twice counts
once. An influence from an issue to itself is not drawn and not counted. These numbers (out, in, issues, influences) are the only
values the drawing works out.

The drawing arithmetic is in `standard/presentation/rendering-interrelationship.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-IREL-SELF` | error | an influence runs from an issue to itself |
| `SBN-IREL-DUPLICATE` | warning | the same influence (the same two issues, the same direction) is written twice |
| `SBN-IREL-ORPHAN` | warning | an issue has no influence at all, in a picture of two or more issues |
| `SBN-IREL-SMALL` | warning | there are fewer than two issues |
| `SBN-IREL-LARGE` | warning | there are more than twelve issues: a circle of more than twelve boxes is hard to read |

The picture is still drawn when a warning is reported.

## Not included in this version

- **Classifying issues** as drivers or outcomes from the counts.
- **Weights or strengths** on influences.
- **Ranking.**
- **Causal inference.** An arrow is there because the author wrote it.
- **Several diagrams on one page.** One view is one diagram.
- **Other layouts.** The circle is the only layout; others may come later.
- **Avoiding crossings.** The arrows are straight; an arrow may pass over a box or cross other arrows.

Gallery example: `website/examples/basics/162-interrelationship.sbnd`.
