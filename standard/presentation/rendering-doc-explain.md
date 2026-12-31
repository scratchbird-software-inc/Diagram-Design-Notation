# Rendering: explanation

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`docExplain` in `doc-explain.ts`, with the sections, the evidence, the links, the counts and the checks in `profiles/src/explain.ts`) and the conformance cases whose names
begin `explain-`. It applies to the profile `doc.explain@1`, whose rules are in `standard/codex/DOC-EXPLAIN-RULES.md`. An explanation shows **a question, its concepts, its rationales and its alternatives as titled blocks in the order written**,
the **evidence** linked to each rationale or alternative as chips beside it, an **evidence map** (claims by evidence) and plain **checks** of what is linked. Its header says what it is for: **Explanation: why, not how**.
**This is a document structure only.** Nothing is run, proved, graded, published or certified by the picture; it states what is linked, not whether it is true. A diagram named in an evidence item is **authored text drawn as a chip**: it is never resolved,
opened or run. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `doc.explain@1` (it has no options of its own):

- An element with the role `object` that is **not written inside another element** and whose `x_explain.kind` is one of `question`, `concept`, `rationale`, `alternative`, `evidence` (lower case, written exactly so) is **read**. An element with another kind, with no kind, and an element written inside another element are **not read**; each is written under the picture (section 7).
- The **question** is the first element with the kind `question` (in the order written); its title is the question and the optional `x_explain.text` is a line of context. A question with no title, and every later question, are not read. With no question the header says `No question written`.
- A **section** is an element with the kind `concept`, `rationale` or `alternative` and a title (the heading); `x_explain.text` is its text (`text not written` when it is not written). A section with no title is not read. Sections are taken **in the order written**. A rationale or an alternative is a **claim**; a concept is not.
- An **evidence item** is an element with the kind `evidence`: its title is the statement, `x_explain.id` the id (`no id`), `x_explain.source` the source and the optional `x_explain.diagram` the name of a diagram. Evidence items are taken in the order written and **every one that is read is drawn**, whatever is wrong with it (`no statement`, `source not written`).
- **The limits**: the first 30 elements with a section kind and the first 20 evidence items are read; the others are not read and are written under the picture with their text.
- A **link** is a connect with the relation role `assoc`. It is **read** when `x_explain.kind` is `supports` or is not written, it starts at an evidence item that is read, it ends at a rationale or an alternative that is read, and no earlier link joins the same pair. Links are taken in the order written. A link that is not read is drawn nowhere and is written under the picture.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the header.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The counts

All are counts of what is read.

| Value | Is |
|---|---|
| s, the sections | the concepts, rationales and alternatives that are read (the question is not counted) |
| e, the evidence items | the evidence items that are read |
| l, the links | the links that are read |
| the links of a claim | the number of links read that end at it (the last column of the map) |
| the claims of an evidence item | the number of links read that start at it (the last row of the map) |
| the total of the map | l (the sum of the last column and of the last row) |
| no evidence linked | the claims with no link read, in the order written |
| linked to no claim | the evidence items with no link read, in the order written |

**The caption** is `s sections, e evidence items, l links` (`1 section`, `1 evidence item`, `1 link`). Counts are whole numbers written in digits. Nothing is compared, ranked or judged: a claim with no evidence linked is **said** so, it is not marked as wrong.

## 4. The header, the blocks and the chips

- **One width for every block**: `blockW = max(440, need)`, `need` being, over every section read, `30 + max(widest(title, 13), widest(text, 12), whole(kind word, 11) + 12, widest('No evidence linked', 11))`. `textW = blockW - 30`. **One width for every chip**: `chipW = max(260, need)`, over every evidence item read, `need = 24 + max(widest(id, 12), widest(statement, 12), widest(source line, 11), 12 + widest(diagram line, 11) when a diagram is written)`.
- **The page width** is `pageW = max(blockW + 24 + chipW when at least one claim has a link read, otherwise blockW; 24 + widest(question, 16); 24 + widest(question text, 12) when it is written)`.
- **The header** is a rounded box (radius 6, outline `#94a3b8`, 1 wide, fill `#f8fafc`) at `x = 32`, `y = 64`, `pageW` wide and `hh = 8 + 15 + 4 + 21 x (lines of the question) + (2 + 15 x (lines of the question text) when it is written) + 4 + 14 + 8` high. Its texts are at `x = 44`: the fixed words `Explanation: why, not how` (12, bold, baseline 8 + 12 below the top), the question (16, bold, wrapped at `pageW - 24`, the first baseline `8 + 15 + 4 + 16` below the top, 21 between lines; `No question written` in the same size, not bold, when there is none), the question text (12, wrapped at `pageW - 24`, baselines `12` below each 15-high line, after a gap of 2) and the caption (11, after a gap of 4, baseline 11 below).
- **A block** stands at `x = 32`, `blockW` wide. The first block starts `16` below the header and each next block `16` below the one above. A block is a rounded box (radius 6, outline `#cbd5e1`, 1.5 wide, fill `#ffffff`) with a **stripe**, a rectangle 6 wide from 1 below its top to 1 above its bottom at its left edge, in the outline colour of its kind.
  **Colours of the kind** (fill of the label, outline of the label and the stripe): `concept` `#dbeafe`, `#3b82f6`; `rationale` `#dcfce7`, `#16a34a`; `alternative` `#fef3c7`, `#d97706`. The kind is **always also written as a word**, so no meaning rests on a colour. **Under a theme marked dark** the theme repairs white, the two palest greys and the ink; the fills no theme repairs take their deep form: `concept` `#1e3a5f`, `rationale` `#1a3d2b`, `alternative` `#4a3410` (outlines unchanged), the heavy cells of the map `#16233a` instead of `#e2e8f0`, the cells of a link `#1e3a5f` instead of `#dbeafe`.
  The **kind label** is a rounded box (radius 8, 1 wide) 16 high and `whole(kind word, 11) + 12` wide at `x + 18`, 6 below the top, with the word (`Concept`, `Rationale`, `Alternative`; 11, bold) at 6 from its left and its baseline 12 below the top of the box. The **heading** (13, bold, wrapped at `textW`) starts `6 + 16 + 4 = 26` below the top: baselines `13` below each 17-high line, at `x + 18`. The **text** (12, wrapped at `textW`) follows the heading after a gap of 4, 15 per line, baselines 12 below each line. A claim with no link read has the words `No evidence linked` (11, bold) after a gap of 4, baseline 11 below it.
  The height the text needs is `bh = 6 + 16 + 4 + 17 x (lines of the heading) + 4 + 15 x (lines of the text) + (4 + 14 when the words No evidence linked are drawn) + 8`; the block is drawn `rowH` high, the larger of `bh` and the height of the chips beside it.
