# Change enablement (`chg.log@1`)

Catalogue entry C114, "Change enablement". `chg.log@1` draws **one change record log**: each **change** with its type, the objects it affects, the plan, the criteria the review will use, the **approvals as records** (who recorded what decision), the status and the observed outcome. It records **what the author wrote**. An approval here is **only a written record of someone's decision, never an authorisation**: nothing in DDN approves or blocks a change, nothing performs or schedules a change, and nothing judges whether a change was good.

## What this version covers, and what it does not

The catalogue entry includes "Change records with affected objects, plan, review criteria, approvals as records and observed outcome" and excludes "Authoritative approvals in disconnected local mode or automatic infrastructure changes". DDN is a notation, so **this profile writes changes down; it approves, schedules and performs nothing**. All names, texts, dates and words are **text the author writes, drawn as written**.

**Not in version 1:** authorisation or workflow enforcement, change calendars and collision detection, risk scoring, rollback automation, links to configuration items, emergency-change policy, and any approval counting rule (how many approvals a status needs is the organisation's rule, not DDN's). There is no percentage, no success rate and no risk rating.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The log**: the header band, the table of changes, the caption |
| `object` element (`x_chg.kind change`, or no kind) | A **change**: one row of the table, in the order written, numbered 1, 2, 3 |
| `note` | A note of the drawing. It stands to the right. It is not a change |

No role was added and the profile has no relation. An `object` whose kind is not `change` is an error.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `chg_log` and `chg_note` are prefixed, because plain names such as `scale` and `note` belong to other profiles. No existing option has either name.

| Option | Type | Meaning |
|---|---|---|
| `chg_log` | text | The name of the log as written, for example `Production changes, week 51`. Drawn in the header band. Required |
| `chg_note` | text | Optional. A note as written, drawn in the band |

On a **change** (`metadata.x_chg`), all optional text: `kind` (`change`; a missing kind is accepted), `id` (as written), `type` (as written, for example `standard` or `emergency`; never validated), `affected` (a semicolon list of the affected objects, as written, drawn one on each line), `plan` (as written), `criteria` (a semicolon list: the criteria the review will use), `met` (a semicolon list: the criteria recorded as met), `approvals` (a semicolon list of records `Who: decision`), `status`, `outcome`, `result` (what was observed, as written) and `note`. The **title** is the change as written.

## Lists, criteria and approval records

A list is split at every semicolon; each item is trimmed and empty items are dropped. A `met` item is **matched** to a `criteria` item ignoring capital letters and spaces at both ends (inner spaces count). A criterion is **ticked** when a `met` item matches it; its box is empty otherwise. The tally is **p of n**: n is the number of criteria and p the number that are ticked; a change with no criteria has no tally. A `met` item that matches no criterion is still drawn, ticked, with the words `(not in criteria)`; it does not count in p.

An **approval record** is split at the **last colon**: the text before it (trimmed) is `Who`, as written (it may contain colons); the text after it (trimmed) is the `decision`, one of the fixed lowercase words `approved`, `rejected` or `deferred`. Each record is drawn on its own line: the `Who` text and a decision chip. A record with no colon, or with an empty `Who` or an empty decision, does not parse and is drawn as written, without a chip. A decision that is not one of the three words is an error and is drawn as written in a grey chip.

## Status and outcome

`status` is one of the fixed lowercase words `proposed`, `approved`, `scheduled`, `implemented`, `closed` or `cancelled`; any other word is an error and is drawn as written in a grey chip; missing is allowed and drawn blank. `outcome` is one of `successful`, `partial`, `failed` or `rolled back`; any other word is an error; missing is allowed. The `result` text is drawn under the outcome chip.

## The only derived values

The **row numbers**, the **tally** of each change and the **caption** `n changes: proposed a, approved b, scheduled c, implemented d, closed e, cancelled f`, written `name x`, in that order, zero counts left out (`1 change`; no changes: `0 changes`). A change with a missing or unknown status counts only in n.

## Diagnostics

| Code | When |
|---|---|
| `DDN-CHG-LOG` | No `chg_log`: a warning while drafting, an error in a review |
| `DDN-CHG-KIND` | A kind that is not `change`: an error. A missing kind is accepted |
| `DDN-CHG-STATUS` | A status that is not one of the six words: an error |
| `DDN-CHG-OUTCOME` | An outcome that is not one of the four words: an error |
| `DDN-CHG-APPROVAL` | An approval record that does not parse, or a decision that is not `approved`, `rejected` or `deferred`: an error |
| `DDN-CHG-MET` | A `met` item that matches no `criteria` item: a warning |
| `DDN-CHG-NOAPPROVAL` | Status `scheduled`, `implemented` or `closed` with no `approved` record: a warning ("status without a recorded approval"; it is about the record only) |
| `DDN-CHG-REJECTED` | A `rejected` record on a change whose status is `scheduled`, `implemented` or `closed`: a warning |
| `DDN-CHG-OUTCOMEEARLY` | An outcome on a change whose status is `proposed`, `approved`, `scheduled` or `cancelled`: a warning |
| `DDN-CHG-CLOSED` | Status `closed` with no outcome: a warning |
| `DDN-CHG-PLAN` | A change with no plan: a warning |
| `DDN-CHG-AFFECTED` | A change with no affected objects: a warning |
| `DDN-CHG-DUPLICATE` | Two changes with the same `id` text (ignoring capital letters and spaces at both ends): a warning |
| `DDN-CHG-EMPTY` | No change: a warning |

There is deliberately **no diagnostic about how many changes there are, about timing, about collisions between changes or about risk**.

## Drawn labels

The column headings, the words of the chips, `(not in criteria)`, the tally words `of` and the caption words are drawn in English and cannot yet be translated (the same open point as the earlier types).
