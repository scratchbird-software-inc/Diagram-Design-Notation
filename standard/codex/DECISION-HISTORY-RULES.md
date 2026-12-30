# Decision history (`decision.history@1`)

Catalogue entry C130, "Decision histories" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **decision histories connecting alternatives, rationale, evidence, changes, approvals and supersession**; excluded: **tamper-proof legal recordkeeping in a standalone mutable file**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (EL27, EL29, EL44, EL45; RL41, RL51, RL65, RL77; VW09, VW13). The existing neighbours stay as they are: `adr.log@1` is a log of architecture decisions as records, `decision.rules@1` is a decision table; this profile is the general history with alternatives, approvals and supersession.
`decision.history@1` draws **a history of decisions** in the order the author wrote them, each with its **status**, its **question**, its **alternatives** (the chosen one marked), its **rationale**, its **evidence**, the **changes made**, its **approvals**, and **supersession** arrows from a newer decision to the older one it replaces. It records **what the author wrote** and counts it. It **runs nothing, publishes nothing, signs nothing, grades nothing and certifies nothing**; it produces and checks **no signature, hash or timestamp**. The picture always says so in one fixed line: **A file you can edit is a record, not legal proof.**
A reference to anything else (a view id, a file name, a link) is authored text drawn as a chip: it is **never resolved, opened or run**.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the fixed note, the decisions, the supersession arrows, the table of the decisions, the status counts, how the numbers were computed, the checks, the notes and anything not drawn |
| `container` with `kind` `decision` | A **decision**: a card with a number (D1, D2, ...), a status stamp, its date, its question and what it holds. Decisions stand **one under the other in the order written** |
| `object` with `kind` `alternative`, written **inside a decision** | An **alternative**: a row with its title and its reason; the one with `chosen yes` carries the word `chosen` |
| `object` with `kind` `approval`, written inside a decision | An **approval**: a row of the small table of approvals (the title is the approver, then the role and the date) |
| `object` with `kind` `evidence`, written inside a decision | An **evidence chip**: its title, drawn as text in a rounded chip |
| `object` with `kind` `change`, written inside a decision | A **change made**: a numbered line, in the order written |
| `assoc` from decision A to decision B | A **supersession**: A supersedes B (A is newer). An arrow in a gutter at the right of the cards, with its head on B |
| `note` | A note of the drawing. It stands to the right |

**Where this file is narrower than the scope text of wave 10** (the scope text says "proposal" in places): decisions are **containers** and what a decision holds are **objects written inside it** (as steps and work records are in `production.flow@1`), not objects that point at each other; evidence and changes are objects with a title because a metadata list would carry no kind or note; the **date** is **text, drawn as written, never parsed, compared or ordered** (so no clock, timestamp or order of dates is ever checked, which is what the catalogue excludes), and the decisions are drawn **in the order written**, which the author chooses; an `approval` is a name, a role and a date written as text, **not a signature**; a `chosen` mark is a fixed word on the alternative, **not a vote or a verdict**.

## Settings

The view has **no options of its own**: the order of the decisions is the order written, and everything else is on the elements.
On a decision (`metadata.x_decision`): `kind` (`decision`, optional), `date` (text), `status` (one of the fixed words `proposed`, `accepted`, `rejected`, `superseded`, written in lower case), `question` (text: what was decided), `rationale` (text, optional: why), `note` (text, listed in the Notes).
On an alternative: `kind` (`alternative`), the **title** (the option), `reason` (text), `chosen` (the word `yes` or `no`; `yes` on **at most one** alternative of a decision), an optional `note`.
On an approval: `kind` (`approval`), the **title** (the name of the approver), `role` (text), `date` (text), an optional `note`.
On an evidence chip and on a change: `kind` (`evidence` or `change`), the **title** (the text) and an optional `note`.
On a supersession (`metadata.x_decision`): `kind` (`supersedes`, optional) and an optional `note`. A supersession goes **from the newer decision to the older**. There is **one supersession for each ordered pair** of decisions.
**Limits** (what is over a limit is not drawn and is listed under the picture): 20 decisions; in one decision 6 alternatives, 6 approvals, 8 evidence chips and 8 changes; 24 supersessions. Nothing written is lost at a limit: a listed element carries its other written values (reason, chosen, role, date, note) and a listed decision carries its date, status, question, rationale and note and one line for each element it holds.

