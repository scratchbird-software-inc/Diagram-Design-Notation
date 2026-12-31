# Role and responsibility design (`role.resp@1`)

Catalogue entry C119, "Role and responsibility design" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contract is VW06, the one the entry lists. Use: "Roles responsibility and scope". Included: "Role responsibilities, decision rights and links to processes, assets and RACI assignments". Excluded: "Automatically judging staff competence or equating all responsibility relations".
`role.resp@1` draws **roles as columns of cards**, **a table of the responsibilities by role** with the RACI letters, and **the counts of the letters each role holds**. It records **what the author wrote**: it is **not an organisation designer**. It judges no person, scores no role and equates no two relations: **each assignment keeps its own letter and its own note**. The few derived values are counts and three plain checks that are written as words, never as a verdict.
Neighbours that already exist and are not changed: `matrix.raci@1` (a plain RACI matrix) and `org.tree@1` (an organisation chart). This profile differs in being made of **roles, responsibilities and assignments** that carry decision words and texts, with the checks and counts drawn from them.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the role columns, the two tables, the lists and anything not drawn |
| `container` with `kind` `role` | A **role**: a column (a header with the title and the purpose, and a card for each responsibility the role holds), a column of the table of responsibilities by role and a row of the table of counts |
| `object` with `kind` `responsibility` | A **responsibility**: a row of the table and a card in the column of each role that holds it |
| connector `assoc` with `kind` `assign`, **from a role to a responsibility** | An **assignment**: one letter held by that role on that responsibility |
| `note` | A note of the drawing. It stands to the right |

**Nothing is written inside a role or a responsibility** (the profile has no nested elements; a list of members is an error, below). A role has one title (the role as the author words it, for example "Shop lead") and these optional parts, all written on the role itself (`metadata.x_role`):

| Part (role) | Meaning |
|---|---|
| `kind` | `role` (optional) |
| `purpose` | what the role is for: text, drawn under the title |
| `note` | a note about the role: text, listed in the notes |

A responsibility has a title (the responsibility as the author words it) and these optional parts:

| Part (responsibility) | Meaning |
|---|---|
| `kind` | `responsibility` (optional) |
| `decision` | the decision right: one of the four fixed words `decides`, `approves`, `recommends`, `informed` |
| `process` | a text that links the responsibility to a process (drawn as written, never looked up) |
| `asset` | a text that links the responsibility to an asset (drawn as written, never looked up) |
| `note` | a note about the responsibility: text |

An assignment is a connector with the relation role `assoc`, **from the role to the responsibility**, with these optional parts:

