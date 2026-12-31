# Production and fulfilment flow (`production.flow@1`)

Catalogue entry C153, "Production and fulfilment" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **production and fulfilment process plans, work and status records, constraints and observed handoffs**; excluded: **MES or WMS replacement, machine control and global scheduling or optimisation**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (EL16 Resource, EL17 Activity, EL18 Message, EL19 Event; RL25, RL28, RL29; VW03, VW09). No relation role is added: a handoff is an element, as a fact is in `olap.cube@1`, so that it can carry a count and be written in the same compact form as everything else. Where the wave 8 scope text goes beyond the catalogue wording, this file takes the narrower reading and says so below.
`production.flow@1` draws **a plan as ordered steps** with **authored constraints**, **work records** with a status word, and **observed handoffs** with a count. It records **what the author wrote** and counts it. It **schedules nothing, sequences nothing, optimises nothing and controls no machine**; it does not know what a number means.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the steps, the handoffs, the table of counts, the notes and anything not drawn |
| `container` with `kind` `step` | A **step**: a column with a header (the step title), its constraints and its work records. Steps stand **left to right in the order written** |
| `object` with `kind` `constraint`, written **inside a step** | A **constraint**: a line of the step's constraint box, the type word then the text (`capacity: Two saws, 40 frames a day`). The text is the element's title |
| `object` with `kind` `work`, written **inside a step** | A **work record**: a card in the step with a stripe and a fill of its status colour and its status also written as text |
| `object` with `kind` `handoff`, written **outside every step** | An **observed handoff**: an arrow from the step named `from` to the step named `to`, carrying its `count` |
| `note` | A note of the drawing. It stands to the right |

No role was added. A constraint or a work record is held by its step the way every `container` holds what is written inside it; **work records are drawn in the order written**. A step inside a step, an object inside an object, a constraint or a work record outside every step and a handoff inside a step are errors.

## Settings

The view has **no options of its own**: the order of the steps is the order written, and everything else is on the elements.
On a step (`metadata.x_production`): `kind` (`step`, optional) and `note` (text, listed in the Notes).
On a constraint: `kind` (`constraint`), `type` (one of the fixed words `capacity`, `material`, `time`, `other`) and the **title** (the text of the constraint). An optional `note`.
On a work record: `kind` (`work`), the **title** (the item), `id` (text, **unique in the view**, compared ignoring capital letters), `quantity` (a number, not negative: digits with an optional decimal part), `status` (one of the fixed words `planned`, `in-progress`, `blocked`, `done`, written in lower case) and `as_of` (a date written `YYYY-MM-DD` that is a day of the calendar). An optional `note`.
On a handoff: `kind` (`handoff`), `from` and `to` (the titles of two **different** steps, matched ignoring capital letters and extra spaces), `count` (a whole number, not negative: what was **observed**) and an optional `note`. There is **one handoff for each ordered pair** of steps; A to B and B to A are two pairs.

## The derived values (the only ones)

**Counts by status.** For each step the number of its work records whose status is each of the four words. A work record is **counted** when its status is one of the four words and its id is not the id of an earlier work record. A record that is not counted is still drawn (its text is on its card) and is listed under the picture.
**Work in progress.** For a step, the number of its counted records that are `in-progress` or `blocked` (work that was started and is not done; a blocked record is started and stuck, so it counts; `planned` and `done` do not). For the plan, the sum over the steps. *Worked number: a step with 1 in-progress, 2 blocked, 1 planned has a work in progress of 1 + 2 = 3.*
**Total.** For a step, the number of its counted records (planned + in-progress + blocked + done); for the plan the sum over the steps.
**Handoff counts.** For a step, **handed in**: the sum of the counts of the handoffs that go to it; **handed out**: the sum of the counts of the handoffs that start at it. The last row of the table gives, for both, the sum of the counts of every handoff drawn. Nothing compares the counts (it does not check that what goes out is what comes in) and nothing is derived from the dates or the quantities.
**The caption** reads `s steps, w work records, h handoffs` (`1 step`, `1 work record`, `1 handoff`): s the steps that are read, w the work records drawn as cards (counted or not), h the handoffs that are drawn.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-PRODUCTION-STEP` | error | a kind other than `step` on a container |
| `SBN-PRODUCTION-STEP` | warning | two steps with the same title ignoring capital letters (the second is left out) |
| `SBN-PRODUCTION-STEP` | draft warning, review error | a step with no title and no name (it is left out; in source an element's name is its id when no title is written, so this is reachable only for a model built another way) |
| `SBN-PRODUCTION-KIND` | error | an element inside a step with a kind that is not `work` or `constraint`; an element outside every step with a kind that is not `handoff` |
| `SBN-PRODUCTION-KIND` | draft warning, review error | an element with no kind |
| `SBN-PRODUCTION-CONSTRAINT` | error | a `type` that is not one of the four words |
| `SBN-PRODUCTION-CONSTRAINT` | draft warning, review error | a constraint with no type or no text |
| `SBN-PRODUCTION-WORK` | error | a `quantity` that is not a number that is not negative; a `status` that is not one of the four words; an `as_of` that is not a real date written `YYYY-MM-DD`; a second work record with the same id |
| `SBN-PRODUCTION-WORK` | draft warning, review error | a work record with no `id`, no item (title), no `quantity`, no `status` or no `as_of` |
| `SBN-PRODUCTION-HANDOFF` | error | a `from` or `to` that is not a step; the same step in both; a `count` that is not a whole number that is not negative; a second handoff for the same ordered pair (each such handoff is left out and written under the picture) |
| `SBN-PRODUCTION-HANDOFF` | draft warning, review error | a handoff with no `from`, no `to` or no `count` (it is left out) |
| `SBN-PRODUCTION-OUTSIDE` | error | a step inside a step; an object inside an object; a constraint or a work record outside every step; a handoff inside a step |
| `SBN-PRODUCTION-EMPTY` | warning | no step |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about how good, full, late or balanced a plan is, about the sizes of the counts or about capacity: a constraint is text and is not calculated with.

## Not in version 1

Scheduling or sequencing (the order of the steps is the order written and nothing computes one); optimisation of any kind; machine control or any connection to a machine; a calculation of capacity or of material against the constraints; due dates, lateness and forecasts; rework loops or returns as a concept (a handoff may go backward and is then drawn as such, nothing more); bills of material; several handoffs for one pair of steps; handoffs between a step and something that is not a step; a history of a work record (one record has one status and one date); units for quantities (write the unit in the item).
**Where this file is narrower than the scope text of wave 8:** the scope text says "a summary table of work records by status per step and a WIP total"; it does not say what work in progress is. Here it is `in-progress` plus `blocked`, the sum is written in the picture with its parts, and `planned` and `done` are never in it. The scope text says "handoff counts" and the catalogue says "observed handoffs": the count is a number the author observed and wrote; the table sums them per step (in and out) and says nothing more.

The picture and its arithmetic are in `standard/presentation/rendering-production-flow.md`.
