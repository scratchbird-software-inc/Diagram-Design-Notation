# Rendering: A3 problem-solving sheets

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`a3Sheet` in `graph-profiles.ts`, with the placing in `profiles/src/a3.ts`) and the conformance cases whose names begin
`a3-` (cases 770 to 788). It applies to the profile `a3.sheet@1`, whose rules are in `standard/codex/A3-RULES.md`. An A3 sheet is a
bordered frame holding an optional header strip and seven numbered sections in two columns; there is no search, and every size is a
fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `a3.sheet@1`:

- An element with the role `container` and `x_a3.section` set to `background`, `current`, `target`, `analysis`, `countermeasures`,
  `plan` or `followup` is **that section**. The seven sections are always drawn in that order, numbered 1 to 7: sections 1 to 4 down
  the **left column**, sections 5 to 7 down the **right column**, whatever order the containers are written in. A section that no
  container names is drawn as an empty section. If two containers name the same section, the first one in the source is the section (it
  keeps the shape and the hit target) and the entries of both are drawn in the one section, the first container's entries first.
- An element with the role `object` that is a member of a section (written indented under it) is an **entry** in that section. The entries
  of a section are in the order of its `members` list. An entry that is a member of two containers belongs to the first of them. An entry
  may set `x_a3.note` (text), `x_a3.owner` (text) and `x_a3.kind` (`fact`, `measure`, `action` or `evidence`). An action may also set
  `x_a3.due` (text). A measure may also set `x_a3.baseline` and `x_a3.target` (numbers) and `x_a3.unit` (text). `due` is not read on any
  other kind; `baseline`, `target` and `unit` are not read on any other kind. A baseline or target that is not a number is not drawn.
- The view options `projection.options.owner` and `projection.options.date` are text, drawn as written (trimmed).
- An element with the role `object` that is in no section is an **unplaced entry** (section 9). An element with the role `note` is a
  **note** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band
keeps the content at least 64 below the top of the view, so the sheet starts at `top = frame.y + 64` and `left = frame.x + 20`. The view's
own title is drawn by that band; the sheet does not repeat it. The section names and descriptions, the kind words, `Owner:`, `Due:`,
`Date:`, `None written` and the owner count are fixed English words; a container's own title is not drawn.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label estimate of
`rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`,
`%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are added to the line while the
estimate of the line, with a single space before each added word, is no more than the limit; a word that would make it longer starts a
new line. A word is never split, so a word wider than the limit stands alone on its line and is wider than the limit. A text with no
words is one empty line, which draws nothing.

## 3. The constants

Section width **COL = 390**, gap between the columns **GX = 16**, gap between sections in a column **GY = 16**, padding inside the sheet
**SP = 12**, header strip height **32**, gap under the strip **12**, padding in a section **PAD = 10**, section header **60**, extra header
height for the owner count **22**, minimum height of an entry **36**, gap between entries **8**.

The **sheet width** is `2 × SP + 2 × COL + GX = 820`. Both columns are 390 wide, and the left column starts at `left + SP`, the right
column at `left + SP + 390 + 16`.

## 4. The sheet and the header strip

The **sheet** is a rounded rectangle `(left, top, 820, sheet height)`, corner radius 10, 2 wide, filled `#ffffff`, outlined `#64748b`. Its
height is worked out last (section 8).

The **header strip** is drawn only when `owner` or `date` is written (not empty after trimming). It is a rounded rectangle
`(left + 12, top + 12, 796, 32)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`. The owner, as `Owner: ` and the text, is
at `(left + 12 + 12, top + 12 + 21)`, size 14, weight 600. The date, as `Date: ` and the text, is right-aligned (anchor end) at
`(left + 12 + 796 − 12, top + 12 + 21)`, size 14, weight 600. Each is one line and is not wrapped; the author keeps them short. A missing
one is not drawn. Without a strip, the columns start at `colTop = top + 12`; with one, at `colTop = top + 12 + 32 + 12`: 44 lower.

## 5. The sections

