# Cybersecurity current and target profile (`csf.profile@1`)

Catalogue entry C105, "Cybersecurity current and target profiles". `csf.profile@1` draws **one profile record in the style of a NIST CSF 2.0 profile**: for each **outcome** the author chooses to
include, the **current state**, the **target state**, the **evidence** for the current state and the **improvement action** for a gap. It records **what the author wrote**. It never certifies
conformance to anything, never scores or rates maturity, never says that a profile is complete, and never supplies or checks the framework's outcome catalogue.

## What this version covers, and what it does not

The catalogue entry says "NIST CSF 2.0 current/target profile records, outcome mappings, evidence and improvement gaps" and excludes "NIST certification or an automatic numeric maturity/compliance
score". DDN is a notation, so **this profile writes down a record; it does not assess anything**. The outcome identifiers (for example `GV.OC-01`), the function names, the statements and the
state names are **text the author writes, drawn as written**. Nothing is checked against the framework.

**Not in version 1:** the NIST CSF outcome catalogue itself, tiers, implementation examples, informative references, automatic numeric maturity or compliance scores, certification, comparing two
profiles automatically (a current profile and a target profile are two views of the same outcome list here: the Current and Target columns), organisational profiles of several systems.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The profile**: the header band, the table, the caption |
| `object` element (`x_csf.kind outcome`, or no kind) | An **outcome**: one row of the table, in the order written |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not an outcome |

No role was added: `object` already means "a plain box". The profile has no relation: the Current and Target columns carry what a link would.

## Settings

The view options (all text), written under `projection.options` of the view. **Option names:** `csf_profile`, `csf_levels` and `csf_note` are all prefixed, because `profile` and `levels` are
words other profiles use for other things. No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `csf_profile` | text | The name of the profile as written, for example `Payments platform`. Drawn in the header band. Required |
| `csf_levels` | text | The author's ordered list of state names from lowest to highest, separated by semicolons, for example `not started; partial; implemented; verified`. At least two different names. Required |
| `csf_note` | text | Optional. A note as written, for example which version of the framework was used. Drawn in the band under the ladder |

On an outcome (`metadata.x_csf`), all optional, all text as written: `kind` (`outcome`; a missing kind is accepted, any other word is an error and the element is still drawn as an outcome),
`outcome` (the identifier), `function` (for example `Govern`), `category`, `current` and `target` (each one of the levels), `evidence`, `action` and `note`. The title of the element is the
outcome statement.

## The levels

`csf_levels` is split at **every semicolon**, each name trimmed, empty names dropped. Two names are the same when they are equal **ignoring capital letters, spaces at both ends and repeated
spaces**. A `current` or `target` matches a level by the same comparison; when the levels repeat a name, the first one is used (and the repetition is an error). The level name drawn in a cell is
the name as written in `csf_levels`; a state that is not a level is drawn as written.

## The table

The columns are **Outcome**, **Current**, **Target**, **Gap**, **Evidence** and **Action**. The Outcome cell holds the identifier, the statement, then `Category: ...` and the note when written.
**Function headings** are full-width rows: consecutive outcomes with the same function text (compared as above) stand under one heading that shows the function as written the first time; the same
function written again, not next to the first, gets a heading again. An outcome with no function stands under no heading, except that one that follows an outcome that has a function begins a
heading of the fixed words `No function written`.

The Current and Target cells hold the level name and, under it, the **ladder**: one small box for each level left to right, the boxes up to and including the level of the state filled (with a dark ink, or with the accent of the theme under a dark theme, so that it stays visible) and the others empty (an outline). It is the same ladder for both columns so the two can be compared by eye. A missing or unrecognised state gets a ladder of empty boxes. The header
band repeats the levels as a row of names, left to right.

## The only derived values

The **Gap** word of each row: `below target` when the current state is lower in the levels than the target, `at target` when they are the same level, `above target` when it is higher, and
nothing when either state is missing or not one of the levels. And the **caption**: `n outcomes: b below target, a at target, o above target (u unset)`. A count of zero is left out; `u` counts
the outcomes whose current or target state is missing or not a level; `1 outcome` for one; `0 outcomes` for none. There is no score, no percentage, no maturity level of the profile or of a
function, no average, and no statement that the profile is complete, compliant or certified. The ladder carries no meaning beyond the order the author wrote.

## Diagnostics

| Code | When |
|---|---|
| `DDN-CSF-PROFILE` | No `csf_profile`: a warning while drafting, an error in a review |
| `DDN-CSF-LEVELS` | `csf_levels` has fewer than two different names or repeats a name: an error. It is missing: a warning while drafting, an error in a review |
| `DDN-CSF-STATE` | A `current` or `target` that is not one of the levels: an error (checked when the levels are written). A missing `current` or `target`: a warning while drafting, an error in a review |
| `DDN-CSF-KIND` | An unknown `x_csf.kind`: an error |
| `DDN-CSF-EVIDENCE` | An outcome whose current state is above the lowest level and that has no evidence ("state claimed without evidence"): a warning |
| `DDN-CSF-ACTION` | An outcome below its target with no action: a warning |
| `DDN-CSF-DUPLICATE` | Two outcomes with the same identifier text (compared as above): a warning |
| `DDN-CSF-EMPTY` | No outcome: a warning |

There is deliberately **no diagnostic about the number of outcomes, about coverage of the framework, or about any score**: the author chooses which outcomes to include.
