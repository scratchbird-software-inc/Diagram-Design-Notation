# Risk response plan (`rrp.plan@1`)

Catalogue entry C108, "Risk response planning". `rrp.plan@1` draws **one risk response plan record**: for each risk the author chose to plan for, the **response**, the **owner**, the **trigger** that would start it, the **actions**, the **residual assessment** against the starting assessment, who **accepted** any residual risk, and the **follow-up evidence**. It records **what the author wrote**. It never accepts a residual risk on anyone's behalf, never executes or schedules a remedy, never scores risk, and never says that a plan is adequate.

## What this version covers, and what it does not

The catalogue entry includes "Risk response plans, owners, triggers, actions, residual assessments and follow-up evidence" and excludes "Automatic acceptance of residual risk or external remedial execution". DDN is a notation, so **this profile writes down a plan; it decides nothing**. The identifiers, statements, owners, triggers, actions, names and evidence are **text the author writes, drawn as written**.

**Not in version 1:** a risk register or scoring (the profile only records the author's level names), probability and impact grids, execution of a remedy, scheduling or reminders, automatic acceptance or sign-off, cost, links to other records.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The plan**: the header band, the table, the caption |
| `object` element (`x_rrp.kind plan`, or no kind) | A **plan**: one row of the table, in the order written |
| `note` | A note of the drawing. It stands to the right. It is not a plan |

No role was added and the profile has no relation.

## Settings

The view options (all text), written under `projection.options` of the view. **Option names:** `rrp_plan`, `rrp_levels` and `rrp_note` are all prefixed, because `plan` and `levels` are words other profiles use for other things. No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `rrp_plan` | text | The name of the plan as written. Drawn in the header band. Required |
| `rrp_levels` | text | The author's ordered list of assessment level names from lowest to highest, separated by semicolons, for example `low; medium; high; severe`. At least two different names. Required |
| `rrp_note` | text | Optional. A note as written, drawn in the band under the ladder |

On a plan (`metadata.x_rrp`), all optional, all text as written except where a fixed word is named: `kind` (`plan`; a missing kind is accepted, any other word is an error), `id`, `response` (one of the lowercase words `avoid`, `mitigate`, `transfer`, `accept`, `escalate`), `owner`, `trigger` (the condition or event that starts the response), `actions` (a list separated by semicolons), `before` (the starting assessment, one of the levels), `after` (the residual assessment, one of the levels), `accepted_by`, `evidence`, `status` (one of `planned`, `active`, `closed`; missing is allowed and drawn blank) and `note`. The title of the element is the risk statement.

## The levels and the actions

`rrp_levels` and `actions` are split at **every semicolon**, each item trimmed, empty items dropped. Two level names are the same when they are equal **ignoring capital letters, spaces at both ends and repeated spaces**. A `before` or `after` matches a level by the same comparison (the first one when the levels repeat a name); the level name drawn in a cell is the name as written in `rrp_levels`, and an assessment that is not a level is drawn as written. Each action is drawn on its own line with a bullet; a long action wraps under its first word.

## The table

The columns are **No.**, **Risk** (the id, the statement, the note), **Response**, **Owner**, **Trigger**, **Actions**, **Before**, **After**, **Change**, **Accepted by**, **Evidence** and **Status**. The Response cell is a white chip with a coloured outline and dot for each word (a grey chip for an unknown word). The Before and After cells hold the level name and the **ladder**: one small box for each level, left to right, filled up to and including the level (with a dark ink, or the accent of the theme under a dark theme) and empty (an outline) after it; a missing or unrecognised assessment gets empty boxes.

## The only derived values

The row **numbers** (1, 2, 3 in the order written), the **Change** word (`lower` when `after` is below `before` in the levels, `same` when equal, `higher` when above, blank when either is missing or not a level) and the **caption** `n plans: m mitigate, a avoid, t transfer, c accept, e escalate; r lower, s same, h higher`. Zero counts are left out of each list; `1 plan`; a plan with a missing or unknown response is counted only in n; the part after the semicolon is left out when no plan has a Change word. There is no score, percentage, adequacy or approval statement.

## Diagnostics

| Code | When |
|---|---|
| `DDN-RRP-PLAN` | No `rrp_plan`: a warning while drafting, an error in a review |
| `DDN-RRP-LEVELS` | Fewer than two different names or a repeated name: an error. Missing: a warning while drafting, an error in a review |
| `DDN-RRP-RESPONSE` | A word that is not one of the five: an error. Missing: a warning while drafting, an error in a review |
| `DDN-RRP-STATE` | A `before` or `after` that is not one of the levels: an error (checked when the levels are written). A missing one: a warning |
| `DDN-RRP-KIND` | An unknown `x_rrp.kind`: an error |
| `DDN-RRP-STATUS` | An unknown status word: an error |
| `DDN-RRP-ACCEPT` | Response `accept` with no `accepted_by` (residual risk accepted by no named person): a warning |
| `DDN-RRP-OWNER` | A plan with actions and no owner: a warning |
| `DDN-RRP-TRIGGER` | A plan with no trigger: a warning |
| `DDN-RRP-HIGHER` | `after` above `before` (residual assessment above the starting assessment): a warning |
| `DDN-RRP-CLOSED` | Status `closed` with no evidence (closed without follow-up evidence): a warning |
| `DDN-RRP-DUPLICATE` | Two plans with the same id text (compared as above): a warning |
| `DDN-RRP-EMPTY` | No plan: a warning |

There is deliberately **no diagnostic about the number of plans, about coverage of a risk register, or about any score**.

## Drawn labels

The column headings, the response and status words, the Change words and the caption are drawn in English and cannot yet be translated (the same open point as the earlier types).