- Section number i (1 to 7) is in the left column when i is 1 to 4 and in the right column when i is 5 to 7. The first section of a
  column starts at `colTop`; the next starts at the bottom of the one above plus 16.
- The **header** of a section is 60 high, and 82 high in Countermeasures and in Plan when the section holds at least one entry of kind
  `action` (the owner count, below). The entries of a section start at `section y + header`.
- The **height of a section** is `header + (the entries' heights, summed, plus 8 between them; 36 when there are none) + 10`. Each section
  is as high as its own content: sections are **not** made equal in height, within a column or across the two columns.
- The **section** is a rounded rectangle `(x, y, 390, height)`, corner radius 8, 1.5 wide, filled with the section's pale colour and
  outlined in its strong colour. It is also the hit target of the section's container:

| Section | Fill | Outline |
|---|---|---|
| 1 background | `#eff6ff` | `#3b82f6` |
| 2 current | `#fef2f2` | `#dc2626` |
| 3 target | `#f0fdfa` | `#0d9488` |
| 4 analysis | `#f5f3ff` | `#7c3aed` |
| 5 countermeasures | `#fffbeb` | `#d97706` |
| 6 plan | `#ecfeff` | `#0891b2` |
| 7 followup | `#f7fee7` | `#65a30d` |

- The **number badge** is a rounded rectangle `(x + 10, y + 10, 28, 24)`, corner radius 6, 1.5 wide, filled `#ffffff` and outlined in the
  strong colour, with the digit centred at `(x + 24, y + 27)`, size 14, weight 700.
- The **name** is at `(x + 46, y + 27)`, size 15, weight 600: `Background`, `Current condition`, `Target`, `Analysis`,
  `Countermeasures`, `Plan`, `Follow-up`.
- The **description** is at `(x + 10, y + 50)`, size 11, opacity 0.7, on one line: `Why this matters`, `What is happening now`, `What we
  want to reach`, `Why it is happening`, `What we will change`, `Who does what, and by when`, `How we will check it worked`.
- The **owner count**, in Countermeasures and in Plan only, and only when the section holds at least one entry of kind `action`:
  `k of m actions have an owner` (`1 of 1 action has an owner` for one), where `m` is the number of those entries and `k` the number
  with an owner (not empty after trimming); at `(x + 10, y + 74)`, size 12, weight 600, opacity 0.9. Nothing else is derived: no status,
  no score, no progress.
- A section with **no entries** shows a dashed box `(x + 10, y + header, 370, 36)`, no fill, outline `#94a3b8`, 1 wide, dash `4 3`, corner
  radius 4, holding the text `None written` centred at `(x + 195, y + header + 23)`, size 12, opacity 0.7. A section with no container is
  drawn the same way.

## 6. The entries

An entry is a box `(x + 10, y, 370, height)` filled `#ffffff`, outlined `#94a3b8`, 1 wide, inside its section. The first entry is at
`y = section y + header`; the next starts at `y + height + 8`. The limit for text inside an entry is `370 − 2 × 10 = 350`, and the left edge
of its text is `x0 = x + 10 + 10`. The entry is drawn from the top down, the **cursor** `c` starting at `entry y + 10`:

1. **Kind** (when the entry has one). A **badge**: a rounded rectangle `(x0, c, bw, 16)` with corner radius 8, 1 wide, with the kind word
   centred at `(x0 + bw / 2, c + 12)`, size 10, weight 700. Its width is `bw = estimate(word, 10) + 10`. Then `c = c + 16 + 4`. The fill and
   the outline are:

| Kind | Fill | Outline |
|---|---|---|
| fact | `#f1f5f9` | `#475569` |
| measure | `#fffbeb` | `#b45309` |
| action | `#f0fdfa` | `#0f766e` |
| evidence | `#fef9c3` | `#a16207` |

   An entry with no kind, or a kind that is not one of the four, has no badge and no space.
2. **Title**, wrapped at size 13 to 350, `t` lines: line k is at `(x0, c + 13 + 17 × k)`. Then `c = c + 17 × t`.
3. **Note** (when there is one), wrapped at size 11 to 350, `n` lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11, opacity 0.7.
   Then `c = c + 4 + 14 × n`.
