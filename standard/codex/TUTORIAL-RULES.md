# Tutorials (`doc.tutorial@1`)

Catalogue entry C123, "Tutorials" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contract is VW13, the one the entry lists. Use: "Tutorial steps examples and linked views". Included: "Tutorial content linking ordered learning steps, example states, diagrams and expected outcomes". Excluded: "An LMS, learner certification or automatically runnable untrusted examples".
`doc.tutorial@1` draws **one tutorial as a page of authored text**: a header, a caption, **step cards in the order of their order numbers** (each with an action, an optional example state, an optional diagram reference drawn as a chip and the outcome to expect), a table of the steps at a glance, a check of the order numbers and the lists of how the counts were computed and what is not counted. It is a **document structure**: it **runs nothing, grades nothing, tracks no progress and certifies no learner**, and **a diagram reference is only text: it is never opened, resolved or checked against another view**. The picture says so: `Examples are shown, never run`.

## The elements

| Item | Drawn as |
|---|---|
| The view | The header, the caption, the cards, the table, the order check, the computed line and anything not counted |
| `container` with `kind` `tutorial` | The **tutorial**: its title and an audience line (and an optional note) in the header. **One tutorial is drawn in a view** |
| `object` with `kind` `step`, written **inside the tutorial** | A **learning step**: one card, one row of the table at a glance |
| `note` | A note of the drawing. It stands to the right |

No role was added. A step is held by the tutorial the way every `container` holds what is written inside it (the first container that lists it holds it); **the steps are read in the order written** and drawn in the order of their order numbers. The tutorial has a title (the title of the tutorial as the author words it) and these optional parts on itself (`metadata.x_tutorial`):

| Part | Meaning |
|---|---|
| `kind` | `tutorial` (optional) |
| `audience` | the audience line: text (`People who have never used a board before`), drawn as `For: ...` |
| `note` | a note about the tutorial: text, drawn under the audience line as `Note: ...` |

A step has a title (a short heading) and these optional parts, all written on the step itself (`metadata.x_tutorial`):

| Part | Meaning |
|---|---|
| `kind` | `step` (optional inside the tutorial) |
| `order` | the number of the step: a **whole number from 1 to 999**, written as a number or as a text of digits with no sign and no leading zero (`3`, `"3"`) |
| `action` | what the learner does: text (drawn under `Do`) |
| `state` | the example state: text such as `After step 2 the board has three cards` (drawn under `Example state`). It is only text: **nothing is run** to produce or check it |
| `diagram` | a diagram reference: text on one line of **1 to 120 characters**, a view id or a file name (`board-three-cards`, `diagrams/board.sbnd`). Drawn as a chip under `Diagram`. **It is never opened, resolved or checked** |
| `outcome` | the expected outcome: text (drawn under `You should see`) |
| `note` | a note about the step: text (drawn under `Note`) |

**Every text has at most 600 characters.** There are no view options in version 1. **Names are matched ignoring capital letters and extra spaces.**

## What is derived

Only these. Nothing else is computed from what was written.

| Value | Rule |
|---|---|
| n, steps | the number of steps inside the tutorial whose kind is `step` or not written |
| d, with a diagram | the number of counted steps whose `diagram` is **read** (one line of 1 to 120 characters) |
| m, with no outcome | the number of counted steps with no `outcome` text |
| The cards' order | the steps with an order that is read, by order number (equal numbers in the order written), then the steps with no readable order, in the order written |
| The orders written | the order numbers that are read, sorted, each as many times as written |
| A repeat | a number written by two or more steps: `order 3 twice`, `order 3 3 times` |
| A gap | two consecutive **different** written numbers that differ by more than 1: `gap after 2` (once for each gap; a first number above 1 is **not** a gap) |

**The caption** reads `n steps, d with a diagram, m with no outcome` (`1 step`). **The order check** lists `Orders written: 1, 2, 3` (or `none`), each repeat, each gap, or `No order repeated, no gap` when there is none.

