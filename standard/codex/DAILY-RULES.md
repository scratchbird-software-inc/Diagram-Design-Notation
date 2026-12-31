# Daily progress inspection (`daily.board@1`)

Catalogue entry C042, "Daily progress inspection". `daily.board@1` draws **one day's view of a sprint**: the sprint goal, the work in
progress, the impediments and the updates the team chose to record. It is an **inspection of progress towards the goal**, not a status
report. It has no "yesterday, today, blockers" form, it keeps no attendance, and it never assigns work.

## What this version covers, and what it does not

C042 covers "daily inspection view of sprint goal, current work, impediments and updates" and excludes "a mandatory three-question status
report or automatic attendance assessment". This version keeps to the exclusion: every column is optional, nothing is required of any
person, and no check looks at who is or is not named.

## The items

| Item | Drawn as |
|---|---|
| The view | **The picture**, with its options `sprint_goal` and `day` in the header band |
| `object` element | An **entry**: one card in a column, chosen by its `kind` |
| `assoc` connector | A **link** from an impediment to the work item it blocks: a plain line between the two cards |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. The link uses `assoc`, as `whys.tree@1` and `pdpc.chart@1` do: it is a plain line that points nowhere, so the board
claims no cause and no flow. The link is written **from the impediment to the work item**.

## Settings

On the view (`projection.options`), both text:

| Option | Meaning |
|---|---|
| `sprint_goal` | The goal of the sprint, as written. Drawn in the header band. Missing is `SBN-DAILY-GOAL` |
| `day` | Optional. The day of the sprint, as written, for example `Day 4 of 10`. Drawn at the right of the header band. **Never computed** |

On an entry (`metadata.x_daily`), all text and all optional except `kind`:

| Field | Meaning |
|---|---|
| `kind` | `work`, `impediment` or `update`. Chooses the column. Missing is a draft warning and a review error; any other word is an error (`SBN-DAILY-KIND`) |
| `state` | Read on a work item. Free text, drawn as written, for example `in progress` |
| `owner` | Who the author names, as written. It is never assigned |
| `note` | A short note, drawn in small type |
| `raised` | Read on an impediment. Text, for example a date or `Day 3`, drawn as written. Nothing is computed from it |
| `status` | Read on an impediment: `open` or `resolved`, drawn as a red filled circle (open) or a green tick (resolved). Absent means no mark |

The text of every field is trimmed; a field that is empty after trimming counts as absent.

## What is drawn

- The **header band**: "Sprint goal" and the goal, with the day at the right of the first line. With no goal the band is dashed and says
  "No sprint goal written".
- **Three columns**, left to right: "Work in progress", "Impediments", "Updates". Each shows its heading and `n entries` (`1 entry` for
  one). The columns are always drawn. An empty one says "No entries written".
- In each column, the **cards** in the order written. A work item shows `State: ...`; an impediment shows `Open` or `Resolved` and
  `raised ...`; every card can show `Owner: ...` and its note.
- A **fourth column, "Unsorted"** (dashed), only when some entry has no valid kind. It stands after the three.
- **Links**: a plain line between the two cards, from the impediment to the work item.
- A **caption** under the columns: `n work items, i impediments (o open), u updates`, with singular forms for one. Entries in
  "Unsorted" are not counted in the caption.

The only values the drawing works out are the number of entries in each column and the three numbers in the caption. There is no
velocity, no burndown, no health score and no attendance.

The drawing arithmetic is in `standard/presentation/rendering-daily.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-DAILY-GOAL` | error in a review, warning while drafting | no `sprint_goal` is written |
| `SBN-DAILY-KIND` | missing: error in a review, warning while drafting; any other word: always an error | an entry has no `kind`, or a `kind` that is not `work`, `impediment` or `update` |
| `SBN-DAILY-STATUS` | warning | a `status` is written on an entry that is not an impediment, or is neither `open` nor `resolved` |
| `SBN-DAILY-LINK` | error | a link does not start at an impediment, or does not end at a work item |
| `SBN-DAILY-STALE` | warning | an impediment is `open` and has no `raised` text |

There is **deliberately no check for a board with no impediments, no updates or no owners**, and no attendance of any kind: an empty
column is an honest day.

**Drafts.** A missing goal or kind is an **error when the file is checked as finished** (review level) and a **warning while it is a
draft** (the convention of `flow.metrics@1`, `whys.tree@1`, `pdpc.chart@1` and `backlog.list@1`). The picture is the same either way.

## Not included in this version

- **A mandatory three-question format** (yesterday, today, blockers).
- **Attendance assessment.**
- **Burndown or velocity.**
- **Time arithmetic** from `day` or `raised`: both are text shown as written.
- **Assignment of work.** `owner` is text the author writes.
- **Several sprints on one page.** One view is one sprint on one day.

Gallery example: `website/examples/basics/165-daily.sbnd`.