| Part (assignment) | Meaning |
|---|---|
| `kind` | `assign` (optional) |
| `raci` | the letter: one of `R`, `A`, `C`, `I` (the meaning of the letters is the reader's; the profile only uses them as written: R responsible, A accountable, C consulted, I informed). Written in either case |
| `note` | a note about this one assignment: text |

**There are no view options in version 1.** The four letters and the four decision words are fixed.
**Titles, decision words and letters are matched ignoring capital letters and extra spaces** (`Approves` is read as `approves`, `c` as `C`); kinds are compared as written, in lower case. **A role may hold more than one letter on one responsibility by more than one assignment** (R and A is two assignments, often written as one person doing both); the letters of one cell are always drawn in the order **R A C I**. The same letter twice from one role to one responsibility counts once (a warning).

## What is derived

Only these. Nothing else is computed from what was written.

| Value | Rule |
|---|---|
| r, roles | the number of roles drawn: the roles written, at most 12 (the first 12 in the order written) |
| p, responsibilities | the number of responsibilities drawn: those whose kind is `responsibility` or not written, at most 40 (the first 40) |
| n, assignments | the number of different (role, responsibility, letter) triples that count: an assignment counts when it goes from a drawn role to a drawn responsibility and has a letter R, A, C or I |
| Letters of a cell | the set of letters the role holds on the responsibility, drawn in the order R A C I, separated by one space (`R A`) |
| Count of a letter for a role | the number of drawn responsibilities on which the role holds that letter (so a role with R and A on one responsibility counts once for R and once for A) |
| Responsibilities of a role | the number of drawn responsibilities on which the role holds any letter |
| The checks of a responsibility | **no A**: no role holds A. **n A**: n roles, n above 1, hold A (`2 A`, `3 A`). **no R**: no role holds R. They are written in the Checks column, in this order, joined by a comma and a space, and each is also a warning with the exact words |

**The caption** reads `r roles, p responsibilities, n assignments` (`1 role`, `1 responsibility`, `1 assignment`).
There is **no score, no ranking, no total across letters, no ratio and no judgement of a role or a person**: the three checks say only what the author's own assignments show, and the author may well mean it (a responsibility held by two accountable roles, a responsibility that is only reviewed).

**Worked numbers** (case `role-worked`). Three roles, Baker, Shop lead and Driver; four responsibilities. Ten assignments (written in this order): Bake the morning batch (decides): Baker R, Shop lead A. Order flour: Shop lead R, Shop lead A, Baker C. Deliver orders (informed): Driver R, Shop lead A, Baker I. Sign off new recipes: Baker A, Shop lead A.
The caption is `3 roles, 4 responsibilities, 10 assignments`. The cells are, in the roles' order: Bake `R`, `A`, blank; Order `C`, `R A`, blank; Deliver `I`, `A`, `R`; Sign off `A`, `A`, blank. The checks: Bake, Order and Deliver have one A and an R and no check; **Sign off new recipes has two A and no R: `2 A, no R`** (two warnings, `SBN-ROLE-RACI`, with the words `2 A` and `no R`).
The counts (R, A, C, I and the responsibilities held): Baker 1, 1, 1, 1 and 4; Shop lead 1, 4, 0, 0 and 4 (R once on Order, A on all four); Driver 1, 0, 0, 0 and 1.

## The tables and lists

- **The columns**: for each role in the order written, a header (the role, its purpose) and a card for each responsibility the role holds, in the order the responsibilities are written: the letters the role holds (`R A`), the responsibility and its decision word. A role that holds nothing has a header and no card.
- **Responsibilities by role**: one row for each responsibility, in the order written: the responsibility, its decision word (blank when none; `not read: vetoes` when it is not one of the four), the letters of each role in the order of the roles (blank when none) and the checks.
- **Counts by role**: one row for each role: the number of responsibilities on which it holds R, A, C and I, and the number it holds at all.
- **Processes and assets**: a line `responsibility: Process: text. Asset: text` for each responsibility that has either text. **Notes**: the note of each role, then of each responsibility, then of each assignment as `role, responsibility (letter): text`, the assignments in the order of the roles and then of the responsibilities.
- **Not drawn**: everything written that is not in the tables, each with everything the author wrote about it: a responsibility with another kind, a role beyond the twelfth, a responsibility beyond the fortieth, and each assignment that is not counted (another kind, not from a role to a responsibility, no letter, a letter that is not read, an end that is not drawn).
- **The picture draws every authored text**: a purpose is under the role, a decision word on the cards and in the table, a process and an asset in the list, notes in the list.

## The diagnostics

Prefix `SBN-ROLE-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges a role, a responsibility or a person.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `SBN-ROLE-KIND` | a role with a kind other than `role`; a responsibility with a kind other than `responsibility` (not counted); an assignment with a kind other than `assign` (not counted) | | |
| `SBN-ROLE-ROLE` | | | a role with no title |
| `SBN-ROLE-RESPONSIBILITY` | | | a responsibility with no title |
| `SBN-ROLE-DECISION` | a word that is not one of the four | | |
| `SBN-ROLE-LINK` | an assignment that does not go from a role to a responsibility; a letter that is not exactly one of R, A, C, I (`S`, `RA`) | | an assignment with no letter |
| `SBN-ROLE-DUPLICATE` | | two roles with one title; two responsibilities with one title (ignoring capital letters and extra spaces; both are counted); the same letter twice from one role to one responsibility (counted once) | |
| `SBN-ROLE-RACI` | | a responsibility with no A (`no A`); with more than one A (`n A`); with no R (`no R`) | |
| `SBN-ROLE-OUTSIDE` | a role inside a role; a responsibility inside a role; an element inside a responsibility (it is still counted as what it is) | | |
| `SBN-ROLE-EMPTY` | | no role is written; no responsibility is written; a role that holds nothing | |
| `SBN-ROLE-LIMIT` | more than 12 roles; more than 40 responsibilities (the rest are listed in Not drawn) | | |

There is **no diagnostic** about who holds a letter, the number of roles, the decision word chosen, a role that holds only I, or the people behind a role.

## Interpretations (the proposal was narrowed)

The scope text said: roles with an authored purpose, responsibilities with an optional decision-right word from `decides approves recommends informed`, assignments with a letter, "authored link texts to processes and assets (text only, drawn)", "roles as columns of cards", "a responsibility-by-role table with the letters", "per-role counts" and a warning with the exact words "no A", "2 A", "no R". This file reads that narrowly:

- The links to processes and assets are **two texts on the responsibility** (`process`, `asset`), not connectors: nothing is looked up or checked against another view.
- A purpose is optional (a role with none is not a defect); so is a decision word.
- "2 A" is the **number of roles holding A** written with the number (`3 A` for three). A role that holds A twice (the same letter written twice) counts once.
- The checks are warnings only; they never stop a view and are never an error, even in a review.
- Limits of 12 roles and 40 responsibilities keep the drawing a table that can be read; a larger record is an error and the rest is listed, never silently dropped.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: judging staff competence or performance; people, names of post holders, headcount, full-time equivalents; reporting lines, levels and grades; other letters or schemes (RASCI, RACI-VS, DACI) or other decision words; dates, review cycles and scales; looking up the processes and assets that are named (they are texts); a score, ranking or colour for any role, responsibility or letter; equating assignments (each keeps its own letter and note).
