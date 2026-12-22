# Rendering: role-based access record

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`rbacRecord` in `graph-profiles.ts`, with the roles, the resources, the matches, the numbers, the caption and the checks in `profiles/src/rbac.ts`) and the conformance cases whose names
begin `rbac-` (cases 1677 to 1703). It applies to the profile `rbac.record@1`, whose rules are in `standard/codex/RBAC-RULES.md` (catalogue entry C158). A role-based access record lists the roles an author
chose, who holds each role, the resources, and the actions each role is **recorded as** permitted or denied on each resource, **as the author wrote them**. The picture never evaluates, grants, enforces or tests access, never works out
effective permissions (an inheritance is drawn as recorded and is never resolved), and never judges whether the arrangement is safe. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: columns, cells and rows grow, nothing is cut.

## 1. The input

In a view of `rbac.record@1`:

- The view options `rbac_record`, `rbac_scope` and `rbac_note` (text, trimmed): section 5.
- An element with the role `object` and `x_rbac.kind` `role` is a **role** (a row of the roles list, section 6, and a row of the matrix, section 7); with the kind `resource` it is a **resource** (a column of the matrix); with the kind `grant` it is a **grant** (chips in a cell, section 7). All three stand in the order written. Any other object (no kind, or another kind) is listed under a last heading (section 8). Its title is the role, the resource or the short description of the grant as written. `x_rbac.id`, `role`, `resource`, `effect` and `note` are text, trimmed; `holders`, `inherits` and `actions` are semicolon lists (section 3).
- An element with the role `note` is a **note of the drawing** (section 8). The profile has no relation.

The **frame** is the view's content area; (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`). A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up. `whole(text, s)` is the estimate of the whole text, rounded up.

## 3. Lists, matches, the numbers and the caption

- A **list** is the text split at every semicolon, each item trimmed, empty items dropped. Two texts are **the same** when they are equal ignoring capital letters and spaces at both ends (inner spaces count).
- A grant's `role` **matches** the first role whose title is the same, and its `resource` the first resource whose title is the same. An empty text matches nothing. A grant that matches both is **placed** in the cell of that role and that resource; any other grant is **not placed**. An `inherits` item matches a role in the same way; the Inherits cell then holds the title of that role as the role element wrote it, and an item that matches nothing is held as written. An inheritance is never followed: a role is not given the grants of the role it inherits from.
- The **number** of a role is `R` and its place in the order written, from 1; of a resource `S` and its place, from 1 (every element of that kind counts).
- A grant draws **one chip for each action** of its `actions` list, in the order written. The chip text is the action; for a grant whose effect is not `allow` it is the effect, a space and the action (`deny read`). An `effect` that is missing means `allow`.
- The **caption** is `r roles, s resources, g grants: a allow, d deny; h holders written`: `r`, `s` and `g` count the elements of each kind (all grants, placed or not), `a` the grants whose effect is `allow` (or missing), `d` those whose effect is `deny` (both counts are always written, also when zero), `h` the number of items of all `holders` lists. `1 role`, `1 resource`, `1 grant` and `1 holder written` stand for one; a grant with another effect is counted in `g` only. Elements of a missing or unknown kind are counted nowhere. Examples: `0 roles, 0 resources, 0 grants: 0 allow, 0 deny; 0 holders written`, `2 roles, 2 resources, 3 grants: 2 allow, 1 deny; 3 holders written`.

## 4. The columns

**The roles list** has four columns, left to right: **No.**, **Role**, **Holders**, **Inherits**, at least `44, 200, 200, 220` wide. Each is also at least `widest(heading, 11) + 12`.

- No.: `whole("R" and the count of roles, 13) + 12`.
- Role: `widest(x, size) + 12` for the title (12), the id (11) and the note (11).
- Holders: `widest(word, 12) + 12` for every word of every holder. Inherits: `widest(word, 12) + 12` for every word of the text `inherits: ` followed by the held titles joined with `; ` (no text when there is no inherits item).

`rolesW` is the sum (0 when there is no role). The columns stand side by side from `left`.

**The matrix** has a first column of width `c0 = max(150, widest("Role", 11) + 12, widest(title, 12) + 12 and whole("R" and the number, 11) + 12 for every role)` and one column for each resource in the order written. A **chip** for a word is `chipW(word) = whole(word, 11) + 26` wide. The column of a resource is `max(130, ...)` of `widest(x, size) + 12` for its title (12), its id (11), its note (11), `whole("S" and the number, 11) + 12`, and for every grant placed in that column `chipW(chip text) + 12` for each chip and `widest(x, 11) + 12` for the grant's title and its note. `gridW` is `c0` plus the columns. The matrix exists when there is a role or a resource.

## 5. The band

The **band** is drawn when `rbac_record`, `rbac_scope` or `rbac_note` is written. Its width is `bandW = max(rolesW, gridW, 360, widest(record, 16) + 24, widest(scope, 13) + 24, widest(note, 11) + 24)`. Its text area is `bandW - 24` wide, starting 12 from `left`.

