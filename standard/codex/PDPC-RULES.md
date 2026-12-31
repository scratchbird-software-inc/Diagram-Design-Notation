# Process decision program chart (`pdpc.chart@1`)

Catalogue entry C039, "Process decision program charts". `pdpc.chart@1` draws **one chart**: the objective at the top, the planned
steps in the order written in a row beneath it, under each step the things that could go wrong, and under each of those the
countermeasures the team has chosen. The drawing records what the author listed. It never claims the list is complete, and it never
claims that a countermeasure works.

## What this version covers, and what it does not

The catalogue entry covers "process decision program charts linking planned steps, possible failures and countermeasures". It excludes
"automatic completeness of contingencies or proof that countermeasures work", and so does this version. A step with no failure under it
is not a problem and is not reported: the profile does not say that the author has thought of everything. A countermeasure with the mark
O (feasible) is the author's judgement, not a result.

## The nodes and the links

| Item | Drawn as |
|---|---|
| The view | **The picture** |
| `object` element with `x_pdpc.kind` | A **node** of the chart |
| `assoc` connector between two nodes | A **link**: a line from the parent to the child |
| `note` | A note. It stands to the right of the picture. It is not a node |

No role was added. The relation is `assoc` ("associated with") because it is a plain line that points nowhere: the chart shows what
hangs under what, and claims neither a cause nor a flow. **A link is written from the parent to the child**: from the objective to a
step, from a step to a failure, from a failure to a countermeasure (`connect Step to Failure as assoc`), the same direction every tree
profile uses. The **order of the steps is the order they are written**, not the order of the links.

## Settings

On a node (`metadata.x_pdpc`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `objective`, `step`, `failure` or `countermeasure` | What the node is. A node with no kind is a `step` |
| `note` | text | A short text drawn in small type under the title |
| `feasible` | `yes` or `no` | Read on a `countermeasure` only: the author's own judgement, drawn as O (yes) or X (no). Absent means no mark |

A `feasible` on a node that is not a countermeasure is not drawn, and a value other than `yes` or `no` is not drawn; both are the
warning `SBN-PDPC-FEASIBLE`.

## What is drawn

- The **objective**: a box with a thick blue outline, at the top.
- The **steps**: boxes in one row beneath the objective, left to right in the order written, joined by small arrows that say "then".
  Each step shows `Failures listed: n`, the number of failures written under it.
- The **failures**: boxes with a red outline, stacked under their step.
- The **countermeasures**: boxes with a green outline, stacked under their failure, with a mark at the right when `feasible` is
  written: a circle (O) for yes, a cross (X) for no.
- A **caption** under the chart: `n steps, f possible failures, c countermeasures`.

These counts are the only values the drawing works out. Nothing is scored, ranked or ticked as complete, and no word in the drawing
says that a countermeasure will work.

A node that hangs under nothing right (for example a countermeasure linked straight to a step, or a failure with no step) is drawn in
one more column at the right of the steps, so that it is never lost. A link the rules do not allow is drawn as a dashed red line.

The drawing arithmetic is in `standard/presentation/rendering-pdpc.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-PDPC-OBJECTIVE` | error; for none, an error in a review and a warning while drafting | there are two or more nodes of kind `objective` (error), or none (missing) |
| `SBN-PDPC-PARENT` | error | a node has the wrong kind of parent (a step under anything but the objective, a failure under anything but a step, a countermeasure under anything but a failure, the objective under anything), or has two or more different parents |
| `SBN-PDPC-CYCLE` | error | the links go round in a circle: a node can be reached again from itself |
| `SBN-PDPC-UNCOVERED` | warning | a failure has no countermeasure under it |
| `SBN-PDPC-FEASIBLE` | warning | `feasible` is set on a node that is not a countermeasure, or is not `yes` or `no` |
| `SBN-PDPC-ORPHAN` | warning | a node other than the objective has no parent |

A `kind` other than the four words is an error of the file's schema. There is **deliberately no check for a step with no failures**,
and no check that the failures listed are enough.

**Drafts.** An objective that is missing is an **error when the file is checked as finished** (review level) and a **warning while
it is a draft** (the convention of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1`, `sipoc.table@1`,
`pdca.cycle@1`, `dmaic.project@1`, `eightd.report@1` and `whys.tree@1`). The picture is the same either way.

## Not included in this version

- **Completeness or sufficiency checking.** The chart does not know whether the failures listed are all the failures there are.
- **Risk scoring** (probability and impact), ranking or heat maps.
- **Proof that countermeasures work.** O and X are the author's judgement.
- **Time scheduling.** The steps are in order, with no dates.
- **Several objectives on one page.** One view is one chart.
- **Linking countermeasures back into steps.** A countermeasure that changes the plan is written as a change to the plan.

Gallery example: `website/examples/basics/163-pdpc.sbnd`.
