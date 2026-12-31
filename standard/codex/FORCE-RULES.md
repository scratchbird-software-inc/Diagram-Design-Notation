# Force-field analysis (`force.field@1`)

Catalogue entry C069, "Force-field analysis". `force.field@1` draws **one change being considered, with the forces for it and the
forces against it**: a centre box names the change, the forces pushing for it stand at the left with an arrow into the centre box, and
the forces pushing against it stand at the right with an arrow into the centre box. It lays out the author's reasoning. It never adds
the forces up, never shows a balance and never predicts whether the change will happen.

## What this version covers, and what it does not

The catalogue entry covers force-field lists of driving and restraining forces with evidence and optional declared scores. This version
covers **one change, written once, as a record**. A score is an **ordinal** rating the author declares (1 to 5): it is shown as
written and is never treated as a physical quantity. Two forces with the same score are not "equal", and a side with more or heavier
arrows is not said to win.

## The picture and its parts

| Item | Drawn as |
|---|---|
| The view | **The picture**. The view's own title is the title of the picture |
| View option `change` | The **centre box**: the change being considered |
| View option `goal` (optional) | A line under the change in the centre box |
| `container` element with `x_force.side` | One of the **two sides**: `driving` (left) or `restraining` (right) |
| `object` element written indented under a side | A **force** on that side |
| `note` | A note. It stands to the right of the picture. It is not a force |

No role was added. As in `kanban.board@1` and `a3.sheet@1`, **an element indented under a container is in that container** (the
profile's `nested_children`: `container` to `object`), and the forces stack in the order written. The two sides are always drawn in
the same place, whatever order the containers are written in. A container's own title is not drawn. The side headings (`Driving
forces`, `Restraining forces`) and the words `Change being considered`, `Goal:`, `Evidence:` and `None written` are fixed English text.

## Settings

On the **view**, in `projection.options` (plain text shown as written, never checked):

| Option | Meaning |
|---|---|
| `change` | The change being considered. Drawn in the centre box. When it is missing the box says `No change written` |
| `goal` | What the change is meant to achieve (optional). Drawn under the change as `Goal: ...` |

On a side container (`metadata.x_force`):

| Field | Type | Meaning |
|---|---|---|
| `side` | text | `driving` or `restraining` |

On a force (`metadata.x_force`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `note` | text | A short text drawn in small type under the force's title |
| `evidence` | text | Where the claim comes from. Drawn after the word `Evidence:` |
| `score` | whole number 1 to 5 | The weight the author gives the force. Drawn as a badge `n/5` and as the line weight of its arrow (table below) |

## Scores and arrow weights

A score is one of five fixed values; each has one fixed line weight for its arrow. The weight is **not** proportional to anything: it is
a table.

| Score | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Line weight | 1.5 | 2.5 | 4 | 5.5 | 7 |

A force with **no score**, or with a score that is not a whole number from 1 to 5, is drawn with the weight of score 1 and **no badge**.
So an unscored force looks no heavier than a force scored 1, and that is why a side that mixes scored and unscored forces is warned
about (`SBN-FORCE-MIXED`). An invalid score counts as unscored for that warning.

## What is drawn

- Three columns of one height (the height of the tallest): the **driving panel** (green), the **centre box**, the **restraining panel**
  (red). The panels are as high as the picture, so the picture is as high as the tallest of the two stacks, the centre box content and a
  minimum.
- In each panel the heading, and under it **`k forces`** (`1 force` for one, `0 forces` for none): the only value the drawing works out.
  There is no total, no average, no balance and no verdict.
- Each force is a box with its badge (if scored), title, note and evidence, and a **horizontal arrow** from its inner side into the
  centre box, at the middle of the force's box. Driving arrows point right, restraining arrows point left.
- A side with no forces shows a dashed box saying `None written`. A side no container names is drawn the same way.
- A force on no side is listed under the picture, marked `(no side)`. A container that cannot be a side is listed there too, with the
  reason in brackets.

The drawing arithmetic is in `standard/presentation/rendering-force-field.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-FORCE-SIDE` | error; for a name or placing that is only missing, an error in a review and a warning while drafting | a container has no `x_force.side` (missing), or a value that is not `driving` or `restraining` (error), or two containers name the same side (error; their forces are drawn together on that side), or a force is on two sides (error), or a force is in no container (missing) |
| `SBN-FORCE-CHANGE` | an error in a review, a warning while drafting | the view has no `change` option |
| `SBN-FORCE-SCORE` | error | a `score` is written but is not a whole number from 1 to 5 (6, 2.5, 0 and text are all errors) |
| `SBN-FORCE-EVIDENCE` | warning | a force has no evidence text |
| `SBN-FORCE-EMPTY` | warning | a side has no forces, or no container names it |
| `SBN-FORCE-MIXED` | warning | on one side, some forces have a valid score and some do not |

**Drafts.** A missing side name, a missing placing and a missing `change` are **errors when the file is checked as finished** (review
level) and **warnings while it is a draft** (the convention of `a3.sheet@1`, `whys.tree@1` and the other process types). The
picture is the same either way.

## Not included in this version

- **Totals or net scores.** Scores are ordinal and are never added, averaged or compared.
- **Weighting** of forces by anything but the author's own score.
- **Probability or adoption forecasts.** The picture does not say whether the change will happen.
- **Several changes on one page.** One view is one change.
- **Voting.** Nobody votes on a force.
- **Ranking.** Forces keep the order written.

Gallery example: `website/examples/basics/161-force-field.sbnd`.