- **The record name** is wrapped at the text area (16, bold 700, 20 per line); the first baseline is 8 + 16 below the top of the band.
- **The scope** follows (4 below the name): the word `Scope` (11, bold 700, first baseline 11 below, 14 high), then the text wrapped at the text area (13, 17 per line, first baseline 13 below its start). It is left out when `rbac_scope` is empty.
- **The note** follows (4 below the block before), wrapped at the text area (11, opacity 0.75, 14 per line, first baseline 11 below its start).

The height is `8 + (the heights of the blocks present: 20 x name lines; 14 + 17 x scope lines; 14 x note lines) + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide) at (left, top). The block after it starts 16 lower (at `top` when there is no band). Every block of the picture ends at an **end** line (the bottom of the band, of the roles list, of the matrix or of the last entry of a list under it); the next block starts 16 below the end.

A **heading** (`Roles`, `Recorded grants`, `Grants not placed`, `Kind missing or unknown`) is a text (11, bold 700, baseline 11 below its top) 14 high, at `left`; what it heads starts 4 below it.

## 6. The roles list

Drawn when there is at least one role, under the heading `Roles`.

- **The head** is one row of four cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide) at the column positions, `max(28, 12 + 14 x lines)` high, where `lines` is the most lines a heading takes when wrapped at its column width minus 12 (11, bold 700, 14 per line); a line is 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **A role row** starts where the head (or the previous row) ended. Its four cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Role, `#ffffff` for the others) as wide as their columns. Every text is wrapped at the column width minus 12 and starts 6 from the left of its cell:
  - No.: `R` and the number (13, bold 700), the first baseline `6 + 13` below the top.
  - Role: the title (12, bold 600, 15 per line, first baseline `6 + 12`), then the id (11, opacity 0.75, 14 per line), then the note (11, opacity 0.75, 14 per line).
  - Holders: each holder wrapped, one after the other (12, 15 per line; first baseline `6 + 12`), so every holder starts on a new line.
  - Inherits: the text `inherits: ` and the held titles joined with `; ` (12, 15 per line; first baseline `6 + 12`); nothing when there is no inherits item.
- **The row height** is the largest of 28, `12 + 15 x titleLines + 14 x (idLines + noteLines)`, `12 + 15 x (all holder lines)` and `12 + 15 x inheritsLines`.

## 7. The matrix and its chips

Drawn under the heading `Recorded grants` when there is a role or a resource.

- **The head row.** The corner cell (column `c0`) holds the word `Role` (11, bold 700, at 6 from the left, first baseline `6 + 11`). For each resource, a cell as wide as its column holds `S` and the number (11, bold 700, first baseline `6 + 11`), then 14 lower the title (12, bold 600, 15 per line, first baseline 12 below its start), then the id and then the note (11, opacity 0.75, 14 per line, first baseline 11 below its start), each wrapped at the column width minus 12 and starting 6 from the left. The head row is `max(28, 12 + 14, 12 + 14 + 15 x titleLines + 14 x (idLines + noteLines))` high over the resources; all cells are rounded rectangles (radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide).
- **A role row** is as high as the largest of 28, `12 + 14 + 15 x titleLines` of the role cell and `12 +` the contents of each of its cells. Its first cell (fill `#f1f5f9`) holds `R` and the number (11, bold 700, first baseline `6 + 11`) and 14 lower the title wrapped at `c0 - 12` (12, bold 600, 15 per line, first baseline 12 below its start). Each other cell (fill `#ffffff`, same outline) belongs to one resource.
- **The contents of a cell** are the **blocks** of the grants placed in it (section 3) in the order written, 6 apart. A block is the **chips** of the grant (18 high, one under the other, 4 apart, the first at 6 from the left of the cell and the top of the cell plus 6 for the first block), then (2 lower, when there is at least one chip) the grant's **title** and then its **note**, wrapped at the column width minus 12 (11, opacity 0.75, 14 per line, first baseline 11 below its start, 6 from the left). The height of a block is `18 x chips + 4 x (chips - 1) + 2 (when there are chips and text) + 14 x textLines`, the contents `the heights of the blocks + 6 x (blocks - 1)` (0 for an empty cell: the cell is drawn empty).
- **A chip** is a rounded rectangle `chipW(text)` by 18 (radius 9, fill `#ffffff`, outline 1.5 wide in the colour of the action), the **mark** at (x + 6, y + 5) 8 by 8 and the word (11, bold 700) at (x + 18, y + 13), where (x, y) is the top left of the chip. For an allow chip the mark is a **dot** (an ellipse, filled and outlined 1 wide in the colour); for a **deny** chip the mark is a **filled square** (a rounded rectangle of radius 1, filled and outlined 1 wide in the colour) and the word is `deny` followed by the action. The colours: `read #3b82f6`, `write #d97706`, `delete #ef4444`, `admin #8b5cf6`, `approve #16a34a`, `none #64748b`; any other action word (an error), and any chip of an effect that is neither `allow` nor `deny` (an error), has the colour `#94a3b8`, the latter with the effect as written in front of the action. The chip is white and the colour a mid-tone, so that it is read on a light and on a dark surface (section 9); the square and the word `deny` carry the meaning without the colour.