- **The chips of a block** stand at `x = 32 + blockW + 24`, `chipW` wide, one for each link read that ends at the block, in the order the links are written, from the top of the block, 8 apart. An evidence item linked to several claims is drawn as a chip beside each. A chip is a rounded box (radius 6, outline `#94a3b8`, 1.5 wide, fill `#f1f5f9`). Its texts are at `x + 12`: the id (12, bold, `no id` when it is not written), the statement (12, `no statement`), each wrapped at `chipW - 24` with 15 per line, the first baseline `6 + 12` below the top; then after a gap of 2 the source line (`Source: ` and the source, 11, `source not written`), 14 per line; then, when a diagram is written, after a gap of 4, a **diagram chip**: a rounded box (radius 4, outline `#cbd5e1`, 1 wide, fill `#ffffff`, dashed `4 3` to say it is only text) at `x + 12`, `chipW - 24` wide and `8 + 14 x lines` high, with `Diagram: ` and the name (11, wrapped at `chipW - 36`) at `x + 18`, the first baseline `4 + 11` below its top. A chip is `h = 6 + 15 x (lines of the id and the statement) + 2 + 14 x (lines of the source) + (4 + 8 + 14 x lines of the diagram when it is written) + 6` high.

## 5. The evidence linked to no claim

When an evidence item has no link read, it is drawn after the last block, in the order written: a heading `Evidence linked to no claim` (13, bold, baseline 13 below its top, 15 high) `16` below the last block, then, 6 below it, the chips one under the other at `x = 32`, `chipW` wide, 8 apart, in the form of section 4.

## 6. The evidence map

It is drawn when at least one claim is read. It stands at `x = 32`, `yT = (the bottom of the last block or chip) + 24`. The heading `Evidence map: claims by evidence` (13, bold, 15 high) is followed, 6 below it, by the table.

- **The columns** are `Claim`, then one for each evidence item read (its id, `no id` when it is not written), in the order written, then `Linked`. **The name column** is `nameW = max(200, 12 + max(widest(each row name, 12), widest('Claim', 11)))`. **One width for every other column**: `nw = max(56, 12 + max(widest(each heading, 11), whole('linked', 11), whole(each number, 12)))`. `tw = nameW + nw x (the number of other columns)`.
- **The heading row** is `hT = max(24, 12 + 14 x (the most lines of a heading wrapped at nw - 12, size 11))` high; each heading is centred (11, bold, baselines `6 + 11` and 14 apart); the cell `Claim` is at 6 from the left. Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (lines of the row name wrapped at nameW - 12, size 12))` high, one for each claim in the order written and then the row `Claims`. The row name is the kind word, `: ` and the heading of the claim (`Rationale: Pages arrive sooner`); it is 12, semi-bold, at 6 from the left, baseline `6 + 12`, 15 between lines. A cell is `linked` (11, bold, centred, baseline `height / 2 + 4`) with the fill `#dbeafe` and the outline `#3b82f6` when the evidence item is linked to the claim, and empty (fill `#ffffff`, outline `#cbd5e1`) when it is not. The last column holds the number of links of the claim and the last row the number of claims of each evidence item and then the total (12, centred, baseline `height / 2 + 4`; the last column bold). The cells of the last row are bold with the fill `#e2e8f0`, the outline `#94a3b8` and 1.5 wide.

## 7. The checks, how it was computed, the notes and what is not drawn

