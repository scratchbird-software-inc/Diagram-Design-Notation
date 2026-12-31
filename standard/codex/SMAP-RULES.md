# Strategy map (`smap.map@1`)

Catalogue entry C015, "Strategy maps". `smap.map@1` draws **objectives placed in named perspectives**, with arrows for the
hypotheses the author wrote: "we believe achieving A helps achieve B". The perspectives are horizontal bands, stacked top to bottom in
the order they are written, each labelled on the left. The map shows what the author believes. A drawn arrow is never evidence of
causation: the drawing says so in a fixed note under the title, and nothing in this version tests, measures, scores or ranks a hypothesis.

## What this version covers, and what it does not

The catalogue entry covers strategy maps linking objectives and authored causal hypotheses across named perspectives. It excludes
"treating drawn cause links as demonstrated causation", and so does this version. An objective with many arrows is not called a driver,
a strong-looking path is not called critical, and a link is not coloured or thickened by its strength.

## The perspectives, the objectives and the hypotheses

| Item | Drawn as |
|---|---|
| The view | **The map** |
| `container` element | A **perspective**: a band, labelled on the left |
| `object` element held by a perspective | An **objective**: a box inside the band |
| `sysml.trace` connector between two objectives | A **hypothesis**: an arrow from the objective believed to help to the objective it helps |
| `note` | A note. It stands to the right of the picture. It is not an objective |

No role was added. A perspective is a `container` because that role already means a group that holds other elements, the same use as
a Kanban column or a process phase. An objective is an `object`, the plain box. In the file an objective is written **indented under**
the perspective that holds it, which makes it a member of that perspective (the same way a Kanban card is in its column).

The hypothesis is `sysml.trace`, the same plain directed link the interrelationship diagram uses: it is an existing directed link between
any two elements that claims nothing stronger than "is connected to", with the arrowhead at the target. SBN has no relation role called
"hypothesis" or "causes", and none is added. In this profile the rule gives the direction its meaning:
**`connect A to B as sysml.trace` says the author believes that achieving A helps achieve B.**

## Settings

`metadata.x_smap` on a perspective, an objective and a hypothesis. All are optional text, and the checks below say what is expected.

| On | Field | Meaning |
|---|---|---|
| perspective | `kind` | `perspective` |
| objective | `kind` | `objective` |
| objective | `owner` | who owns it, drawn under the title as `Owner: ...` |
| objective | `note` | a short text drawn under the title in small type |
| hypothesis | `hypothesis` | the belief in words. It is listed under the picture as `n. from to to: text`, where n is the number on the arrow's badge, and is always kept in the arrow's description. A hypothesis with no text is listed as `(no hypothesis written)` |
| hypothesis | `strength` | the author's own word for how strong the belief is (for example `strong`), as written. It is drawn after the hypothesis in brackets and never computed, compared or coloured |

There are no view options.

## What is drawn

- A **note** under the title: "Arrows show the author's hypotheses, not proven causes". It is fixed text; it cannot be changed or turned off.
- The **perspectives** as bands, top to bottom in the order written, each with its name in a label column on the left. A perspective
  with no objective is still drawn, at the least height.
- The **objectives** inside their band, left to right in the order written, at most four to a row; a fifth starts a second row.
  An objective that is in no perspective is drawn, with its arrows, in a dashed band marked "No perspective" under the others.
- The **hypotheses** as straight arrows between the edges of the two boxes, the arrowhead at the objective that is helped. The arrows
  are drawn under the boxes: they may cross each other and may pass behind other boxes. Two hypotheses between the same two objectives,
  one each way, are drawn side by side.
- A small **number badge** on each arrow (1, 2, 3 ... in the order written; the badge of the Double Diamond), and under the caption a **numbered list**, one line for each hypothesis in the order written:
  `n. <from objective> to <to objective>: <hypothesis> (<strength>)`, wrapped, with the strength only when written. A hypothesis with no text is listed as `(no hypothesis written)` (the warning `SBN-SMAP-HYPOTHESIS` is unchanged).
  The list grows the drawing's height, so no authored text is ever hidden for lack of room. The text is never drawn on the arrows.
- A **caption** under the last band: `p perspectives, o objectives, h hypotheses`.

**Counts.** A hypothesis written twice in the same direction counts once. A hypothesis from an objective to itself is not drawn and not
counted. These three numbers are the only values the drawing works out.

The drawing arithmetic is in `standard/presentation/rendering-strategy-map.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-SMAP-KIND` | error, or warning while drafting | a kind that is neither `perspective` nor `objective` is always an error; a missing kind is a warning while drafting and an error in a review |
| `SBN-SMAP-PERSPECTIVE` | error | an objective is in no perspective; or an objective says it is a perspective, or a perspective says it is an objective |
| `SBN-SMAP-SELF` | error | a hypothesis runs from an objective to itself |
| `SBN-SMAP-DUPLICATE` | warning | the same hypothesis (the same two objectives, the same direction) is written twice |
| `SBN-SMAP-HYPOTHESIS` | warning while drafting, error in a review | a hypothesis has no `hypothesis` text, because a bare arrow could be read as proven |
| `SBN-SMAP-EMPTY` | warning | a perspective holds no objective |
| `SBN-SMAP-ORPHAN` | warning | an objective has no hypothesis in or out, in a map of two or more objectives |

There is no check on the direction of a hypothesis between perspectives: up, down and sideways are all the author's belief. There is no
check that a hypothesis is true. The picture is still drawn when a warning or an error is reported.

## Not included in this version

- **Testing or measuring a hypothesis.** An arrow is there because the author wrote it.
- **Weights**, scores and strength arithmetic.
- **Automatic perspective names.** The four perspectives of the Balanced Scorecard are not built in; the author writes the names.
- **Critical paths**, and counts of causes or effects for an objective.
- **Rollups.**
- **Time.**
- **Several maps on one page.** One view is one map.
- **Avoiding crossings.** The arrows are straight.

Gallery example: `website/examples/basics/171-strategy-map.sbnd`.