**Worked numbers** (case `tutorial-worked`). Five steps: 1 Open a blank board (diagram `board-empty`), 2 Add your first card, 3 Add two more cards (diagram `board-three-cards.sbnd`), 4 Move a card to Doing (diagram `board-in-progress`, **no outcome**), 5 Finish a card. n = **5**, d = **3**, m = **1**: `5 steps, 3 with a diagram, 1 with no outcome`; orders written `1, 2, 3, 4, 5`, no repeat and no gap.
Order check (case `tutorial-order-gap`): orders 1, 2, 5, 6, 9 give `gap after 2` and `gap after 6` (5 - 2 = 3 > 1 and 9 - 6 = 3 > 1; 6 - 5 = 1 is no gap). Repeats (case `tutorial-order-twice`): 1, 2, 2, 3 give `order 2 twice` and an error on each of the two steps.

## The lists

- **Steps at a glance**: one row for each counted step in the order of the cards: the badge (`?` when the order is missing or not read), the step title, the diagram (`none`, the reference, or `not read: ...`) and the outcome (`written` or `no outcome`).
- **Order check**, **How this was computed** (two fixed sentences: what is counted, and that examples are shown, never run, and that a diagram is only text) and **Not counted**: everything written that is not on a card: a step with another kind, a second tutorial, a step outside the tutorial or inside a tutorial that is not drawn, an object inside a step, each with everything the author wrote about it.
- **The picture draws every authored text**: each part of a step has a place on its card; a text with no other place is in the list of what is not counted.

## The diagnostics

Prefix `SBN-TUTORIAL-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges whether a tutorial is good, complete or teaches anything.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `SBN-TUTORIAL-KIND` | a tutorial with a kind other than `tutorial`; a step with a kind other than `step` (not counted) | | |
| `SBN-TUTORIAL-TUTORIAL` | | | a tutorial with no title; a tutorial with no audience line |
| `SBN-TUTORIAL-STEP` | | | a step with no title; a step with no action text |
| `SBN-TUTORIAL-ORDER` | an order that is not a whole number from 1 to 999; a number written by two or more steps (one error for each step with it) | a gap between two written numbers | a step with no order |
| `SBN-TUTORIAL-OUTCOME` | | | a step with no outcome text |
| `SBN-TUTORIAL-DIAGRAM` | a diagram reference longer than 120 characters or with a line break | | |
| `SBN-TUTORIAL-DUPLICATE` | | two steps with one title (both are drawn and counted) | |
| `SBN-TUTORIAL-LIMIT` | more than 40 steps; an audience, note, action, state or outcome text of more than 600 characters (drawn in full) | | |
| `SBN-TUTORIAL-OUTSIDE` | a step outside the tutorial; a tutorial inside a tutorial; a second tutorial in the view (not drawn); an object inside a step | | |
| `SBN-TUTORIAL-EMPTY` | | no tutorial at all; a tutorial with no step | |

There is **no diagnostic** about a diagram reference that names nothing (it is only text), the length or number of steps within the limits, the wording of an action or an outcome, or the example states.

## Interpretation (the catalogue says "tutorial content linking ordered learning steps, example states, diagrams and expected outcomes")

The scope text of wave 10 is a proposal; the narrower reading is chosen where it is open: one tutorial in a view, the order is a whole number from 1 to 999 and **is the only ordering** (the written order of the steps matters only for equal numbers and for steps with no readable number), a diagram is **a text chip** and not a link, and the limits (40 steps, 600 characters, 120 characters of a reference) are a bound of this version.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: an LMS; learner certification, grading, quizzes, scores or progress tracking; running, replaying or automatically running an example (untrusted or not); opening, resolving, embedding or checking a diagram reference, or a link between two views; branching or optional paths between steps; several tutorials in one view; prerequisites between tutorials; time estimates; translations of a tutorial; any judgement of how well a tutorial teaches.
