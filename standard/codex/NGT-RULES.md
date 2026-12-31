# Nominal group technique record (`ngt.record@1`)

Catalogue entry C032, "Nominal group technique". `ngt.record@1` draws **one nominal group technique record**: the **question** that was asked and the **four phases** of the session in
order: (1) **private idea capture**, the ideas each participant wrote alone; (2) **round-robin recording**, the single combined list in the order the ideas were called out; (3)
**clarification**, a note for each idea that was clarified (not debated); (4) **individual ranking**, each participant's own ranking of the ideas, with the **total** of each idea as the
**plain sum** of the numbers the participants wrote. It records **what the author wrote**. It never declares a winner and never claims consensus.

## What this version covers, and what it does not

The catalogue entry describes a live nominal group session ("Nominal-group session phases: private idea capture, round-robin recording, clarification and explicitly configured individual
ranking"). SBN is a notation, so **this profile records the result of one session as a static diagram**. It does not run a session. The catalogue entry excludes "calling an
unrestricted sticky-note discussion nominal-group technique", and so does this profile: **a drawing is a nominal group technique record only when it has the phases below**. A board of
sticky notes with no private lists, no round-robin order and no individual numbers is not one, and the profile does not call it one. *Interpretation note for the owner to confirm:* the
live parts of the entry (a facilitated session, timers, collecting the ranks) are read as outside a notation; the record keeps the question, the lists, the clarifications and the
numbers, not the session. (The brainstorm record, `brain.record@1`, and the affinity grouping record, `affinity.record@1`, are read in the same way.)

The entry says the ranking is **explicitly configured**. Here that means the author writes the **ranking scale** as text, exactly as it was given, for example `5 points, 5 is best` or
`rank 1 is best`. The profile **draws it as written and does not interpret it**: it does not know whether a high number or a low number is better, so it never orders, ranks or marks
ideas by total, and never names a winner.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: the header band, the four phases left to right, the caption below |
| `container` element (optionally `x_ngt.kind private`) | A **private list**: a small column with the container's title (the participant's name) as its heading. The ideas written inside it are what that participant wrote alone (phase 1) |
| `object` element outside every container (optionally `x_ngt.kind idea`) | A **combined idea**: a card in the round-robin list (phase 2), with its clarification (phase 3) and its ranks (phase 4) |
| `object` element inside a container | A **private idea**: a card in its participant's column |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not an idea |

No role was added: `container` already means "a group that holds things" and `object` "a plain box". There are no relations.

## Settings

The view options (all text, all optional in the file; a missing question and a missing scale are checked, see below). They are written under `projection.options` of the view.

| Option | Type | Meaning |
|---|---|---|
| `question` | text | The question the group was asked, drawn as written in the header band, wrapped |
| `ranking_scale` | text | The ranking convention exactly as written, for example `5 points, 5 is best`. Drawn in the header band as `Scale: ...`. **Never interpreted** |
| `participants` | text | The participants as one text, exactly as written, drawn in the header band as `Participants: ...`. **Never parsed or counted** |

The option is called `ranking_scale` and not `scale` because `scale` is already the registered option of the gantt chart (the choices `auto` and `week`), and one name cannot carry two
meanings in the registry. The diagnostic keeps the word *scale* (`SBN-NGT-SCALE`).

On a private list (`metadata.x_ngt`), optional: `kind` (`private`; a missing kind is accepted, any other word is an error and the element is still drawn as a private list).

