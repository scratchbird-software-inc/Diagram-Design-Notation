# Rendering: topic maps

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`topicmap` in `presentation/src/topicmap.ts`, with the outline, the tables, the lists and the checks in `profiles/src/topicmap.ts`) and the conformance cases whose names
begin `topicmap-`. It applies to the profile `doc.topicmap@1`, whose rules are in `standard/codex/TOPICMAP-RULES.md`. A topic map shows **the composed outline of one root map**: the topics, the maps that include them and other maps in an order the author gave,
and the cross-references from topic to topic as chips, with the reuse of each topic counted. **It is a document structure only**: nothing is published, converted, graded, run or certified by the picture, a cross-reference is authored text (a title and a number in the outline,
never a link that is opened or resolved), and **the picture does not say DITA**. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the outline or in a table is written in a list under it.

## 1. The input

In a view of `doc.topicmap@1`:

- An element with the role `container` is a **map**; its title is the map (a map with no title is drawn `Map k`, k counting the maps from 1 in the order written). Its parts are `x_topicmap.id` (an id word) and `x_topicmap.note` (text); `x_topicmap.kind` is `map` or not written (a map with another kind is still a map).
- An element with the role `object` whose `x_topicmap.kind` is `topic` or is not written is a **topic**; its title is the topic (no title: `Topic k`, k counting the topics from 1 in the order written) and its parts are `id`, `body` and `note`. An object with another kind is **not counted** and is written under the lists (section 7).
- A connector with the relation role `assoc` is an **include** when its `x_topicmap.kind` is `include` and a **cross-reference** when it is `xref`; its parts are `order` (a whole number from 1 to 9999), `link` (the link text) and `note`. A connector with no kind, or with another kind, is not counted.
  An include is counted when it runs **from a map to a topic or a map** (the first include of each pair; a repeat is not counted); a cross-reference is counted when it runs **from a topic to a different topic**. What is not counted is written under the lists.
- **An id word** is one word of at most 40 letters, digits, points, hyphens and underscores, starting with a letter or a digit; it is drawn as written; an id that is not a word is drawn in the reuse table as `not read: text` and not on the rows. Ids are matched ignoring capital letters.
- **An order** is read from a number or a text of at most 4 digits, from 1 to 9999; anything else is not read.
- **The root** is the map whose id word is the view option `root` (ignoring capital letters). With no `root`, or a `root` that no map has, it is the first map, in the order written, that no other map includes (a map that includes itself does not count), and the first map when every map is included.
- **Limits**: only the first 30 maps and the first 120 topics are read; the others are written under Not counted.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The outline

The outline is built from the root by following the includes of each map **depth first**:

- **The includes of a map** are taken in the order of their `order`, smaller first; **equal orders in the order written**; an include whose order is missing or not read comes **after all the others**, in the order written.
- **Numbers**: the root has none; the includes of a map whose row has the number `p` are numbered `p.1`, `p.2`, ... (`1`, `2`, ... under the root).
- **A topic reached for the first time** is a **topic row** (title, id, body, `also in n maps`, chips). Reached again, it is a **reuse line**: `number title: reused, shown at where`, where `where` is the number of its topic row.
- **A map reached for the first time** is a **map row** (title, id), and its includes follow. A map reached again is a reuse line (its includes are not repeated). **A map that is already above on the same path** is a **cycle line**: `number title: a cycle, this map is already above on this path and is not followed`.
- **Levels**: a map whose number has 6 parts is drawn, and when it has any include its includes are not followed; a **limit line** `title is not expanded: the outline has at most 6 levels` stands under it, one level deeper than the map.
- **A chip** for each counted cross-reference that starts at a topic row, in the order written: the link text (`link text not written` when it is missing), a colon, the title of the target and, in brackets, `at ` and the number of the target's row, or `not in this map` when the target has no row.

**Uses** of a map or a topic is the number of different maps that include it; **n in `also in n maps`** is the uses minus 1, drawn only when it is at least 1 (the words are `also in 1 map` for 1).
**The cycles** are found in a second pass with no level limit: the root first, then every map in the order written, each map once, through the same ordered includes. An include to a map that is on the current path closes a cycle; the line is `A includes B includes A` (the maps of the path from the target on, then the target again), and `Loop includes Loop` for a map that includes itself.
**What the outline does not show in full** is written under Not in this outline (section 7).

