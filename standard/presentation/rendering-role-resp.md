# Rendering: roles and responsibilities

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`roleResp` in `presentation/src/role-resp.ts`, with the table, the counts, the lists and the checks in `profiles/src/role-resp.ts`) and the conformance cases whose names
begin `role-`. It applies to the profile `role.resp@1`, whose rules are in `standard/codex/ROLE-RESP-RULES.md`. A role and responsibility record shows **the roles as columns of cards**, **a table of the responsibilities by role**
with the letters R, A, C and I, and **the counts of the letters each role holds**. The picture records what was written and counts it: it judges no person, scores no role and treats no two assignments as one. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in a column or a table is written in a list under it.

## 1. The input

In a view of `role.resp@1` (there are no view options):

- An element with the role `container` is a **role**; its title is the role as the author words it (a role with no title is drawn `Role k`, k counting the roles from 1 in the order written), `x_role.purpose` is its purpose (drawn under the title) and `x_role.note` is listed in the notes. Roles are taken in the order written; **only the first 12 are drawn**, the others are written under the tables (section 6).
- An element with the role `object` whose `x_role.kind` is `responsibility` or is not written is a **responsibility** (a responsibility with no title is drawn `Responsibility k`, k counting the responsibilities from 1 in the order written, those with another kind not counted). Its parts, all optional text: `decision` (one of `decides`, `approves`, `recommends`, `informed`, matched ignoring capital letters and drawn in lower case; another word is drawn `not read: ` and the word as written), `process`, `asset` and `note`. **Only the first 40 are drawn.** An object with another kind is not drawn as a responsibility; it is written under the tables.
- A connector with the relation role `assoc` is an **assignment** when its kind is `assign` or is not written. It **counts** when it goes **from a role to a responsibility** (any other direction or end is written under the tables), has a letter (`x_role.raci`, trimmed, upper-cased, exactly one of R, A, C, I) and both its ends are drawn. The letters of a role on a responsibility are a set: the same letter again changes nothing. `x_role.note` is listed in the notes.
- An element with the role `note` is a **note of the drawing** (section 7).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values

**The letters of a cell**: the letters the role holds on the responsibility, in the order R A C I, separated by one space (`R A`), blank when none. **The checks** of a responsibility, from the number a of drawn roles that hold A and the number r that hold R: `no A` when a = 0, or `a A` when a is above 1 (`2 A`, `3 A`); then `no R` when r = 0; they are joined by `, ` (`2 A, no R`) and are blank when there is none.
**The counts of a role** are, for R, A, C and I, the number of drawn responsibilities on which the role holds that letter, and the number of drawn responsibilities on which it holds any letter. **n**, the number of assignments, is the number of (role, responsibility, letter) triples that count. **r** is the number of drawn roles and **p** the number of drawn responsibilities. **The caption** is `r roles, p responsibilities, n assignments` (`1 role`, `1 responsibility`, `1 assignment`).

| Table | Rows |
|---|---|
| Responsibilities by role | one row for each drawn responsibility, in the order written; columns `Responsibility`, `Decision`, then one for each drawn role (its title), then `Checks` |
| Counts by role | one row for each drawn role in the order written; columns `Role`, `R`, `A`, `C`, `I`, `Responsibilities` |

A row of the first table has the responsibility, its decision word (blank when none), the letters of each role and the checks. A row of the second has the role, four counts and the number of responsibilities held, all written as numbers.

**Worked numbers** (case `role-worked`). Three roles, Baker (purpose `Makes the bread`), Shop lead (`Runs the counter`) and Driver; four responsibilities, Bake the morning batch (decides), Order flour, Deliver orders (informed) and Sign off new recipes. Ten assignments: Bake: Baker R, Shop lead A; Order: Shop lead R, Shop lead A, Baker C; Deliver: Driver R, Shop lead A, Baker I; Sign off: Baker A, Shop lead A.
The caption is `3 roles, 4 responsibilities, 10 assignments`. The cells of Order are `C` (Baker), `R A` (Shop lead) and blank (Driver). The checks: only Sign off new recipes has one, **a = 2 and r = 0, so `2 A, no R`**.
The counts: Baker 1, 1, 1, 1 and 4; Shop lead 1, 4, 0, 0 and 4; Driver 1, 0, 0, 0 and 1.

