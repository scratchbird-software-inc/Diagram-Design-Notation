# Capability development plan (`capability.plan@1`)

Catalogue entry C120, "Capability development planning" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **capability descriptions, current and target assessments, evidence and development actions**; excluded: **automatic employee scoring, competency certification or a universal skills taxonomy**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids. No relation role is added: evidence and actions are elements held by their capability, so that each can carry its own words and be written in the same compact form as everything else. Where the wave 9 scope text goes beyond the catalogue wording or does not say, this file takes the narrower reading and says so below.
`capability.plan@1` draws **a set of capabilities** on **a scale of levels that the author names**, the **current level** and the **target** of each, **evidence** and **development actions**. It records **what the author wrote** and counts it. Every level, target and gap is **the author's assessment** and the picture says so in a sentence. It scores no person, ranks no capability, certifies nothing and has **no built-in capability name and no default scale**.

## The elements

| Item | Drawn as |
|---|---|
| The view option `levels` | The scale: the cells of the strip in every panel, from the lowest level to the highest |
| `container` (with `kind` `capability`, optional) | A **capability**: a panel with its title, its description, the strip, the line about the levels, its evidence and its actions. Capabilities stand **one under the other in the order written** |
| `object` with `kind` `evidence`, written **inside a capability** | A piece of **evidence**: a card in the left column with its text (the title) and its source |
| `object` with `kind` `action`, written **inside a capability** | A **development action**: a card in the right column with its text (the title), owner, due and status, coloured by status and with the status also written as text |
| `note` | A note of the drawing. It stands to the right |

No role was added. Evidence and actions are held by their capability the way every `container` holds what is written inside it. A capability inside a capability, an object inside an object, and any object outside every capability are errors.

## Settings

On the view: `levels` (text, **required to draw the scale**): the names of the levels from the lowest to the highest, separated by `;` (`Basic; Working; Strong; Expert`). **2 to 9** names, none empty, none twice ignoring capital letters and extra spaces. **There is no default scale**: the author names every level.
On a capability (`metadata.x_capability`): `kind` (`capability`, optional), `current` and `target` (names of the scale, matched ignoring capital letters and extra spaces) and `note` (the **description**, drawn in the panel).
On evidence: `kind` (`evidence`), the **title** (the text), `source` (text) and an optional `note`.
On an action: `kind` (`action`), the **title** (the text), `owner` (text), `due` (**text, drawn as written**), `status` (one of the fixed words `planned`, `in-progress`, `done`, `dropped`, in lower case) and an optional `note`.

## The derived values (the only ones)

**The gap.** For a capability: the position of its target in the scale minus the position of its current level (positions counted from 1). *Worked number: on `Basic; Working; Strong; Expert`, from Working (position 2) to Expert (position 4) the gap is 4 - 2 = 2; from Strong (3) to Working (2) it is -1; from Working to Working it is 0.* The gap may be zero or negative. It is drawn as a plain number in one colour; **it is never coloured or worded as good or bad**, a negative gap is not a warning, and the line says how it was made (`Gap: 2 levels (position 4 minus position 2)`). It is **not computed** when the scale is not read or when either level is missing or is not a name of the scale.
**Counts of actions by status.** For each capability, the number of its actions with each of the four status words, and their sum. An action whose status is missing or is not one of the four words is **drawn but not counted** and is listed under the picture. For the plan the sums over the capabilities, and the evidence count.
**The caption** reads `c capabilities, e evidence items, a actions` (`1 capability`, `1 evidence item`, `1 action`).
There is **no total of the gaps, no average, no ranking, no ordering of the capabilities by gap and no "readiness"**: capabilities stay in the order written.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-CAPABILITY-LEVELS` | draft warning, review error | no `levels` option |
| `SBN-CAPABILITY-LEVELS` | error | an empty name; fewer than 2 or more than 9 names; a name written twice. The scale is then **not read** (it is written under the picture; no strip, no gap) and **no further error is raised for each level** |
| `SBN-CAPABILITY-CAPABILITY` | error | a `kind` other than `capability`; a `current` or `target` that is not a name of the scale (only when the scale is read) |
| `SBN-CAPABILITY-CAPABILITY` | draft warning, review error | a capability with no title, no `current` or no `target` |
| `SBN-CAPABILITY-CAPABILITY` | warning | two capabilities with the same title ignoring capital letters (both are drawn) |
| `SBN-CAPABILITY-KIND` | error | an element inside a capability with a kind that is not `evidence` or `action` |
| `SBN-CAPABILITY-KIND` | draft warning, review error | an element inside a capability with no kind |
| `SBN-CAPABILITY-EVIDENCE` | draft warning, review error | evidence with no text (title) or no `source` |
| `SBN-CAPABILITY-ACTION` | error | a `status` that is not one of the four words |
| `SBN-CAPABILITY-ACTION` | draft warning, review error | an action with no text (title), `owner`, `due` or `status` |
| `SBN-CAPABILITY-OUTSIDE` | error | a capability inside a capability; an object inside an object; evidence, an action or any object outside every capability |
| `SBN-CAPABILITY-EMPTY` | warning | no capability; a capability with no evidence and no action |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about how large, small, far or late a gap, a plan or a person is, and none about a negative gap. The `due` is not checked: it is text.

## Not in version 1

Any scoring, rating or ranking of employees or of capabilities, and any total or average of gaps; certification or accreditation; a built-in or universal list of skills or capability names (there is none, and none is suggested); a default scale or levels with defined meanings (a level is a name; what it means is the author's); comparison with a standard or a job profile; dates read from `due` (so no lateness, no ordering by date and no calendar); several people in one plan or links between capabilities; a history of assessments (one capability has one current level and one target); weights, percentages or progress bars.
**Where this file is narrower than the wave 9 scope text:** the scope text says the gap is "the position of target minus current, never negative-coloured as bad" and that `due` is "as text"; here the gap is exactly that number, a negative one is drawn like any other, and `due` is never read. The scope text gives the scale as a view option of 2 to 9 names separated by `;`; here a scale that cannot be read is not used at all (instead of reading part of it) and is written under the picture. The scope text says the picture says "author's assessment"; here a fixed sentence under the caption says so.

The picture and its arithmetic are in `standard/presentation/rendering-capability-plan.md`.