4. **Figures** (a measure with at least one number). The text is `baseline -> target` when both are numbers, `Baseline baseline` for a
   baseline alone, `Target target` for a target alone, each number as the shortest decimal that reads back as the same number, and then a
   space and the unit when there is one. It is wrapped at size 12 to 350, `f` lines: with `fy = c + 6`, line k is at `(x0, fy + 13 + 14 × k)`,
   size 12, weight 600, opacity 0.9. Then `c = fy + 14 × f + 4`. No arithmetic is done on the numbers.
5. **Owner** (when there is one). The text is `Owner: ` followed by the owner as written, wrapped at size 11 to 350, `o` lines: line k is at
   `(x0, c + 4 + 11 + 14 × k)`, size 11, weight 600, opacity 0.85. Then `c = c + 4 + 14 × o`.
6. **Due** (an action with a due date). The text is `Due: ` followed by the date as written, wrapped and placed exactly like the owner.

The **height** of the entry is `max(36, c + 10 − entry y)`. Nothing is calculated from an entry beyond the owner count.

## 7. Colours and themes

The **colours** are the pale fills of the profile; a night or high-contrast theme maps a pale fill to its dark equivalent, and text takes
the view's text colour, so the shapes carry the meaning and the words carry the rest.

## 8. The height of the sheet

The **bottom** of a column is the bottom of its last section. The **bottom of the sheet** is the greater of the two column bottoms plus
`SP = 12`, and the sheet height is that bottom minus `top`. The columns therefore usually end at different heights, and the taller one
decides the frame.

## 9. Unplaced entries and notes

An entry in no section is listed under the sheet. The k-th such entry (from 0, in the order written) is at `y = bottom + 28 + 22 × k`: a
small square `(left, y − 10, 10, 10)` with no fill and outline `#94a3b8`, 1.2 wide, and the title followed by a space and `(no section)` at
`(left + 16, y)`, size 13. A container that is not a section (it names no section, an unknown one, or a second container for a section) is
listed after them in the same way, with a red square (`#dc2626`) and the title followed by a space and the text `(no section set)`,
`(not a section)` or `(a second <section>)`.

A note stands at `x = left + 820 + 24 = frame.x + 864`, `y = top`, 220 wide and as high as the note (its own height, 80 when it has
none), the next note 20 below.

## 10. Worked examples, recomputed by a test

All come from the conformance cases `a3-*`, tested by `rendering-a3.test.mjs`, which recomputes every number below from this chapter, not
from the code.

1. **A complete sheet** (`a3-full`, owner `Priya Nair, operations`, date `2026-12-01`).
   - The sheet is at (20, 64, 820, 889). The strip is at (32, 76, 796, 32): `Owner: Priya Nair, operations` at (44, 97) and `Date: 2026-12-01`
     right-aligned at (816, 97). The columns start at `colTop = 64 + 12 + 32 + 12 = 120`.
   - Background holds two facts. `Customers have complained about late orders since September`: `Customers have complained about late orders`
     is `345.35` wide at size 13 (within 350) and with ` since` `389.55`, so `since September` is on a second line. Height
     `10 + (16 + 4) + 17 × 2 + 10 = 74`; it is at (42, 180, 370, 74), the badge `fact` (`estimate('fact', 10) + 10 = 44`) is centred at x = 52 + 22 = 74, the title lines
     are at y = 223 and 240. The second fact starts at y = 180 + 74 + 8 = 262 and is also 74 high. Background is `60 + 74 + 8 + 74 + 10 = 226` high.
   - Current starts at 120 + 226 + 16 = 362. Its measure, `Orders delivered late` with the note `Average of the last eight weeks` and the figures `Baseline 18
     percent`, is `10 + 20 + 17 + (4 + 14) + (6 + 14 + 4) + 10 = 99` high, so Current is `60 + 99 + 10 = 169`. Target starts at 547; its measure `18 -> 5 percent` is 81 high, so Target is 151.
     Analysis starts at 714; its entries are 92 (evidence with a note) and 57 high, so Analysis is `60 + 92 + 8 + 57 + 10 = 227`.
   - The left column ends at 714 + 227 = 941.
   - Countermeasures starts at 120 in the right column (x = 438). It holds two actions, so its header is 82 high and says `2 of 2 actions have an owner` at (448, 194).
     Each action (`Owner: Omar`, `Due: 2026-12-15`) is `10 + 20 + 17 + 18 + 18 + 10 = 93` high, so the section is `82 + 93 + 8 + 93 + 10 = 286`.
     Plan starts at 120 + 286 + 16 = 422 and is `82 + 93 + 10 = 185` high (`1 of 1 action has an owner`). Follow-up starts at 623 and is 151 high; the right column ends at 774.
   - The bottom of the sheet is `941 + 12 = 953` and its height `953 − 64 = 889`.
