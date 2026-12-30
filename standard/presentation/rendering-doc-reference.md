# Rendering: reference documentation

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`docReference` in `refdoc.ts`, with the sections, the entries, the selection, the counts and the checks in `profiles/src/refdoc.ts`) and the conformance cases whose names
begin `docref-`. It applies to the profile `doc.reference@1`, whose rules are in `standard/codex/DOC-REFERENCE-RULES.md`. A reference sheet shows **sections of entries that the author wrote or pasted**: each entry has a name, a type word,
a definition and the optional default, constraint and since. A **contents table** counts the entries of each section; the view options **include** and **order** choose which entries are drawn and in which order.
The picture is a **document structure**: it **reads nothing from a schema, a program or a database, runs nothing, publishes nothing and says nothing about whether an entry is right, complete or current**.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**, except the entries that the include option leaves out by the author's own choice: a text that has no place in the picture is written under it.

## 1. The input

In a view of `doc.reference@1`:

- An element with the role `container` is a **section**; its title is its name (a section with an empty title is drawn as `no title`) and the optional `x_refdoc.note` is listed in the notes (section 9). Sections are taken **in the order written** and stand one under the other in that order.
- An element with the role `object` that a section lists as a member (the first section that lists it holds it) and whose `x_refdoc.kind` is `entry`, or is not written, is an **entry**: its title is the **name**, `x_refdoc.type` the type word (any text), `x_refdoc.definition` the definition, and the optional `x_refdoc.default`, `x_refdoc.constraint` and `x_refdoc.since` (text or a number, written as it was written: `0` and `14.5` are drawn `0` and `14.5`) and `x_refdoc.note`.
  Entries are taken in the order written. **At most 120 entries are read** (section by section in the order written); the others are not drawn and are written under the picture (section 9). A text that is not written is drawn as `no name`, `no type` or `no definition`; a missing default, constraint or since is a blank cell.
- An object held by a section with another kind, an object that no section lists, an object inside an object and a section inside a section (it is read as a section of its own, after the outer one) are **not read as entries** (the object that no section lists and the inner object) or are drawn as sections of their own (the inner section); what is not read is written under the picture (section 9).
- An element with the role `note` is a **note of the drawing** (section 10).
- The view options are `include` and `order` (section 3).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.
**Folding** a name is writing it in lower case, taking white space from both ends and writing each run of white space as one space; names are compared folded.

## 3. The options, the selection and the order

- **`include`**: a text of names separated by `;`. Each name is folded; empty ones are dropped. If none is left (the option is absent, or has only separators and spaces) **every entry is drawn** and nothing is said about a selection. Otherwise an entry is **selected** when its folded name is one of the names (over every section; the same name in two sections selects both; an entry with no name is never selected). **The entries that are not selected are not drawn.** A name that no entry has is an error and is written under the picture; the other names still select.
- **`order`**: `authored` (the default) or `alphabetical`, folded; anything else is an error and `authored` is used. In `alphabetical` the selected entries of each section are sorted by the folded name, compared character by character (by code unit); entries with equal folded names, and entries with no name (which come first), stay in the order written. **Sections are never sorted.**
- A text that is not text in either option is an error and the option is not used.

## 4. The counts

Let `m` be the entries read, `n` the entries drawn (the selected ones). For each section: `t` its entries read, `k` the entries drawn, the drawn entries **with no definition** and the drawn entries that are **repeated**: an entry is repeated when an **earlier entry read in the same section** has the same folded name (an entry with no name is never repeated; the same name in two sections is not a repeat).

| Value | Is |
|---|---|
| Entries | `k` (written `k of t` when a selection is made) |
| No definition | the drawn entries of the section whose definition is not written |
| Duplicate names | the drawn entries of the section that are repeated |

The **last row** (All sections) is the sum of each over the sections (`n of m` for the entries with a selection). The **caption** is `s sections, e entries, order authored` (`1 section`, `1 entry`; `order alphabetical`), or with a selection `s sections, n of m entries selected, order alphabetical`: s the sections written. Counts are whole numbers written in digits. Nothing is compared to anything outside the file.