Each is a heading (15, bold, baseline 15 below its top) with its lines (11, `12` from the left, wrapped at `wide - 24`, 14 between lines, 2 more between one line and the next), after a gap of 16. `wide = max(pageW, tw, chipW when an evidence item is linked to no claim)`. The four stand in this order; a list with no line is not drawn.

- **Checks**, three lines: `Claims with no evidence linked: n` followed by ` (` and the headings of those claims joined by `; ` and `)` when n is not 0; `Evidence linked to no claim: m` and in the same way the ids; and the fixed line `These checks state what is linked, not whether it is true.`
- **How this was computed**, one line: `A link is an assoc written from an evidence item to the rationale or alternative it supports. The counts are counts of the sections, the evidence items and those links that are written. Nothing is run, proved, graded or published; a diagram named in an evidence item is text only and is not opened.`
- **Notes**, one line for each note in this order: the notes of the elements read in the order written, `heading: note` (for the question `Question: note`, for an evidence item `id: note`), then for each link read with a title or a note `Link from to: title: note` (the title and the note joined by a colon; one of them alone when only one is written).
- **Not drawn**, in the order they are found: for an element that is read, the fields its kind does not use (`Not used by a question, heading: id: Q-1; source: S; diagram: d.sbnd`, `Not used by a concept, heading: source: A book`, `Not used by an evidence item, id: text: Stray text`); for an element that is not read, its text and note and then, in square brackets, its `id`, `source` and `diagram` when written; an element inside another element (`Inside another element, not read: title: text and note`), an element with no kind (`No kind written: title: ...`), another kind (`title (kind written: summary): ...`), a question that is not read (`A question with no title: ...`, `Second question, not read: title: ...`), a section with no title (`A concept with no title: ...`), the elements past the limits (`Past the limit of 30 sections, not read: ...`, `Past the limit of 20 evidence items, not read: id statement (source: ...) (diagram: ...): note`), and the links left out (`Link left out (why): from to to`, the why being one of `kind refutes`, `written from the claim to the evidence`, `it does not start at an evidence item`, `it does not end at a rationale or an alternative`, `a concept`, `an end that is not read`, `an end past the limit`, `written twice`, with the note of the link after a colon).

## 8. The items, and the notes of the drawing

The header, then each block followed by its chips, the heading of the evidence linked to no claim and its chips, the heading of the map, its heading row, each of its rows, then the checks, how it was computed, the notes and what is not drawn are separate items, so a program can find each by its bounds.
A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. The worked example

Case `explain-worked`: the question `Why do we review code?`, one concept (What a review is), two rationales (Mistakes are found early, Knowledge spreads), one alternative (Test everything instead), three evidence items (E1, E2, E3 with a diagram) and four links: E1 to the first rationale, E1 and E2 to the second, E3 to the alternative.
**The counts** (section 3): the caption is `4 sections, 3 evidence items, 4 links`; the first rationale has 1 link, the second 2, the alternative 1; E1 has 2 claims, E2 1, E3 1; the total is **4**; no claim is without evidence and no evidence item is linked to no claim.
**The sizes**: every word fits, so `blockW = 440` and `chipW = 260`; the claims have links, so `pageW = 440 + 24 + 260 = 724`; the question is one line, so `hh = 8 + 15 + 4 + 21 + 4 + 14 + 8 = 74` and the header ends at `64 + 74 = 138`.
**The rows**: the concept starts at `138 + 16 = 154` and needs `6 + 16 + 4 + 17 + 4 + 15 + 8 = 70`. The first rationale starts at `154 + 70 + 16 = 240`; its chip E1 is `6 + 15 x 3 + 2 + 14 + 6 = 73` high (the statement takes two lines), and the block needs 70, so the row is **73**. The second rationale starts at `240 + 73 + 16 = 329`; its two chips are `73 + 8 + 73 = 154` high, so the row is **154** (the block, 70, is shorter). The alternative starts at `329 + 154 + 16 = 499`; its chip E3 has a diagram (`6 + 15 x 2 + 2 + 14 + (4 + 8 + 14) + 6 = 84`), so the row is **84** and the blocks end at `499 + 84 = 583`.
**The map**: `yT = 583 + 24 = 607`; the heading row starts at `607 + 15 + 6 = 628`. `nameW = 200`; the widest heading word is `Linked` (11), `49`, so `nw = 12 + 49 = 61` and `tw = 200 + 4 x 61 = 444`; `hT = 12 + 14 = 26`. The rows start at `654` and are `42`, `42`, `42` (each name takes two lines) and `28` (`Claims`): `654`, `696`, `738`, `780`; the map ends at `808`. The cells of the second row read `linked`, `linked`, empty, `2`; the last row reads `2`, `1`, `1`, `4`.
**The text under the map**: Checks at `808 + 16 = 824`, `15 + 6 + 3 x 16 = 69` high; How this was computed at `824 + 69 + 16 = 909`, three lines, `15 + 6 + 3 x 14 + 2 = 65` high.
The test `project/tests/sbn/verification/rendering-explain.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