## 8. Lists under the matrix, the caption and the notes

- **Grants not placed.** When at least one grant is not placed, the heading `Grants not placed` stands at the end of the block before plus 16, and under it (4 lower) one entry for each such grant in the order written: the title (`Grant` when it has none) followed by the parenthesis `(` and the parts joined with `; `: `role: x` (or `no role written`), `resource: y` (or `no resource written`), `actions: a, b` (only when there is an action), `effect: e` (the effect, `allow` when missing) and `note: n` (only when there is a note), then `)`. The entry is wrapped at `bandW - 24` (12, 15 per line), starts 12 from `left`, first baseline `2 + 12` below the top of the entry, and is `4 + 15 x lines` high. A grant that is not placed has no chip anywhere.
- **Missing or unknown kind.** When at least one object has no kind or an unknown kind, the heading `Kind missing or unknown` and then one entry for each such object (the same entry form): its title followed by ` (kind written: k)` or ` (no kind written)`.
- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the end of the last block, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the band, from `y = 64`, 220 wide, 20 apart.

## 9. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A chip is white (the night theme turns it into the surface colour and the word takes the ink of the theme) with a mid-tone outline, dot and square that the mapping keeps; the dot and the square are filled shapes, because the dark-surface and the high-contrast mappings recolour lines, and no mark is drawn with a line alone. `rbac-dark` has the same geometry as the light picture of the same content.

## 10. A worked example: `rbac-worked`

The record `Demo` with the scope `Shop` (no note); roles `Staff` (holders `Ana; Ben`) and `Manager` (holder `Chidi`, inherits `staff`); resources `Orders` and `Prices` (id `p`); grants `Take orders` (Staff, Orders, `read; write`), `No price changes` (Staff, Prices, `write`, deny) and `Approve refunds` (Manager, Orders, `approve`).

The roles list columns are the minimum: `44, 200, 200, 220`, `rolesW = 664`. The matrix has `c0 = 150` and two columns of 130 (the widest chip, `deny write`, has the factors `0.65 x 8 + 0.4 x 2 = 6.0`, so its text is `ceil(6.0 x 11 + 8) = 74` and the chip `74 + 26 = 100` wide; `100 + 12` is under 130), `gridW = 410`. The band holds the name (20) and the scope block (`14 + 17 = 31`) with one gap of 4: `8 + 20 + 31 + 4 + 8 = 71` high and 664 wide at (32, 64); the name's baseline is at 88, `Scope` at 107 and the text at 123. The heading `Roles` is at (32, 162) (`64 + 71 + 16 = 151` plus 11). The head starts at `151 + 14 + 4 = 169` and is 28 high; row `R1` starts at 197 and is `12 + 15 x 2 = 42` high (two holders): `R1` is at (38, 216), `Staff` at (82, 215), `Ana` at (282, 215) and `Ben` at (282, 230). Row `R2` starts at 239, is 28 high and holds `inherits: Staff` at (482, 257) (the title of the matched role, `staff` matched `Staff`). The list ends at 267.

The heading `Recorded grants` is at (32, 294) (`267 + 16 = 283` plus 11); the head row starts at 301 and is `12 + 14 + 15 + 14 = 55` high (the resource `Prices` has an id): `Role` at (38, 318), `S1` at (188, 318) and `Orders` at (188, 333), `S2` at (318, 318), `Prices` at (318, 333) and `p` at (318, 347). The first role row starts at 356 and is `12 + 56 = 68` high: the cell of `Staff` and `Orders` holds one block of two chips (`18 + 4 + 18 = 40`, then 2, then the title in one line of 14: `56`): the chip `read` is `whole = ceil(2.6 x 11 + 8) = 37`, so `63` wide, at (188, 362) with its dot at (194, 367) and the word at (206, 375); the chip `write` is 67 wide at (188, 384) with its dot at (194, 389) and the word at (206, 397); the title `Take orders` is at (188, 415) (`384 + 18 + 2 + 11`). The cell of `Staff` and `Prices` holds the chip `deny write`, 100 wide, at (318, 362), with the **square** (324, 367) 8 by 8 and the word at (336, 375), and the title `No price changes` at (318, 393). The second role row starts at 424 and is `12 + 18 + 2 + 14 = 46` high: the chip `approve` is 85 wide at (188, 430); `Manager` has no grant for `Prices`, so that cell is empty. The matrix ends at 470. The caption `2 roles, 2 resources, 3 grants: 2 allow, 1 deny; 3 holders written` is at (32, 494) (`470 + 24`), `estimate(caption, 13) + 16 = 510.2` wide. `rendering-role-based-access.test.mjs` recomputes the columns, band, roles list, matrix head, cells, chips, dots, squares, texts and caption of this and of every other case from the chapter and compares them with the committed scenes.