**The tables.** *Order in each map*: for each map in the order written, one row for each of its includes in the order above (the map's title on the first row only, blank on the rows after it; a map with no include has one row with its title and blank cells): the cells are the map, the order as written back (`2`; `not written`; `not read: five`), the title of the included element and `topic` or `map`. *Reuse of topics*: one row for each topic in the order written: the topic, its id (`not written`, or `not read: two words`), the uses, and the titles of the maps that include it, joined by `, `, in the order the maps were written.
**The caption** is `t topics, m maps, i includes, x cross-references` (`1 topic`, `1 map`, `1 include`, `1 cross-reference`), counting what is counted.

## 4. The caption and the heading

**The caption** stands at `x = 32`, `y = 64`: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down.
When the view has a root map, **16 below the caption** stand the heading `Outline of title` (15 bold, baseline 15 below its top, an item 19 high and as wide as the text) and, starting 21 below the top of the heading, the sentence

> How this was computed: the outline follows the includes of the root map in the order of their order numbers, equal numbers in the order written. A topic is shown in full where it is first reached and later as a reuse line. "Also in n maps" counts the other maps that include it. Every number is a count.

at size 11, in the colour of the secondary text, wrapped at `wide` (section 5), 14 for each line, one item `wide` wide. The first row starts 8 below the end of the sentence.

## 5. The rows of the outline

**The width.** `wide = max(720, the caption, the heading, the widest word of the sentence, the widest table, the widest list entry, and for each row: its indent + 16 + the widest word of its title (size 13 for a root, map or topic row, 12 for the other lines; plus the width of the id and 8 when it has one), its indent + 16 + the widest word of its body, and its indent + 44 + the widest word of each chip)`. The widest list entry is the widest word of an entry plus 24, or the heading of the list. The **indent** of a row is `24 x its level` (the root is level 0, its includes level 1, and so on; a limit line is one level deeper than its map). A row is `wide - indent` wide and starts at `x = 32 + indent`. Rows follow each other with a gap of **4**.

**A root, map or topic row** is a rounded rectangle (radius 6, 1 wide, outline `#cbd5e1`; fill `#f1f5f9` for the root and a map, `#ffffff` for a topic), 8 of padding inside, with these parts from the top:

1. **The title**: `number title` (just the title for the root), 13 bold, wrapped at `row width - 16 - (the width of the id + 8, when there is an id)`; the first baseline is `8 + 13` below the top and the lines are 16 apart; the id (11, in the colour of the secondary text) is right aligned at 8 from the right edge on the first baseline.
2. **The body** (a topic row with a body): 12, wrapped at `row width - 16`, 15 between lines; it starts `2` below the end of the title lines (the first baseline is `2 + 12` below it).
3. **`also in n maps`** (when n is at least 1): 11, in the colour of the secondary text, baseline `2 + 11` below the end of what is above it; it takes `2 + 14`.
4. **The chips**, one under the other, each starting 4 below the end of what is above: a rounded rectangle (radius 9, 1 wide, outline `#3b82f6`, fill `#dbeafe`; `#1e3a5f` under a dark theme) starting 16 right of the padding, as wide as its text plus 12 (all the room, `row width - 32`, when the text wraps) and `8 + 14 x lines` high; the text is 11, wrapped at the chip width minus 12, 6 from the chip's left edge, the first baseline `4 + 11` below its top.

The height of the row is the end of the last part plus 8 (a row with a title of one line only is `8 + 16 + 8 = 32` high).
**A reuse line, a cycle line and a limit line** are a single rectangle with the text at size 12, wrapped at `row width - 16`, `12 + 15 x lines` high, first baseline `6 + 12` below the top, 8 from the left. A reuse line and a limit line are filled `#f8fafc` and outlined `#94a3b8` dashed `4 3`; a cycle line is filled `#fee2e2` (`#4a1d1d` under a dark theme) and outlined `#dc2626`.

## 6. The tables

Each table that has at least one row is drawn after the lists of cycles (section 7), each after a gap of **16** from the end of the one above (the first, if there is nothing above it, after a gap of 16 from the outline). A table is: a **heading** (15 bold, baseline 15 below its top, an item 19 high); the header row starts 21 below the top of the heading.

- **The columns**: the cell texts are in size 12 and the header texts in size 11 (bold). A column is `max(64, 12 + max(widest of its texts), min(240, 12 + max(whole of its texts)))` wide: as wide as its widest text up to 240, never narrower than its widest word, never narrower than 64. The table is as wide as its columns together. Cells are wrapped at the column width minus 12.
- **The header row** is `max(24, 12 + 14 x (most lines in a header cell))` high. A header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide); its lines (11 bold) start 6 from the left, the first baseline `6 + 11` below the top of the row, 14 between lines.
- **A row** is `max(28, 12 + 15 x (most lines in a cell))` high; rows follow without a gap. A cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide); its lines (12) start 6 from the left, the first baseline `6 + 12` below the top of the row, 15 between lines. The text is left aligned.
- The tables are, in order: **Order in each map** (columns `Map`, `Order`, `Included`, `Kind`) and **Reuse of topics** (`Topic`, `Id`, `Maps`, `Used in`). The heading, the header row and every row are separate items; a row is one item as wide as its table.

## 7. The lists

Each of these lists that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. A list is one item `wide` wide, `15 + 6 + (sum over the entries of 14 x lines + 2)` high. **Cycles** is drawn before the tables, the others after them, in this order:

