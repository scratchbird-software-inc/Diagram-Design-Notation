# Validation planning (`val.plan@1`)

Catalogue entry C098, "Validation planning". `val.plan@1` draws **one validation plan record**: what a thing is **intended to be used for**, who the **stakeholders** are, the **scenarios** chosen to test whether it fits that use, the **acceptance criteria** of each scenario, what was **observed** and the **result the author records**. It records **what the author wrote**. A result is **only the author's recorded word**: nothing in DDN decides that a scenario passed, nothing certifies fitness for use, and nothing judges how well the scenarios cover the intended use.

## What this version covers, and what it does not

The catalogue entry includes "Validation plans linking intended use, stakeholders, scenarios, criteria and observed outcomes" and excludes "Automatic fitness-for-use certification". DDN is a notation, so **this profile writes a plan down; it runs and certifies nothing**. All names, texts and words are **text the author writes, drawn as written**.

**Not in version 1:** certification or sign-off, test automation or execution, traceability matrices to requirements (other profiles cover requirements), sampling or statistics, and schedules. There is no percentage, no pass rate, no coverage figure and no overall verdict.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The plan**: the header band, the stakeholder chips, the table of scenarios, the caption |
| `object` element (`x_val.kind stakeholder`) | A **stakeholder chip**, in the order written. Its title is the stakeholder or group; the optional `concern` is drawn under it in a smaller line |
| `object` element (`x_val.kind scenario`) | A **scenario**: one row of the table, in the order written, numbered 1, 2, 3. Its title is the scenario as written |
| `object` element with no kind or an unknown kind | Listed under a last heading, **Kind missing or unknown**; not counted |
| `note` | A note of the drawing. It stands to the right. It is not a scenario |

No role was added and the profile has no relation.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `val_plan`, `val_use` and `val_note` are prefixed. Plain names such as `scale` (owned by the gantt chart) and `note` belong to other profiles; no existing option has any of the three names.

| Option | Type | Meaning |
|---|---|---|
| `val_plan` | text | The name of the plan as written, for example `Counter ordering app, spring release`. Drawn in the header band. Required |
| `val_use` | text | The intended use as written. Drawn in the header band under the words Intended use. Required |
| `val_note` | text | Optional. A note as written, drawn in the band |

On an element (`metadata.x_val`), all optional text: `kind` (`stakeholder` or `scenario`), `id` (as written), `concern` (of a stakeholder), `stakeholders` (a semicolon list of stakeholder titles), `criteria` (a semicolon list: the acceptance criteria, one on each line), `met` (a semicolon list: the criteria recorded as met), `observed` (as written), `result` and `note`.

## Lists, matches, boxes and the tally

A list is split at every semicolon; each item is trimmed and empty items are dropped. A `stakeholders` item is **matched** to a stakeholder element ignoring capital letters and spaces at both ends (inner spaces count); the Stakeholders cell draws the **title of the matched element**, or the item as written when nothing matches. A `met` item is matched to a `criteria` item in the same way. A criterion is **ticked** when a `met` item matches it; its box is empty otherwise. The tally is **p of n**: n is the number of criteria and p the number that are ticked; a scenario with no criteria has no tally. A `met` item that matches no criterion is still drawn, ticked, with the words `(not in criteria)`; it does not count in p. Boxes and ticks follow the change log (`chg.log@1`): the tick is a filled shape, so that dark and high-contrast themes keep it.

## Result

`result` is one of the fixed lowercase words `not run`, `passed`, `failed` or `inconclusive`; any other word (also `Passed` with a capital) is an error and is drawn as written in a grey chip; missing is allowed and drawn blank. The word is only what the author recorded.

## The only derived values

The **row numbers**, the **tally** of each scenario, the matched stakeholder titles and the **caption** `n scenarios: not run a, passed b, failed c, inconclusive d; s stakeholders`, written `name x` in that order, zero counts left out (`1 scenario`, `1 stakeholder`). A scenario with a missing or unknown result counts only in n. Elements with a missing or unknown kind are not counted.

## Diagnostics

| Code | When |
|---|---|
| `DDN-VAL-PLAN` | No `val_plan`, or no `val_use`: a warning while drafting, an error in a review |
| `DDN-VAL-KIND` | A kind that is not `stakeholder` or `scenario`: an error. A missing kind: a warning while drafting, an error in a review |
| `DDN-VAL-RESULT` | A result that is not one of the four words: an error |
| `DDN-VAL-STAKEHOLDER` | A scenario that names a stakeholder that no element has: an error. A scenario with no stakeholders: a warning |
| `DDN-VAL-MET` | A `met` item that matches no `criteria` item: a warning |
| `DDN-VAL-PASSED` | Result `passed` with a criterion not recorded as met ("passed with criteria outstanding"), or with no `observed`: a warning |
| `DDN-VAL-CRITERIA` | A scenario with no criteria: a warning |
| `DDN-VAL-UNUSED` | A stakeholder named by no scenario: a warning |
| `DDN-VAL-DUPLICATE` | Two scenarios with the same `id` text, or two stakeholders with the same title (ignoring capital letters and spaces at both ends): a warning |
| `DDN-VAL-EMPTY` | No scenario: a warning |

There is deliberately **no diagnostic about how many scenarios there are or about how well they cover the intended use**.

## Drawn labels

The column headings, the words of the chips, `Intended use`, `Stakeholders`, `(not in criteria)`, the tally words `of` and the caption words are drawn in English and cannot yet be translated (the same open point as the earlier types).