## 4. The caption and the role columns

**The caption** stands at `x = 32`, `y = 64`: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down.
**The role columns** start at `y0 = 64 + 28 + 16 = 108` (nothing is drawn when no role is drawn). The columns are all `CW` wide, with a gap of 16, and column k starts at `x = 32 + k x (CW + 16)`: `CW = max(160, 16 + W)`, where W is the largest of `widest` over every role title (size 13), every purpose (size 11) and every card: its title and its letters (size 12) and its decision word (size 11). Texts are wrapped at `CW - 16`.
**The header** of a role is a rounded rectangle (fill `#f1f5f9`, outline `#94a3b8`, radius 8, 1.5 wide), `HH` high, the same for all roles: `HH = max(40, 16 + 17 x (title lines) + (4 + 14 x (purpose lines) when there is a purpose))`, the greatest over the roles. The title (13 bold) starts 8 from the left; its first baseline is `8 + 13` below the top, 17 between lines. The purpose (11) follows `4` below the title lines: its first baseline is `8 + 17 x (title lines) + 4 + 11` below the top, 14 between lines.
**The cards** of a column start `8` below the header, one for each responsibility the role holds, in the order the responsibilities are written, with a gap of 8. A card is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 6, 1 wide), `CW` wide and `8 + 15 + 15 x (title lines) + 14 (when it has a decision word) + 8` high. The letters (12 bold) stand 8 from the left with the baseline `8 + 12` below the top; the responsibility (12, wrapped) follows with its first baseline `8 + 15 + 12` below the top, 15 between lines; the decision word (11) has its baseline `8 + 15 + 15 x (title lines) + 11` below the top.
The header and every card are separate items. The block of columns is as high as its tallest column: `HH` plus, for each card, its height plus 8. The columns are `n x CW + (n - 1) x 16` wide.

## 5. The tables

Each table that has at least one row is drawn; the first starts after a gap of **16** from the end of the columns (or of the caption when no role is drawn) and the next after a gap of 16 from the end of the one above. A table is: a **heading** (15 bold, baseline 15 below its top, an item 19 high); the header row starts 21 below the top of the heading.

- **The columns**: the cell texts are in size 12 and the header texts in size 11 (bold). A column is `max(64, 12 + max(widest of its texts), min(240, 12 + max(whole of its texts)))` wide: as wide as its widest text up to 240, never narrower than its widest word, never narrower than 64. The table is as wide as its columns together. Cells are wrapped at the column width minus 12.
- **The header row** is `max(24, 12 + 14 x (most lines in a header cell))` high. A header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide); its lines (11 bold) start 6 from the left, the first baseline `6 + 11` below the top of the row, 14 between lines.
- **A row** is `max(28, 12 + 15 x (most lines in a cell))` high; rows follow without a gap. A cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide); its lines (12) start 6 from the left, the first baseline `6 + 12` below the top of the row, 15 between lines. The text is left aligned and is never centred. The letters are not coloured: no letter has a colour of its own.
- The tables are, in order: **Responsibilities by role** and **Counts by role**. The heading, the header row and every row are separate items; a row is one item as wide as its table.

## 6. The lists

After the tables, each of these lists that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. `wide = max(the width of the columns, the widest table, whole(caption, 13) + 16, 360)`. A list is one item as wide as `wide`, `15 + 6 + (sum over the entries of 14 x lines + 2)` high.