## 5. The contents table

It stands under the caption. The heading `Contents` (13 bold, a box 15 high at `x = 32`, `y = 108`, baseline 13 below the top) is followed, 6 below it, by the table.

- **The columns** are `Section` and `Entries`, `No definition`, `Duplicate names`. **The name column** is `nameW = max(120, 12 + max(widest(each section title or no title, 12), widest('Section', 11)))`. **One width for the number columns**: `cw = max(72, 12 + max(widest(each heading, 11), whole(each number cell, 12)))`. `tcw = nameW + 3 x cw`.
- **The heading row** is `hC = max(24, 12 + 14 x (the most lines of a heading wrapped at cw - 12, size 11))` high; each heading is centred (11 bold, baselines `6 + 11` and 14 apart); the cell `Section` is at 6 from the left. Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (lines of the title wrapped at nameW - 12, size 12))` high, one for each section and then the row `All sections`. The name (12, semi-bold, 6 from the left, baseline `6 + 12`, 15 between lines) and each number (12, centred, baseline `height / 2 + 4`). The cells of the last row are bold with the fill `#e2e8f0`, the outline `#94a3b8` and 1.5 wide; all others `#ffffff` and `#cbd5e1`. Under a theme marked dark the heavy fill is `#16233a`.

## 6. The sheets

The first sheet starts 24 below the contents table; each next sheet 16 below the one before. **One set of column widths for every sheet**, so that sheets align: the columns are `Name`, `Type`, `Definition`, `Default`, `Constraint`, `Since`, with the minimum widths 110, 72, 260, 72, 140, 64, and each width is `max(minimum, 12 + max(widest(its heading, 11), widest(each drawn cell of that column, 12)))` (for `Name` also `widest('duplicate name', 11)` when a repeated entry is drawn). The cell texts are the entry's text, or `no name`, `no type`, `no definition` when it is not written; a default, constraint and since that is not written has no text. `tw` is the sum of the widths; the columns start at `x = 32`, then at the running sums.

- **The heading band** is a rounded box (radius 4, outline `#94a3b8` 1.5 wide, fill `#e2e8f0`, or `#16233a` under a dark theme) `tw` wide and `12 + 17 x L + 14` high, `L` the lines of the section title (or `no title`) wrapped at `tw - 24`, size 13. The title (13, bold) is at `x = 44`, the first baseline `6 + 13` below the top, 17 between lines; under it, with its baseline `6 + 17 x L + 11` below the top, the **count text** (11): `k entry` or `k entries`, or with a selection `k of t entries selected`.
- **The heading row** is 24 high: six cells (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide), each heading 11 bold at 6 from the left of its cell, baseline `6 + 11` below the top.
- **A row** for each drawn entry is `max(28, 12 + max over the cells of (15 x the lines of the cell)` plus, for the Name cell, `14 x (the lines of the marker)` when the entry is repeated`)` high: each text wrapped at the width of its column less 12, size 12. The name is 12 bold, the other cells 12; the text is at 6 from the left of its cell, the first baseline `6 + 12` below the top of the row, 15 between lines. **The marker** of a repeated entry is the text `duplicate name` (11, wrapped the same way), under the name, its first baseline `6 + 15 x (lines of the name) + 11` below the top, 14 between lines.
  The cell is a rounded box (radius 4, outline `#cbd5e1`, 1 wide) with the fill `#ffffff`; **a cell that says that something is wrong or not written** (the name cell of a repeated entry or of an entry with no name, the type cell of an entry with no type, the definition cell of an entry with no definition) has the fill `#fee2e2` (`#5b1f1f` under a dark theme, in which the theme repairs white and the two palest greys and the ink). The words are always also written, so no meaning rests on a colour.
- **A section with no entry drawn** has, in place of rows, one row `28` high and `tw` wide with the text `no entry` (the section has no entry at all) or `no entry selected` (the selection leaves none), 6 from the left, baseline `6 + 12`.

