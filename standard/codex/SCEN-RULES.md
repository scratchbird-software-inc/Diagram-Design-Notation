# Scenario board (`scen.board@1`)

Catalogue entry C022, "Scenario exploration". `scen.board@1` draws **one baseline and several named scenarios side by side**, as columns.
The rows are the assumptions that change between them and the measures the author supplies for each, with a short narrative for each
scenario. The only values the drawing works out are the plain differences between each scenario's supplied measure and the baseline's
supplied measure. The board never assigns a probability, never forecasts, and never says that a scenario is true or likely.

## What this version covers, and what it does not

The catalogue entry covers "named scenarios, changed assumptions, linked narratives and deterministic comparison measures". It excludes
"probabilistic forecasts without a selected model or scenario truth claims", and so does this version: there is no probability, no
forecast, no ranking and no "best scenario" mark. A scenario with a large difference is drawn like any other.

## The columns and the entries

| Item | Drawn as |
|---|---|
| The view | **The board** |
| `container` element | A **column**: the baseline or a scenario, with a header |
| `object` element held by a column | An **entry**: an assumption, a measure or a narrative, in a cell of that column |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. A column is a `container` because that role already means a group that holds other elements (the same use as a Kanban
column or a strategy-map perspective); an entry is an `object`, the plain box. In the file an entry is written **indented under** the column it
belongs to, which makes it a member of that column. There are no connectors in this version: scenarios are not linked to each other.

One baseline is written first, then the scenarios in the order they are to appear.

## Settings

`metadata.x_scen` on a column and on an entry. All are optional, and the checks below say what is expected. There are no view options
beyond the normal title.

| On | Field | Meaning |
|---|---|---|
| column | `kind` | `baseline` or `scenario` |
| column | `owner`, `note` | text drawn in small type in the column header, the owner as `Owner: ...` |
| entry | `kind` | `assumption`, `measure` or `narrative` |
| assumption, measure | `label` | the row key; the same label in two columns lines the two cells up on one row. When absent, the element's title is the label |
| assumption | `value` | what is assumed, as text as written (a number is drawn as written too) |
| measure | `value` | the number the author supplies |
| measure | `unit` | optional text drawn after the number, for example `euros` |
| narrative | `text` | the story in words, drawn wrapped and never read by the program. When absent, the element's title is the text |
| any entry | `owner`, `note` | text drawn in small type in the entry's cell |

## What is drawn

- A **header** for each column, in the order written: its name, then the tag `Baseline` or `Scenario`, then the owner and the note when written.
  A column of an unknown or missing kind has no tag.
- Three **row groups**, in this order, each with a heading bar: `Assumptions`, `Measures`, `Narratives`. A group with no row has no
  heading. Entries whose kind is missing or unknown are not hidden: they are drawn under a fourth heading, `Other entries`.
- **Rows** are the labels in the order they first appear when the columns are read left to right. A cell with no entry shows `-`. A label
  that is written in a scenario and not in the baseline has its baseline cell shown as `-`. The same label twice in one column (and kind)
  takes a second row of its own, lined up with the second occurrence of that label in the other columns. All the narratives of a column
  stand in the one cell of the row `Narrative`, one under another.
- In the row of a **measure**, a cell shows the number and the unit. In a scenario column it also shows the **difference** from the
  baseline's number on the same row.
- An entry that is in no column is drawn in one more column, dashed and marked `No column`, after the others.
- All text is always drawn. Cells wrap their text at spaces and the rows grow to fit; nothing is hidden for lack of room.
- A **caption** under the last row: `n scenarios, a assumptions, m measures`.

**The difference.** For a measure row and a scenario column the difference is the scenario's number minus the baseline's number, written with
an explicit sign (`+12`, `-3.5`), with at most 4 decimals and no trailing zeros, and `0` when it is zero. It is `-` when either number is
absent or is not a number. When the scenario's unit differs from the baseline's unit the difference is still drawn but is followed by ` ?`,
because the subtraction may mean nothing. A baseline column itself shows no difference. The baseline is the first column of kind `baseline`.

**Counts.** `n` is the number of columns of kind `scenario`; `a` and `m` are the numbers of assumption rows and measure rows. These and the
differences are the only values the drawing works out. There are no percentages, no ranking and no marker for a best or a worst scenario.

The drawing arithmetic is in `standard/presentation/rendering-scenario.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-SCEN-BASELINE` | warning while drafting, error in a review | there is no column of kind `baseline`, or there is more than one |
| `SBN-SCEN-KIND` | error, or warning while drafting | a kind that is not one of the known kinds is always an error; a missing kind is a warning while drafting and an error in a review |
| `SBN-SCEN-PARENT` | error | an assumption, measure or narrative is in no column; a column is inside another column; a column says it is an entry, or an entry says it is a column |
| `SBN-SCEN-NUMBER` | error | a measure `value` is missing or is not a finite number |
| `SBN-SCEN-UNIT` | warning | a measure label has different units in different columns, so a difference may be meaningless |
| `SBN-SCEN-DUPLICATE` | warning | the same label is written twice in one column within the same kind |
| `SBN-SCEN-NARRATIVE` | warning | a scenario has no narrative |
| `SBN-SCEN-CHANGE` | warning | every assumption of a scenario equals the baseline's, so nothing changed |

There is no check on probability, plausibility or the number of scenarios. The picture is still drawn when a warning or an error is reported.

## Not included in this version

- **Probabilities** and probabilistic forecasts of any kind.
- **Models** that compute a measure from the assumptions: every measure is a number the author supplies.
- **Percentages**, ranking and any marker of a best or worst scenario.
- **Charts**, scenario trees and time axes.
- **Links between scenarios.**

Gallery example: `website/examples/basics/172-scenario-board.sbnd`.
