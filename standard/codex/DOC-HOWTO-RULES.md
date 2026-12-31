# How-to guidance (`doc.howto@1`)

Catalogue entry C124, "How-to guidance" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **how-to documents with goal, prerequisites, ordered procedure, alternatives and linked design or runbook content**; excluded: **executing procedures just by rendering them**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (EL02, EL17, EL30, EL31; RL16, RL71; VW13). No relation role is added: a prerequisite, a step and an alternative are elements, written in the same compact form as everything else, and the link between an alternative and its step is a number the author writes, not a relation. Where the wave 10 scope text goes beyond the catalogue wording, this file takes the narrower reading and says so below.
`doc.howto@1` draws **a how-to document as a page layout**: a goal, a checklist of prerequisites, ordered steps and the alternatives of a step. It is a **document structure**. It records **what the author wrote** and counts it. It **runs nothing, ticks nothing, grades nothing, publishes nothing and certifies nothing**; it does not know whether a procedure works or whether a step is clear. A reference to another diagram or to a runbook is **authored text** drawn as a chip: it is not resolved, opened or run.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the goal, the prerequisites, the procedure, the counts, the notes and anything not drawn |
| `object` with `kind` `goal`, written **outside every container** | The **goal**: a banner at the top; its title is the goal text. Exactly one is read |
| `object` with `kind` `prerequisite`, written **outside every container** | A **prerequisite**: a row of the checklist, an **empty box** and the text (the title). The box is only a drawing; nothing can be ticked and nothing records a tick |
| `object` with `kind` `step`, written **outside every container** | A **step of the procedure**: a numbered card (the `order` is the number drawn) with the action (the title), an optional check line and an optional runbook chip. Steps stand one under the other in ascending order and an arrow joins each to the next |
| `container` with `kind` `alternative` | An **alternative**: a card to the right of the step it is used instead of, with its name (the title), the line `Use instead when:` and its own short steps. It is joined to its step by a dashed arrow |
| `object` with `kind` `step`, written **inside an alternative** | A **step of that alternative**: a numbered line (`1. action`) with an optional check line and an optional runbook chip, inside the alternative's card |
| `note` | A note of the drawing. It stands to the right |

No role was added. An alternative holds its steps the way every `container` holds what is written inside it. An alternative inside an alternative, an object inside an object, and a goal or a prerequisite inside an alternative are errors.

## Settings

The view has **no options of its own**: the order of the steps is their `order`, and everything else is on the elements.
On the goal: `kind` (`goal`) and the **title** (the text). An optional `note`.
On a prerequisite: `kind` (`prerequisite`) and the **title**. An optional `note`.
On a step (outside or inside an alternative): `kind` (`step`), `order` (a whole number from 1 to 99 written in digits, no leading zero; the number that is drawn; **no order is used twice in one list**: the procedure is one list, and each alternative is another, so an alternative may use 1 and 2 as the procedure does), the **title** (the action), an optional `check` (text: what to look at to know the step worked), an optional `runbook` (text: a reference, such as a file name or a view id, drawn as a chip and **never resolved**) and an optional `note`.
On an alternative: `kind` (`alternative`), the **title** (its name), `step` (the `order` of the step of the procedure it is used instead of: a whole number from 1 to 99), `use_when` (text: the "use instead when" line) and an optional `note`. There may be **several alternatives for one step**; they are drawn one under the other in the order written. **An alternative has at most 5 steps** (the way to say "short").

## The derived values (the only ones)

All are counts of what was written; the picture says how they were counted.

