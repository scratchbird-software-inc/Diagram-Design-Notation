# Quality plan (`qplan.sheet@1`)

Catalogue entry C071, "Quality plans". `qplan.sheet@1` draws **one quality (control) plan**: the **steps** of a process in the order written, as a table, and for each step the
**characteristics** to be controlled, the **method** used, the **acceptance criterion**, who is **responsible** and the **evidence** kept. It records **what the author wrote**. It never
certifies anything, never runs or schedules inspection, and never says that a criterion was met.

## What this version covers, and what it does not

The catalogue entry says "Quality/control plans linking steps, characteristics, methods, acceptance criteria, responsibilities and evidence" and excludes "certification or the execution of
inspection equipment". DDN is a notation, so **this profile writes down a plan; it does not run one**. A plan that is drawn here is not a certified plan, and nothing here says that a step
was carried out or a criterion met.

**Not in version 1:** certification, inspection scheduling or frequency calculation, sampling plans, statistical rules, reaction plans as structured data (a reaction plan can be written in
the `note` of a step), measurement-system analysis, revision history (the revision is part of the plan text).

## The elements

| Item | Drawn as |
|---|---|
| The view | **The plan**: the header band, the table, the flow column with the links, the caption and the numbered list of links |
| `object` element (`x_qplan.kind step`, or no kind) | A **step**: one block of rows of the table, in the order written |
| `connect ... as sysml.trace`, from a step to a LATER step | A **feeds** link: a small arrow in the flow column with a number badge |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not a step |

No role was added: `object` already means "a plain box". The existing directed relation `sysml.trace` is used for the links, as the strategy map, the Double Diamond and the 1-2-4-All record
do, because it claims nothing stronger than "is connected to"; here it means only that the author wrote that the earlier step feeds the later one. Its endpoints are objects. Ordinary
sequence needs no link: the steps are already in order.

## Settings

The view options (both text), written under `projection.options` of the view. **Option names:** `plan` is free (no other profile uses it) and is not prefixed; `qplan_scope` is prefixed so
that it cannot be mistaken for options named `scope` elsewhere.

| Option | Type | Meaning |
|---|---|---|
| `plan` | text | The name and revision of the plan exactly as written, for example `Steel bracket B-12, revision C`. Drawn in the header band. Required |
| `qplan_scope` | text | Optional. The scope as written, for example `product X, line 2`. Drawn in the band as `Scope: ...` |

On a step (`metadata.x_qplan`), all optional, all text as written: `kind` (`step`; a missing kind is accepted, any other word is an error and the element is still drawn as a step), `number`,
`owner`, `note`, and the four lists `characteristics`, `methods`, `criteria` and `evidence`. The title of the element is the name of the step. `number` may also be written as a number (for
example `30` without quotes); it is then drawn as its digits.

## The four lists

Each list is one text. It is **split at every semicolon**, each item trimmed. A semicolon inside brackets is **not special**: `Size (length; width)` is two items. Empty items at the **end** are
dropped; an empty item in the **middle** is kept and holds its position (`Calliper;; Height gauge` has an empty second item).

The lists are **aligned by position**: item k of `methods`, `criteria` and `evidence` belongs to item k of `characteristics`. A list may be **shorter** than `characteristics` (the missing
cells are drawn empty). It may **not be longer**: that is an error, and the extra items are still drawn, in rows with an empty characteristic cell, so no text is lost.

## Numbers

A step is drawn with the `number` written (its text, or its digits when written as a number). A step with **no number** takes its **position among all steps in the order written, counted from
1**, and is drawn with it. Numbers are never sorted or checked for order; two steps with the same number text (compared ignoring capital letters and extra spaces) are a warning.

## The table

Columns, left to right: **Step**, **Characteristic**, **Method**, **Acceptance criterion**, **Owner**, **Evidence**. A step is one **block of rows**: as many rows as the longest of its four lists
(at least one). The step cell (number, name, note) and the owner cell span the block. A step with no characteristics is one row with its name only. **All authored text is drawn**: the rows and
the columns grow, and nothing is cut.

## Links

A link is drawn as a **small arrow in a flow column** to the left of the table, from the middle of the block of the earlier step to the middle of the block of the later step, with its own
lane. Each link carries a **number badge** and the links are **numbered in the order written**. Under the caption a **numbered list** gives each link as "n. 10 Cut feeds 40 Weld" (the number and
the name of each step, as drawn), so no text is lost where lines cross. A link written twice is drawn and counted once. A link that is an error is not drawn and not counted.

## The only derived values

The caption **"s steps, c controls"** (`1 step`, `1 control`): s is the number of steps and c the number of non-empty `characteristics` items over all steps. The other derived values are the
automatic step numbers and the link numbers. There is no coverage score, no completeness claim, no pass or fail and no readiness, and no diagnostic about the number of steps or controls.

## Diagnostics

| Code | Severity | Condition |
|---|---|---|
| `DDN-QPLAN-PLAN` | warning while drafting, error in a review | No `plan` text is written |
| `DDN-QPLAN-KIND` | error | An `x_qplan.kind` other than `step` |
| `DDN-QPLAN-LISTS` | error | `methods`, `criteria` or `evidence` has more items than `characteristics` |
| `DDN-QPLAN-CRITERION` | warning | A characteristic with no acceptance criterion at the same position ("characteristic without an acceptance criterion") |
| `DDN-QPLAN-METHOD` | warning | A characteristic with no method at the same position |
| `DDN-QPLAN-OWNER` | warning | A step with controls and no `owner` |
| `DDN-QPLAN-LINK` | error | A link to or from something that is not a step, from a step to itself, or to an earlier step in the order written |
| `DDN-QPLAN-DUPLICATE` | warning | Two steps with the same number text, or the same link written twice |
| `DDN-QPLAN-EMPTY` | warning | No step at all |

There is **no diagnostic** about the number of steps or controls, or about an empty evidence cell.