| Heading | Entries, in the order written |
|---|---|
| Cycles | one line for each cycle found (section 3) |
| Not in this outline | `Map title (id): not reached from the root.` for each map with no row, then `Topic title (id): body Cross-references: link text to Target; link text to Target. Not reached from the root.` for each topic with no row in the order written (` (id)` only when the id is read; the body and the cross-references part only when written; the last sentence is `Not included by any map.` when no map includes the topic) |
| Notes | for each map and then each topic with a note: `title: note`; then `Include of Target in Map: note`; then `Cross-reference from Source to Target: note` |
| Not counted | what is written but not counted, each with everything the author wrote about it (`title, id x, body y, note z`, the parts in this order): an object with another kind (`..., kind chapter: not a topic, not counted`); a map or a topic beyond a limit (`...: beyond the limit of 30 maps, not read`, `of 120 topics`); a connector (`Connector from A to B, kind include, order 3, link text t, note n: ` and then `no kind, not counted`, `not an include or a cross-reference, not counted`, `not from a map to a topic or a map, not counted`, `written twice, the first is used`, `not from a topic to a topic, not counted`, `from a topic to itself, not counted`, or `an end is beyond the limit, not read`); and a counted include or cross-reference with a part that is read only on the other kind (`Include of B in A: link text t, read only on a cross-reference`; `Cross-reference from A to B: order 4, read only on an include`) |

**Everything the author wrote about a counted map or topic is drawn** in the outline, a table or a list; an order or an id that is not read is drawn as written, in the order table or the reuse table.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. Colours

Fills and outlines are the ones named above. **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9` and `#f8fafc` are the surface colours of the theme and the text takes the ink of the theme; the chip and the cycle line have a deep fill of their own (`#1e3a5f`, `#4a1d1d`) and the text on each is repaired against it (4.5 to 1 or more), so no row has a colour of its own to repair.

## 10. The worked example

Case `topicmap-worked` (caption `3 topics, 3 maps, 6 includes, 1 cross-reference`).
**The outline** (section 3): the root is Book. The includes of Book are Part one (1) and Part two (2); of Part one, Alpha (1) and Beta (2); of Part two, Alpha (1) and Gamma (2). The rows, in order: Book (root); `1 Part one`; `1.1 Alpha` with `also in 1 map` (Part two includes it too: uses 2); `1.2 Beta` with the chip `see also: Gamma (at 2.2)`; `2 Part two`; `2.1 Alpha: reused, shown at 1.1`; `2.2 Gamma`. Uses: Alpha 2, Beta 1, Gamma 1.
**The caption** is `whole(caption, 13) + 16 = 363 + 16 = 379` wide (the estimate of the 47 characters at size 13 is 362.9, rounded up to 363). **The heading** `Outline of Book` is at `y = 108` (64 + 28 + 16), 140 wide (`139.25` rounded up), and the sentence at `y = 129` (108 + 21): its widest word is far below 720, so `wide = 720`; the sentence breaks after `order numbers,` (698; adding `equal` would make 736, above 720), after `reuse line.` and at the end, so it is 3 lines, 42 high, and the first row starts at `y = 129 + 42 + 8 = 179`.
**The rows**: Book at `y = 179`, 720 x 32 (one line of title), the title at (40, 200) and the id `book` right aligned at x = 744 (`32 + 720 - 8`); `1 Part one` at `x = 56` (indent 24), `y = 215`, 696 wide, 32 high. `1.1 Alpha` at `x = 80`, `y = 251`, 672 wide: title line 16, body `2 + 15`, `also in 1 map` `2 + 14` give `8 + 16 + 17 + 16 + 8 = 65` high. `1.2 Beta` at `y = 320`: `8 + 16 + 17`, then the chip (4 + `8 + 14` = 26) and 8 give 75 high; the chip's text is at x = 110 (`80 + 8 + 16 + 6`), baseline `320 + 8 + 16 + 17 + 4 + 4 + 11 = 380`. `2 Part two` at `x = 56`, `y = 399`; the reuse line `2.1 Alpha: reused, shown at 1.1` at `x = 80`, `y = 435`, `12 + 15 = 27` high, text baseline 453 (`435 + 6 + 12`); `2.2 Gamma` at `y = 466`, `8 + 16 + 17 + 8 = 49` high. The outline ends at `y = 515` (the last gap of 4 is not kept).
**Order in each map**: the heading at `y = 531` (515 + 16), the header row at 552 (a heading of 19 and 2 more); the columns are `Map` 80 (`Part two`: `0.65 x 7 x 12 + 0.4 x 12 + 8 = 67.4`, 68, plus 12), `Order` 64, `Included` 80 and `Kind` 64, so the table is **288** wide; the header row is 26 high (12 + 14); the six rows are 28 high at `y = 578, 606, 634, 662, 690, 718`; the first row has `Book` at x = 38, `1` at 118, `Part one` at 182 and `map` at 262, baseline 596; the second row has a blank first cell (the map's title is on the first row only).
**Reuse of topics**: the heading at `y = 762` (746 + 16), the header row at 783, columns 64, 64, 64 and 149 (`Part one, Part two` is `137` wide, plus 12) so 341 wide; the rows at `y = 809, 837, 865` (Alpha, `alpha`, `2`, `Part one, Part two`). There is no cycle, nothing outside the outline, no note and nothing not counted, so there is no list.
The test `project/tests/ddn/verification/rendering-topicmap.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