## The derived values (the only ones)

**Counts.** d, a, p, s: the number of decisions, alternatives, approvals and supersessions that are drawn. For each decision its number of alternatives, approvals, evidence chips and changes, its chosen alternative (or `none`), the decisions it supersedes (`Supersedes`) and the decisions that supersede it (`Superseded by`). The last row of the table gives the sums of the four counts. *Worked number: three decisions with 2, 2 and 2 alternatives and 1, 2 and 0 approvals have 6 alternatives and 3 approvals.*
**Status counts.** The number of drawn decisions with each status word; a decision whose status is missing or not one of the four words is not counted and is listed under the picture.
**The plain checks**, written in the picture in exactly these words after the decision (`D2 Use a database: ...`):

| Words | Is written when |
|---|---|
| `no choice` | the status is `accepted` and no alternative has `chosen yes` |
| `no approval` | the status is `accepted` and the decision holds no approval |
| `no successor` | the status is `superseded` and no other decision supersedes it |
| `status words disagree (accepted, but superseded by D3)` | the status is `accepted` and another decision supersedes it (an **error**) |
| `Supersession cycle: D1, D2, D3` | decisions supersede each other, directly or through others (an **error**; one line for all the decisions in cycles) |

**The caption** reads `d decisions, a alternatives, p approvals, s supersessions` (`1 decision`, `1 alternative`, `1 approval`, `1 supersession`).
**How this was computed** is a fixed line under the table: the caption and the table count what is written and drawn, the status counts use the status words that are read, and the checks use only the structure. Nothing is compared with a date, a clock, a signature or another file.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-DECISION-DECISION` | error | a kind other than `decision` on a container; a `status` that is not one of the four words |
| `DDN-DECISION-DECISION` | warning | two decisions with the same title ignoring capital letters (both are drawn) |
| `DDN-DECISION-DECISION` | draft warning, review error | a decision with no title, no `date`, no `status` or no `question` |
| `DDN-DECISION-KIND` | error | an element inside a decision with a kind that is not `alternative`, `approval`, `evidence` or `change` (it is not read and is listed) |
| `DDN-DECISION-KIND` | draft warning, review error | an element inside a decision with no kind |
| `DDN-DECISION-ALTERNATIVE` | error | a `chosen` that is not `yes` or `no`; more than one alternative with `chosen yes` in one decision |
| `DDN-DECISION-ALTERNATIVE` | draft warning, review error | an alternative with no text (title) or no `reason` |
| `DDN-DECISION-APPROVAL` | draft warning, review error | an approval with no name (title), no `role` or no `date` |
| `DDN-DECISION-TEXT` | draft warning, review error | an evidence chip or a change with no text (it is not drawn and is listed) |
| `DDN-DECISION-SUPERSEDES` | error | a link kind other than `supersedes`; a link that does not join two decisions; a decision that supersedes itself; a second supersession for the same ordered pair; a supersession cycle (each such link other than a cycle is left out and listed; a cycle is drawn) |
| `DDN-DECISION-STATUS` | error | an `accepted` decision that another decision supersedes: the status words disagree |
| `DDN-DECISION-GAP` | warning | `no choice`, `no approval`, `no successor` |
| `DDN-DECISION-OUTSIDE` | error | a decision inside a decision; an object inside an object; an element written outside every decision |
| `DDN-DECISION-LIMIT` | error | more than the limits above (the rest is listed) |
| `DDN-DECISION-EMPTY` | warning | no decision |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** The three plain checks `no choice`, `no approval` and `no successor` are **warnings in both**: they say something about the structure of a history, not that a value is missing. There is no diagnostic about how good, wise, recent, late or well-evidenced a decision is, and none about the dates.

## Not in version 1

Signatures, hashes, timestamps or any proof that a record was not changed (the catalogue excludes tamper-proof legal recordkeeping in a standalone mutable file); opening, looking up or resolving a reference (an evidence chip is only text); parsing, comparing or ordering dates (the order of the decisions is the order written); several approvals counted as a quorum, a vote or a threshold; a different meaning for a decision that several decisions supersede (each supersession is drawn, nothing more); partial supersession of a decision; a history of one decision's status (one decision has one status and one date); attachments or files; links to other diagrams as anything but text; a verdict on whether a decision was right.

The picture and its arithmetic are in `standard/presentation/rendering-decision-history.md`.