On an idea (`metadata.x_ngt`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `idea` | What the element is. A missing kind is accepted. Any other word is an error and the element is still drawn |
| `by` | text | Who wrote the idea, as written. Drawn small as `By: ...` |
| `clarification` | text | What was made clearer about the idea, as written. Drawn as a note beside the idea (phase 3) |
| `ranks` | text | The numbers the participants gave, `Name:number, Name:number`. Each part is split at the commas; the **name** is what stands before the **last colon** of the part and the **number** what stands after it (spaces at the ends are dropped). The number must be a finite number |

The idea itself is the title of the element; the participant's name is the title of the container.

## Phases: one mechanism

**Private lists are containers.** An idea written inside a `container` is in that participant's private list and is drawn in its column, in the order written. The same idea text may stand
in several participants' lists, and also (once) in the combined list.

**The combined list is the ideas outside every container, in the order written.** That order is the **round-robin order**: the first idea written is the first one called out. Each idea
shows its **round-robin number** `#n`, counting from 1 among the combined ideas only. The combined ideas carry the `clarification` and the `ranks`; on a private idea these fields, and `by`,
are drawn as written in small type (so that no authored text is lost) but take no part in any table or sum.

**The ranking** is a table to the right. Rows are the combined ideas, in the same order, and each row is as tall as the idea's card, so one idea reads straight across. Columns are the
participants in the **order of first appearance in the ranks** (comparing names ignoring capitals and the spaces at the ends; the first spelling is drawn), and the last column is **Total**:
the **plain sum** of the numbers written for that idea. A rank that was not written is `-` in its cell, and an idea with no number at all has `-` as its total. A number is drawn rounded to
**four decimals with the trailing zeros trimmed** (`2.50` is `2.5`, `3.14159` is `3.1416`, `100.0` is `100`). If the same participant is named twice in one idea, both numbers are drawn in
the cell joined with ` + ` and both are added (the profile never picks one). A ranks part that does not read, or whose number is not finite, is an error and is left out of the table and the
sum.

A private list inside a private list, a private list inside an idea and an idea inside an idea are errors (`SBN-NGT-NEST`); the inner element is still drawn, as if it stood beside the
outer one (an inner list as a list of its own after the others; an inner idea right after its holder in the same list). The compact source form cannot write an element inside an object,
so an idea inside an idea can only come from the long form (a `members` list on an object) or from an editor.

## What is drawn

- The **header band**: `Question` and the question, `Scale: ...` and `Participants: ...` when written.
- The **phase headings**: `1. Private idea capture`, `2. Round-robin recording`, `3. Clarification`, `4. Individual ranking`. A phase that has nothing to show is left out (no private list, no
  clarification, no ranks) and the others keep their numbers.
- **Phase 1**: one column for each private list: the participant's name, `n ideas`, and the idea cards in the order written.
- **Phase 2**: the combined cards: `#n`, the idea and `By: ...`.
- **Phase 3**: a note beside each idea that has a clarification.
- **Phase 4**: a header row with the participant names and `Total`, then a row for each combined idea.
- A **caption**: `p participants, i ideas, r ranked`. `p` counts the distinct names (ignoring capitals) of the private lists and of the ranks, `i` the combined ideas and `r` the combined ideas
  that have at least one number.

There is **no winner mark, no ordering or ranking by total, no average, no ranking position and no consensus wording**. The only derived values are the totals and the caption. The drawing
arithmetic is in `standard/presentation/rendering-nominal-group.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-NGT-QUESTION` | warning while drafting, error in a review | the view has no `question` |
| `SBN-NGT-SCALE` | warning while drafting, error in a review | some idea has `ranks` but the view has no `ranking_scale` |
| `SBN-NGT-KIND` | error | a container `kind` other than `private`, or an object `kind` other than `idea` |
| `SBN-NGT-RANKS` | error, or warning | a `ranks` part that does not read as a name, a colon and a number, or whose number is not finite (error); the same participant named twice in one idea (warning) |
| `SBN-NGT-PARTICIPANT` | warning | a participant who ranks some combined ideas but not all: `Name ranked only k of n ideas` |
| `SBN-NGT-PRIVATE` | warning | private lists exist and a combined idea's text (ignoring capitals and the spaces at the ends) is in no private list |
| `SBN-NGT-NEST` | error | a private list inside a private list or inside an idea; an idea inside an idea |
| `SBN-NGT-EMPTY` | warning | the view has no combined idea |

There is **deliberately no check on the number of ideas or participants** and none that looks at the values of the scale.

**Drafts.** A missing question, and ranks with no scale, are an **error when the file is checked as finished** (review level) and a **warning while it is a draft** (the convention of the other
process types). The picture is the same either way.

## Not included in this version

- **Running a session**, and **timers**.
- **Anonymity guarantees**: a name or the word `anonymous` is drawn as written and promises nothing.
- **Interpreting the scale**: it is text.
- **Ordering or ranking ideas by total**, **declaring a winner**, **ties**, **weights**, averages and positions.
- **Several questions on one page**: one record, one question.

Gallery example: `website/examples/basics/179-ngt-record.sbnd`.
