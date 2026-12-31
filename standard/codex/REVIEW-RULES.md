# Sprint review sheet (`review.sheet@1`)

Catalogue entry C043, "Sprint review". `review.sheet@1` draws **one sprint review as the team wrote it down**: the sprint goal, the
increment evidence the team showed, the outcomes it reports, the stakeholder feedback it received and the backlog changes proposed as a
result. It **records**; it never decides that a review took place, that the increment is accepted or that the goal was met.

## What this version covers, and what it does not

C043 covers "review of increment evidence, outcomes, stakeholder feedback and proposed backlog changes" and excludes "a demo
automatically counting as a completed Sprint Review or accepted increment". This version keeps to the exclusion: no entry, count or
colour says that a review is done or that anything is accepted. A demo is only a card of evidence; an outcome that has no evidence linked
to it is flagged (`SBN-REVIEW-EVIDENCE`) because a demo does not by itself make an outcome.

## The items

| Item | Drawn as |
|---|---|
| The view | **The picture**, with its options `sprint_goal` and `sprint` in the header band |
| `object` element | An **entry**: one card in a column, chosen by its `kind` |
| `assoc` connector | A **link**: a plain line between two cards (the pairs allowed are below) |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. The link uses `assoc`, as `daily.board@1`, `whys.tree@1` and `pdpc.chart@1` do: it is a plain line that points
nowhere, so the sheet claims no cause and no flow.

**Allowed links**, written from the first kind to the second:

| From | To | Meaning |
|---|---|---|
| `evidence` | `outcome` | the evidence shown for the outcome |
| `feedback` | `change` | the feedback that prompted the change |

Any other pair, in any direction, is `SBN-REVIEW-LINK`.

## Settings

On the view (`projection.options`), both text:

| Option | Meaning |
|---|---|
| `sprint_goal` | The goal of the sprint, as written. Drawn in the header band. Missing is `SBN-REVIEW-GOAL` |
| `sprint` | Optional. A label for the sprint, as written, for example `Sprint 7`. Drawn at the right of the header band. **Never computed** |

On an entry (`metadata.x_review`), all text and all optional except `kind`:

| Field | Meaning |
|---|---|
| `kind` | `evidence`, `outcome`, `feedback` or `change`. Chooses the column. Missing is a draft warning and a review error; any other word is an error (`SBN-REVIEW-KIND`) |
| `note` | A short note, drawn in small type |
| `source` | Who or what the entry came from, as written, for example `Shop owner`. Read on evidence and feedback only |
| `status` | Read on a change: `proposed`, `accepted` or `declined`, the author's own words about the change, drawn as `Status: ...`. Never computed |

The text of every field is trimmed; a field that is empty after trimming counts as absent.

## What is drawn

- The **header band**: "Sprint goal" and the goal, with the sprint label at the right of the first line. With no goal the band is dashed
  and says "No sprint goal written".
- **Four columns**, left to right: "Evidence", "Outcomes", "Feedback", "Proposed backlog changes". Each shows its heading and `n entries`
  (`1 entry` for one). The columns are always drawn. An empty one says "No entries written".
- In each column, the **cards** in the order written. Evidence and feedback cards show `Source: ...`; a change card shows
  `Status: ...`; every card can show its note.
- A **fifth column, "Unsorted"** (dashed), only when some entry has no valid kind. It stands after the four.
- **Links**: a plain line between the two cards.
- A **caption** under the columns: `n evidence, o outcomes, f feedback, c proposed changes`, with singular forms for one (`1 outcome`,
  `1 proposed change`; `evidence` and `feedback` never change). Every change counts, whatever its status. Entries in "Unsorted" are not
  counted in the caption.

The only values the drawing works out are the number of entries in each column and the four numbers in the caption. There is no
acceptance flag, no goal-met flag and no score.

The drawing arithmetic is in `standard/presentation/rendering-review.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-REVIEW-GOAL` | error in a review, warning while drafting | no `sprint_goal` is written |
| `SBN-REVIEW-KIND` | missing: error in a review, warning while drafting; any other word: always an error | an entry has no `kind`, or a `kind` that is not `evidence`, `outcome`, `feedback` or `change` |
| `SBN-REVIEW-STATUS` | warning | a `status` is written on an entry that is not a change, or is not `proposed`, `accepted` or `declined` |
| `SBN-REVIEW-LINK` | error | a link joins a pair of kinds that is not allowed (see above) |
| `SBN-REVIEW-EVIDENCE` | warning | an outcome has no evidence linked to it: "outcome claimed without linked evidence" |

There is **deliberately no check for missing feedback, and no check that the review happened**: a column with nothing in it is an honest
sheet. Only an allowed link from evidence counts as evidence for an outcome.

**Drafts.** A missing goal or kind is an **error when the file is checked as finished** (review level) and a **warning while it is a
draft** (the convention of `flow.metrics@1`, `whys.tree@1`, `pdpc.chart@1`, `backlog.list@1` and `daily.board@1`). The picture is the
same either way.

## Not included in this version

- **Marking the review completed or the increment accepted.**
- **A goal-met judgement.**
- **Attendance.**
- **Scoring.**
- **Time arithmetic.** `sprint` is text shown as written.
- **Several sprints on one page.** One view is one sprint.
- **Automatic updates to the backlog profile.** A change card is text; it does not edit a `backlog.list@1` view.

Gallery example: `website/examples/basics/166-review.sbnd`.