2. **A header with the owner and the date** (`a3-header`): the same strip, with the text as written. **No header** (`a3-no-header`): there is no strip, the columns start at
   `colTop = 76`, 44 higher, and the sheet is 44 lower.
3. **The four kinds** (`a3-kinds`): `fact`, `measure`, `action` and `evidence` badges; an entry with no kind has none and its title starts at `c = entry y + 10`; the note, the figures, the owner and the due date stand
   under the title in that order. The count is not drawn in Background even though it holds an action.
4. **Measures** (`a3-measure`): `12.5 -> 8 min`, `Baseline 18 percent`, `Target 5`.
5. **The warnings and errors** (`a3-target-warning`, `a3-analysis-warning`, `a3-owner-warning`, `a3-date-error`, `a3-number-error`): drawn as written. In `a3-owner-warning` the counts say `1 of 2 actions have an owner` in Countermeasures and `2 of 3 actions have an owner` in Plan.
   A target that is not a number is not drawn (the figures show the baseline alone).
6. **Empty sections** (`a3-empty`): a section with no entries, and a section no container names, show the dashed `None written` box at `(x + 10, y + 60, 370, 36)`.
7. **A container with no section** (`a3-no-section`): Plan is drawn empty, the container is listed under the sheet with `(no section set)`, and the entry it holds as
   `Run the new pick order for two weeks (no section)`; the first baseline is at y = bottom + 28.
8. **Two containers for one section** (`a3-duplicate`): the entry of the second Current container is stacked under the entries of the first. **An unknown section** (`a3-unknown`) and **an unplaced entry** (`a3-unplaced`) are listed under the sheet.
9. **Uneven heights** (`a3-uneven`): sections take their own heights, so the left column and the right column end at different heights and the sheet follows the taller.
10. **Long text** (`a3-long-titles`): every text wraps at 350 and each section grows with its content.
11. **A note** (`a3-note`): at x = 20 + 820 + 24 = 864, y = 64, 220 wide.
12. **The night theme** (`a3-dark`): the same places as the light picture; only colours follow the theme.

## Open points for the owner

1. **Words in other languages.** The section names and descriptions, the kind words, `Owner:`, `Due:`, `Date:`, `None written` and the owner count are fixed
   English words in the drawing. A reader's language is not yet applied to them. DDN has no general way to translate words drawn inside a picture (only the gantt chart's month
   names follow a `language` option, from a table of the standard); this is the same open point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the eight disciplines names and the why-tree captions.
2. **The title.** The sheet's title is the view's own title, drawn by the title band above the sheet; the header strip holds only the owner and the date.
3. **Long owner and date.** The owner and the date in the header strip are one line each and are not wrapped; a long owner can run into the date. Say if the strip should wrap.
4. **What the warnings do not claim.** A sheet with every section filled in is a complete record, not a correct analysis or an effective countermeasure.
5. **Order of entries.** The written order is the order of entries; there is no separate number to set.
6. **Not in this version:** automatic root-cause conclusions, the older six-section variants, sign-off or approval flow, images or charts stored inside a section, several sheets on one page, effectiveness scoring.