## 7. The line about the computation

Under the last sheet, 16 below it, a text (11, wrapped at `wide - 24`, 14 between lines, first baseline `11` below its top, `x = 44`) says: `How this was computed: entries are counted as written; a name is a duplicate when an earlier entry of the same section has the same name ignoring capital letters and extra spaces. Nothing is read from a schema or a program, and nothing here says that an entry is right or complete.` With a selection the sentence ` Selected entries are those whose name is in the include option, ignoring capital letters and extra spaces; the others are not drawn.` follows; with alphabetical order ` Alphabetical order compares the names ignoring capital letters, character by character; entries with the same name stay in the order written.` follows that.
With no section the line starts at `y = 136` (the contents table and the sheets are not drawn; `108 + 12 + 16`), so its first baseline is at 147. `wide = max(tw, tcw, whole(caption, 13) + 16, 360)`.

## 8. The items

The caption, the heading of the contents table, its heading row, each of its rows, then for each section its band, its heading row and each of its rows (or its empty row), the line about the computation, the notes and the not-drawn list are separate items, in this order, so a program can find each by its bounds.

## 9. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: the note of each section, `section: note` (`a section with no title: note`); then, section by section in order, for each entry **drawn** that has a note, `section, name: note` (`no name` when it has none). The notes of entries that the selection leaves out are not listed.
- **Not drawn** (a list in the same form, the heading `Not drawn`), in the order found: an element of another kind (`name (kind written: setting)`); an entry that no section holds (`Outside every section, not read as an entry: name`; with no kind `No kind written and outside every section: name`); the entries over the limit (`Over the limit of 120 entries, not drawn: section, name`); a name of include that is no entry (`include names no entry: Zoomm`).

## 10. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 11. The worked example

Case `docref-worked`: two sections, Options (Zoom, Colour, Border) and Actions (Print, Save), five entries, authored order, no selection. The caption is `2 sections, 5 entries, order authored` (`whole(caption, 13) + 16` wide).
**The counts** (section 4): Options 3 entries, 0 with no definition, 0 repeated names; Actions 2, 0, 0; All sections 5, 0, 0.
**The contents table**: the name column is the minimum, `nameW = 120` (the widest section name, `Actions`, needs less). The heading words are `Entries` (11), `No definition` and `Duplicate names`; the widest single word is `definition`, which is `(0.65 x 7 + 0.4 x 3) x 11 + 8 = 71.25`, rounded up 72 (`Duplicate` is 67), and the numbers are one digit, so `cw = 12 + 72 = 84` and `tcw = 120 + 3 x 84 = 372`. `No definition` and `Duplicate names` wrap into two lines at `84 - 12 = 72`, so `hC = 12 + 14 x 2 = 40`. The table starts at `y = 108 + 15 + 6 = 129`; its heading row ends at 169; the three rows are 28 high (169, 197, 225) and the table ends at 253.
**The columns**: the widest words are `command` (12) which needs `12 + 63 = 75` in the Type column (above the minimum 72) and nothing else exceeds its minimum, so the widths are 110, 75, 260, 72, 140, 64, `tw = 721`, and the columns start at `x = 32, 142, 217, 477, 549, 689`.
**The sheets**: the first band starts at `253 + 24 = 277`; the title `Options` is one line, so the band is `12 + 17 + 14 = 43` high; its heading row at 320 (24 high); the rows start at 344. Zoom's definition `The size of the page on the screen.` wraps into two lines at `260 - 12 = 248`, so its row is `12 + 15 x 2 = 42` high (344 to 386); Colour and Border are 28 high (386, 414), ending at 442. The second sheet starts `16` below: band at 458, heading row at 501, rows at 525 (Print) and 553 (Save), ending at 581. The line about the computation has its first baseline at `581 + 16 + 11 = 608`.
The test `project/tests/ddn/verification/rendering-refdoc.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
