# Check sheet (`check.sheet@1`)

Catalogue entry C065, "Check sheets" ("Check-sheet templates, observations, categories, timestamps and count summaries"). `check.sheet@1` draws **one check sheet**: a template of **categories** (rows)
against **columns** (for example days, shifts, machines or time stamps), with the **tally** of the observations written in each cell, the **total** of each row and column and a **grand total**.
With no counts written it is a **blank template**. It records **what the author wrote**. It is **not a spreadsheet** (no formulas, no cell references) and it **never claims** that an observer
or a measurement was reliable. The catalogue entry excludes "a generic spreadsheet or automatic measurement reliability", and so does this profile.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: the header band, the table, the lines of counts that were not read, the caption |
| `object` element (optionally `x_check.kind category`) | A **category**: one row of the table. Its title is the category as drawn on the left |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not a category |

No role was added: `object` already means "a plain box". There are no relations and no containers.

## Settings

View options (all text), written under `projection.options` of the view:

| Option | Meaning |
|---|---|
| `sheet` | The name or purpose of the sheet as written, drawn in the header band |
| `period` | A period as written, for example `week 12`, drawn in the header band as `Period: ...`. Never read as a date. (The same option the OKR tree uses.) |
| `check_columns` | The column labels in order, comma separated, drawn as written and never read as dates or numbers. **The option is not called `columns`** because that name already belongs to another option of the language (a number, a list of columns or references). Without it, the columns are the labels found in the `counts` of the rows, in order of first appearance |

On a category (`metadata.x_check`), all optional, all text:

| Field | Meaning |
|---|---|
| `kind` | `category`. A missing kind is accepted. Any other word is an error and the row is still drawn |
| `group` | A group name as written. Consecutive rows with the same group text (ignoring capitals, spaces at the ends and runs of spaces) are drawn under one group cell. The same group written again later is a new cell |
| `note` | A remark drawn in small type under the category |
| `counts` | `Label:number, Label:number`. Split at the commas; the **column label** is everything before the **last colon** of a part and is matched to a column label ignoring capitals and the spaces at the ends. The number must be a **finite, non-negative whole number** (up to 9007199254740991). The same column twice in one row: the numbers are added |

A category with no `counts` is an empty template row. Rows are drawn in the order written; nothing is sorted. A column label that contains a comma cannot be written (the text is split at commas).

## What is drawn

A table with the **group** column (only when some row has a group), the **category** column, one column for each label, a **Total** column on the right and a **Total** row at the bottom.

- A cell holding a whole number **n from 1 to 20** is drawn as **tally marks**: groups of four vertical strokes crossed by a diagonal fifth stroke, then single vertical strokes for the rest, with the number written small beside the strokes. The geometry is in `standard/presentation/rendering-check-sheet.md`.
- A number **above 20** is drawn as the number alone. **Zero, or no count, is drawn empty**: no dash is used, so an empty template cell stays blank.
- The Total of a row or column is the **plain sum** of the numbers written in it, drawn when at least one number was written there (so a row of zeros shows `0`) and empty otherwise. The grand total is the sum of everything, drawn when any number was written.
- Counts that do not read, and counts for a column that is not on the sheet, are **left out of every sum** and **drawn as written** under the table (`Not read, category: part; part` and `Not on the sheet, category: part`, the parts exactly as written). A column label repeated in `check_columns` is drawn once as a column and its repeat is written under the table (`Column written twice, drawn once: label`), so no text is lost.
- The **caption**: `c categories, k columns, n observations` (`n` is the grand total, 0 when nothing was counted; `1 category`, `1 column`, `1 observation` for one).

The only derived values are the row totals, the column totals, the grand total and the caption. There is **no percentage, no sorting, no Pareto ordering, no average and no statement about reliability**.

## A blank template

A sheet where no row has `counts` is simply a **blank template**. This is **not a diagnostic**: it draws the band, the header, the rows with empty cells and empty totals, and the caption `... 0 observations`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-CHECK-COLUMNS` | warning while drafting, error in a review | no column can be determined at all (no `check_columns` and no `counts`) |
| `SBN-CHECK-COUNTS` | error | a `counts` part that does not read as `Label:number`; a number that is not a finite non-negative whole number; a label that matches no column when `check_columns` is written (`Count for a column that is not on the sheet`) |
| `SBN-CHECK-DUPLICATE` | warning | two categories with the same title and group (ignoring capitals); the same column label twice in `check_columns` (drawn once); the same column twice in one row's `counts` (the numbers are added) |
| `SBN-CHECK-KIND` | error | a `kind` other than `category` |
| `SBN-CHECK-EMPTY` | warning | no category at all (unusual for a template, hence only a warning) |

There is **deliberately no check on the size of a number or on the number of categories or columns.**

## Not included in this version

- Formulas or cell references.
- Fractions or measurements instead of counts.
- Automatic sorting; Pareto ordering (the Pareto profile covers it).
- Per-observation timestamps stored separately (a time stamp can be a column label, as written).
- Validation of observers, or any claim that a count is reliable.

Gallery example: `website/examples/basics/182-check-sheet.sbnd`.
