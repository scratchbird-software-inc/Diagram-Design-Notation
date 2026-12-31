# A3 problem-solving sheet (`a3.sheet@1`)

Catalogue entry C057, "A3 problem solving". `a3.sheet@1` draws **one problem-solving sheet on one page**: a bordered sheet with seven
numbered sections, read down the left column and then down the right. It records what the team thinks, in the order the A3 method
asks for it. It never claims that the analysis found the true root cause.

## What this version covers, and what it does not

The catalogue entry covers A3 problem-solving records that connect context, present condition, target, analysis, countermeasures and
follow-up. This version covers **one sheet, written once, as a record**. Filling in the sections does not show that the analysis is
right or that the countermeasures work, and the drawing never says so.

## The sheet and its sections

| Item | Drawn as |
|---|---|
| The view | **The sheet**. The view's own title is the title of the sheet |
| `container` element with `x_a3.section` | One of the **seven sections** |
| `object` element written indented under a section | An **entry** in that section |
| `note` | A note. It stands to the right of the sheet. It is not an entry |

No role was added. As in `kanban.board@1`, `dmaic.project@1` and `eightd.report@1`, **an element indented under a container is in that
container** (the profile's `nested_children`: `container` to `object`), and the entries stack in the order written.

The seven sections are always drawn in this order, whatever order the containers are written in: the **left column** is Background,
Current condition, Target, Analysis (top to bottom), the **right column** is Countermeasures, Plan, Follow-up. A container's own title is
not drawn. The number, the name and the one-line description of each section are fixed English text.

| Value | Number and name | Description under the name |
|---|---|---|
| `background` | 1 Background | Why this matters |
| `current` | 2 Current condition | What is happening now |
| `target` | 3 Target | What we want to reach |
| `analysis` | 4 Analysis | Why it is happening |
| `countermeasures` | 5 Countermeasures | What we will change |
| `plan` | 6 Plan | Who does what, and by when |
| `followup` | 7 Follow-up | How we will check it worked |

## Settings

On the **view**, in `projection.options` (both optional, plain text shown as written, never checked and never read as a date):

| Option | Meaning |
|---|---|
| `owner` | The person who owns the sheet. Drawn in the header strip as `Owner: ...` |
| `date` | The date of the sheet, in any wording. Drawn in the header strip as `Date: ...` |

When neither is written there is no header strip.

On a section container (`metadata.x_a3`):

| Field | Type | Meaning |
|---|---|---|
| `section` | text | `background`, `current`, `target`, `analysis`, `countermeasures`, `plan` or `followup` |

On an entry (`metadata.x_a3`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `note` | text | A short text drawn in small type under the entry's title |
| `kind` | `fact`, `measure`, `action` or `evidence` | Drawn as a small word badge above the title |
| `owner` | text | Drawn as written, after the word Owner |
| `due` | text, a date `YYYY-MM-DD` | Actions only. Drawn after the word Due. On any other kind it is ignored (not drawn, not checked) |
| `baseline`, `target` | number | Measures only. Drawn as written: `18 -> 5 percent`, `Baseline 18 percent` or `Target 5 percent`. No arithmetic. On any other kind they are ignored |
| `unit` | text | Measures only. Drawn after the numbers |

## What is drawn

- The **sheet**: one bordered frame round everything. The sections are as high as their own content, so the two columns usually end at
  different heights; the frame follows the taller column.
- A **header strip** at the top of the frame, only when `owner` or `date` is written.
- Seven **sections**, each with a number badge (1 to 7), its name, its one-line description and its entries stacked below. A section with
  no entries shows a dashed box saying `None written`. A section no container names is drawn the same way.
- In **Countermeasures** and in **Plan**, when the section holds at least one entry of kind `action`, the line `k of m actions have an
  owner`: `m` counts the actions of that section and `k` those with an owner. These two lines are the only values the drawing works out.
  There is no status, no score and no progress figure.
- An entry in no section is listed under the sheet, marked `(no section)`. A container that cannot be a section is listed there too,
  with the reason in brackets.

The drawing arithmetic is in `standard/presentation/rendering-a3.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-A3-SECTION` | error; for a name or placing that is only missing, an error in a review and a warning while drafting | a container has no `x_a3.section` (missing), or a value that is not one of the seven (error), or two containers name the same section (error; their entries are drawn together in that section), or an entry is in two sections (error), or an entry is in no container (missing) |
| `SBN-A3-EMPTY` | warning | a section has no entries, or no container names it |
| `SBN-A3-TARGET` | warning | the Target section has a container but no entry of kind `measure` with a numeric `target` |
| `SBN-A3-ANALYSIS` | warning | Countermeasures has entries while Analysis has none: countermeasures need some analysis behind them |
| `SBN-A3-OWNER` | warning | an entry of kind `action`, in any section, has no owner |
| `SBN-A3-DATE` | error | the `due` of an action is not a real date written `YYYY-MM-DD` |
| `SBN-A3-NUMBER` | error | the `baseline` or `target` of a measure is written but is not a number |

A `kind` other than the four words is an error of the file's schema. An empty Target section gives both `SBN-A3-EMPTY` and
`SBN-A3-TARGET`; a Target section that no container names gives only `SBN-A3-EMPTY`.

**Drafts.** A section name or placing that is missing is an **error when the file is checked as finished** (review level) and a
**warning while it is a draft** (the convention of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1`,
`sipoc.table@1`, `pdca.cycle@1`, `dmaic.project@1`, `eightd.report@1` and `whys.tree@1`). The picture is the same either way. The
warnings are never errors, and the drawing is the same with or without them.

## Not included in this version

- **Automatic root-cause conclusions.** A cause is in the Analysis section because the author put it there.
- **The older six-section variants** of the A3 form. This version has the seven sections above.
- **Sign-off or approval flow.** Nobody approves the sheet.
- **Images or charts stored inside a section.**
- **Several sheets on one page.** One view is one sheet.
- **Effectiveness scoring.** Nothing measures whether a countermeasure worked.

Gallery example: `website/examples/basics/160-a3-sheet.sbnd`.