| Heading | Entries, in the order written |
|---|---|
| Processes and assets | `responsibility: ` and then, joined by `. `, `Process: text` and `Asset: text`, for each drawn responsibility that has at least one of the two |
| Notes | for each role in order `role: note`; then for each responsibility `responsibility: note`; then for each counted assignment that has a note `role, responsibility (R): note`, ordered by the role and then by the responsibility |
| Not drawn | in this order: `title, kind x: not a responsibility, not counted` for an object of another kind; `role, role number k: beyond the 12 roles drawn, not drawn`; `responsibility, responsibility number k: beyond the 40 responsibilities drawn, not drawn`; then, in the order written, one line for each assignment that is not counted: `role to responsibility, letter X, note text: ` followed by `kind x, not an assignment, not counted`, `not from a role to a responsibility, not counted`, `no letter written, not counted`, `letter not read, not counted` or `its role or its responsibility is not drawn, not counted` (the letter and the note are written only when there are some; an end without a title is `Untitled`) |

**Everything the author wrote about a drawn role or responsibility is drawn** in a column, a table or a list.

## 7. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 8. Colours

Fills and outlines are the ones named above. **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9` and `#f8fafc` are the surface colours of the theme and the text takes the ink of the theme, so every cell and card stays readable (4.5 to 1 or more); there is no other fill, so no cell has a colour of its own to repair.

## 9. The worked example

Case `role-worked` (caption `3 roles, 4 responsibilities, 10 assignments`).
**The caption** is `whole(caption, 13) + 16 = 326 + 16 = 342` wide. **The columns** start at `y = 108`; no word is wider than 144, so `CW = 160` and the columns start at `x = 32, 208, 384`. The headers are `HH = 16 + 17 + 4 + 14 = 51` high (the titles and purposes each take one line; Driver has no purpose, but the header is as high as the others): Baker's title is at `x = 40`, baseline 129 (`108 + 8 + 13`), its purpose at baseline 148 (`108 + 8 + 17 + 4 + 11`).
**The cards** of Baker start at `y = 167` (`108 + 51 + 8`): Bake the morning batch (R) wraps at 144 into `Bake the morning` (estimate 124) and `batch`, so it has 2 lines and a decision word and is `8 + 15 + 30 + 14 + 8 = 75` high; Order flour (C) is `8 + 15 + 15 + 8 = 46` high at `y = 250` (`167 + 75 + 8`); Deliver orders (I, informed) is 60 high at 304; Sign off new recipes (A) wraps into `Sign off new` and `recipes` and is 61 high at 372. Baker's column ends at `372 + 61 = 433`, which is the tallest column (`HH + (75 + 46 + 60 + 61) + 4 x 8 = 325`). In Shop lead's column the card for Order reads `R A`. Driver's column has one card, Deliver orders, `R`, at `y = 167`, 60 high.
**Responsibilities by role**: the heading is at `y = 449` (`433 + 16`); the header row at 470. The columns are: Responsibility 180 (the widest text, `Bake the morning batch`, is `whole = 168` at size 12, plus 12), Decision 80 (`informed` is 68 at size 12 plus 12), Baker 64 (the least), Shop lead 79 (`Shop lead` is 67 at size 11), Driver 64 and Checks 79 (`2 A, no R` is 67); the table is **546** wide. The header row is 26 high (12 + 14) and the four rows are 28 high, at `y = 496, 524, 552, 580`; the row of Sign off new recipes has `A` at `x = 298` and `x = 362` and `2 A, no R` at `x = 505`, baseline 598.
**Counts by role**: the heading is at `y = 624` (`608 + 16`), the header row at 645 and the rows at 671, 699 and 727. The columns are Role 85 (`Shop lead` is 73 at size 12), R, A, C and I 64 each and Responsibilities 121 (`Responsibilities` is 109 at size 11); the table is 462 wide. The row of Shop lead reads `1`, `4`, `0`, `0`, `4`.
There are no lists. The test `project/tests/sbn/verification/rendering-role-resp.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