**The caption** reads `p prerequisites, s steps, a alternatives` (`1 prerequisite`, `1 step`, `1 alternative`): p the prerequisites drawn, s the steps of the procedure drawn, a the alternatives drawn (those attached to a step of the procedure).
**Steps with a check.** The number of steps of the procedure that have a non-empty `check`, of the s steps. *Worked number: in `howto-worked` the steps are 1, 2 (with a check) and 3, so 1 of 3.*
**Steps with a runbook reference.** The number of steps of the procedure that have a non-empty `runbook`, of s. *Worked number: step 3 has one: 1 of 3.*
**Steps with an alternative.** The number of steps of the procedure that at least one alternative is attached to (an alternative's `step` is the step's `order`), of s. Two alternatives on one step count that step once. *Worked number: one alternative on step 2: 1 of 3.*
**Alternative steps.** The sum, over the alternatives drawn, of their steps drawn. *Worked number: two steps in the one alternative: 2.*
The counts are written under the procedure with the line `How this was counted: each number counts what is written here; a step has an alternative when an alternative names its number. Nothing is run, ticked or graded.` Nothing is derived from the texts, the runbook references or the order of the steps, and nothing is said about whether the counts are good.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-HOWTO-KIND` | error | a container kind other than `alternative` (the container is not read; it and what it holds are listed); an object kind other than `goal`, `prerequisite` or `step` outside every container; an object kind other than `step` inside an alternative |
| `SBN-HOWTO-KIND` | draft warning, review error | an element with no kind (it is not read and is listed) |
| `SBN-HOWTO-GOAL` | error | a second goal (the first with a text is the goal; the later one is left out and listed) |
| `SBN-HOWTO-GOAL` | draft warning, review error | a goal with no text (it is left out and listed); no goal at all when anything else is written (the banner is drawn dashed with the words `no goal written`) |
| `SBN-HOWTO-PREREQ` | draft warning, review error | a prerequisite with no text (it is left out and listed) |
| `SBN-HOWTO-STEP` | error | an `order` that is not a whole number from 1 to 99 written in digits without a leading zero; an `order` already used in the same list (the step is left out and listed) |
| `SBN-HOWTO-STEP` | draft warning, review error | a step with no `order` (it cannot be numbered: it is left out and listed); a step with no action (it is drawn with the words `no action written`) |
| `SBN-HOWTO-ALT` | error | a `step` that is not a whole number from 1 to 99; a `step` that is **no step of the procedure** (the alternative points at no step); more than 5 steps in one alternative. The alternative is left out and listed with its `use_when` and its steps; for more than 5 steps, the first 5 in ascending order are read and the others are listed |
| `SBN-HOWTO-ALT` | draft warning, review error | an alternative with no `step` (it is left out and listed); with no name or no `use_when` (it is drawn with the words `no name written` or `Use instead when: not written`) |
| `SBN-HOWTO-ALT` | warning | an alternative with no steps (it is drawn with the words `no steps written`) |
| `SBN-HOWTO-OUTSIDE` | error | an alternative inside an alternative; an object inside an object; a goal or a prerequisite inside an alternative |
| `SBN-HOWTO-EMPTY` | warning | no step of the procedure is read |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** An alternative that points at no step is a wrong value, so it is an error even in a draft. There is no diagnostic about how good, full or clear a how-to is, about the length of a text or about the number of steps of the procedure. "Over a limit" means only the two limits written here: 99 for a number and 5 steps in an alternative.

## Not in version 1

Running, ticking or recording a procedure (no state of a step, no `done`, no checked box that is kept, no history); resolving, opening or running a runbook reference or a view id (it is drawn as text in a chip); conditions that are evaluated (the `use_when` text is only read by a person); alternatives of alternatives; several goals; links between steps other than the numbering and the alternatives; a step that belongs to two alternatives; a limit on the number of steps of the procedure or on the length of a text; a list of prerequisites inside a step; time estimates; roles or owners of a step; images.
**Where this file is narrower than the scope text of wave 10:** the scope text says "alternatives: an alternative is attached to one step with a 'use instead when' text and its own short steps" and "proposal"; here "short" is at most 5 steps, "attached" is the alternative's `step` number, and the alternative's steps are objects inside it, with their own `order`. The scope text says "numbered steps"; here the number drawn is the `order` written, in ascending order, and a step with no readable order is left out because it cannot be placed. The scope text says "prerequisite checklist (boxes are drawn empty and are not interactive)"; here a prerequisite is one text and one empty box, and nothing about the box is stored. "A step with an alternative" and "an alternative that points at no step" are the two derived facts the scope text names; the other counts (checks, runbook references, alternative steps) are plain counts of what is written.

The picture and its arithmetic are in `standard/presentation/rendering-doc-howto.md`.
