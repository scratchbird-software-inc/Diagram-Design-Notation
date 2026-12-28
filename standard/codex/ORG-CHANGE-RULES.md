# Organisation change analysis (`org.change@1`)

Catalogue entry C121, "Organisation change analysis" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **organisation-change scenarios, impacts, stakeholder concerns, interventions and outcome review**; excluded: **automatic change-management success or an enforced one-size methodology**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (EL14, EL17, EL23, EL24, EL26; RL44, RL47, RL50, RL55; VW05). No new relation role is added: the link between an intervention and a concern is the existing `assoc` connector with `kind addresses`. Where the wave 9 scope text goes beyond the catalogue wording, this file takes the narrower reading and says so below.
`org.change@1` draws **one change** (the title of the view), the **groups** it affects, the **impacts** on them, the **concerns** people raised, the **interventions** that are planned or done and which concerns each one addresses, and an **outcome review** with the numbers before and after. It records **what the author wrote** and counts it. It **decides no success, scores nothing, ranks nothing and prescribes no method**; it does not know what a number means.

## The elements

| Item | Drawn as |
|---|---|
| The title of the view | The **change**: the heading `Change: <title>` |
| `object` with `kind` `group` | An **affected group**: a row of the first table |
| `object` with `kind` `impact` | An **impact**: a line in the row of the group it names (`group`) |
| `object` with `kind` `concern` | A **stakeholder concern**: a row of the second table, with who raised it (`raised_by`) |
| `object` with `kind` `intervention` | An **intervention**: a row of the third table, with its owner, due text and a status chip |
| `assoc` connector with `kind` `addresses`, from an intervention to a concern | The **link**: the intervention is listed in the concern's row and counted in its own row |
| `object` with `kind` `outcome` | An **outcome**: a row of the fourth table with its measure, unit, before, after and the difference |
| `note` | A note of the drawing. It stands to the right |

Every element is an `object`; no role was added and nothing is nested (an element inside an element is an error). Items are drawn **in the order written**.

## Settings

The view has **no options of its own**. The change is the **title of the view**.
On every element (`metadata.x_orgchange`): `kind` (one of `group`, `impact`, `concern`, `intervention`, `outcome`) and an optional `note`. The **title** of the element is its text: the name of a group, the text of an impact, a concern, an intervention or an outcome.
On an impact: `group`, the title of a group (matched ignoring capital letters and extra spaces).
On a concern: `raised_by`, text (who raised it; any text).
On an intervention: `owner` (text), `due` (text **as written**: `2026-03-01`, `before the busy season`; it is not read as a date and nothing is compared with it) and `status`, one of the fixed words `planned`, `in-progress`, `done`, `dropped` (written in lower case).
On an outcome: `measure` (text: what is measured and how), `unit` (text), `before` and `after` (numbers: an optional minus sign, digits and an optional decimal part).
On an `addresses` link: `kind` (`addresses`, optional) and an optional `note`. The link goes **from the intervention to the concern**; there is **one link for each pair**.
A field that the kind does not use (for example `owner` on a concern) is a warning and is listed under the picture.

## The derived values (the only ones)

**Difference.** For an outcome whose `before` and `after` are both read: `after - before`, rounded to two decimals (a half rounded up) and written without trailing zeros, with a `+` when it is above zero. The unit is the one written for the outcome. It is a plain difference, **never a verdict**: an increase is not good or bad, and the colour does not change. *Worked number: before 71, after 78: +7. Before 6.5, after 5.25: -1.25. Before 92, after 92: 0.*
**Counts by status.** The number of interventions whose status is each of the four words, and their total. An intervention whose status is missing or is not one of the four words is drawn but not counted.
**Impacts per group, interventions per concern, concerns per intervention.** The number of impacts listed in the group's row; the number of interventions linked to the concern; the number of concerns the intervention is linked to. The first table ends with the total of the impacts drawn.
**Concerns with no intervention linked.** The concerns that no link ends at, stated as a fact: `Concerns with no linked intervention: 1 of 4 (Training time)`. A dropped intervention still counts as linked (the link was written); this file does not decide that a concern is "unaddressed" in any other sense, and the picture says it is a fact about what was written, not a verdict.
**The caption** reads `g groups, i impacts, c concerns, v interventions, o outcomes` (`1 group`, `1 impact`, ...): the elements that are drawn.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-ORGCHANGE-CHANGE` | draft warning, review error | the view has no title |
| `DDN-ORGCHANGE-KIND` | error | a kind that is not one of the five words |
| `DDN-ORGCHANGE-KIND` | draft warning, review error | an element with no kind (it is not drawn and is listed) |
| `DDN-ORGCHANGE-KIND` | warning | a field that the kind does not use (it is listed) |
| `DDN-ORGCHANGE-GROUP` | warning | two groups with the same title ignoring capital letters (the second is left out) |
| `DDN-ORGCHANGE-GROUP` | draft warning, review error | a group with no title (it is left out and listed) |
| `DDN-ORGCHANGE-IMPACT` | error | a `group` that is not the title of a group (the impact is left out and listed) |
| `DDN-ORGCHANGE-IMPACT` | draft warning, review error | an impact with no text or no `group` (left out and listed) |
| `DDN-ORGCHANGE-CONCERN` | draft warning, review error | a concern with no text (left out and listed) or no `raised_by` |
| `DDN-ORGCHANGE-INTERVENTION` | error | a `status` that is not one of the four words |
| `DDN-ORGCHANGE-INTERVENTION` | draft warning, review error | an intervention with no text (left out and listed), no `owner`, no `due` or no `status` |
| `DDN-ORGCHANGE-OUTCOME` | error | a `before` or an `after` that is not a number |
| `DDN-ORGCHANGE-OUTCOME` | draft warning, review error | an outcome with no title (left out and listed), no `measure`, no `unit`, no `before` or no `after` |
| `DDN-ORGCHANGE-LINK` | error | a link kind other than `addresses`; a link whose start is not an intervention or whose end is not a concern (including the wrong direction); a second link for the same pair (each such link is left out and listed) |
| `DDN-ORGCHANGE-OUTSIDE` | error | an element inside an element |
| `DDN-ORGCHANGE-EMPTY` | warning | nothing written: no group, impact, concern, intervention or outcome |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about how good, full, late or successful a change is, about the sizes of the numbers, or about a concern with no intervention: that is a fact printed in the picture, not a finding.

## Not in version 1

Any score of success, readiness, risk or sentiment; a methodology (steps, phases, a curve) of any kind; automatic suggestions of interventions; a link from an impact to a concern or an intervention; a link from an intervention to an outcome (the picture does not claim that an intervention caused an outcome); dates read as dates (a due is text); several units for one outcome; a target value, a threshold or a trend; weights; roll-up of outcomes; a history of statuses; a stakeholder map (a separate profile).
**Where this file is narrower than the scope text of wave 9:** the scope text lists the elements and says "a list of concerns with no intervention linked (stated as a fact, not a failure)": here it is one line under the counts that names them, and it counts a dropped intervention as linked. The scope text says "same unit, plain number, no verdict": here the unit is one text written for the outcome and it is not compared (no unit conversion). The scope text calls the intervention `due` "text": it is drawn as written and never parsed. The scope text does not say where the impacts stand: here each impact stands in the row of the group it names. A link from an intervention to an outcome is not part of the scope text and is not drawn.

The picture and its arithmetic are in `standard/presentation/rendering-org-change.md`.
