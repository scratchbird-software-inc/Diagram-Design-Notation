# Rendering: tutorials

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`docTutorial` in `presentation/src/tutorial.ts`, with the cards, the counts and the order check in `profiles/src/tutorial.ts`) and the conformance cases whose names
begin `tutorial-`. It applies to the profile `doc.tutorial@1`, whose rules are in `standard/codex/TUTORIAL-RULES.md`. A tutorial is a **document structure**: the picture is a page of authored text, a header,
a caption, **step cards in the order of their order numbers**, a table of the steps at a glance, a check of the order numbers and two lists. **Nothing is run, published, graded, tracked or certified by the picture**:
the example states are text, the examples are shown and never run, and **a diagram reference is only text drawn as a chip: it is never opened, resolved or checked against another view**. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place on a card is written in the list of what is not counted.

## 1. The input

In a view of `doc.tutorial@1` (there are no view options):

- An element with the role `container` is a **tutorial**. The first container that is not listed by another container is the tutorial that is drawn; any other container is **not drawn** (it is written in the list of what is not counted, section 7). Its title is the title of the tutorial (`Untitled tutorial` when it has none), `x_tutorial.audience` is the audience line (drawn `For: ` and the text, `For: not written` when it has none) and the optional `x_tutorial.note` is drawn `Note: ` and the text.
- An element with the role `object` that the drawn tutorial lists as a member (**the first container that lists it holds it**) and whose `x_tutorial.kind` is `step` or is not written is a **learning step**. Its title is the step title (a step with no title is drawn `Step k`, k counting the steps from 1 in the order written). Its parts, all optional text or numbers on the step itself:
  `order` (a whole number from 1 to 999, written as a number or as a text of digits with no sign and no leading zero), `action`, `state`, `diagram` (one line of 1 to 120 characters), `outcome` and `note`. Texts are trimmed.
- A step outside the tutorial, an object inside a step, a step with a kind other than `step` and a second tutorial are **not counted** and are written in the list of what is not counted (section 7).
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values

**The order** of a step is read when it is a whole number from 1 to 999 (a number, or a text of digits with no sign, no leading zero and no space inside). Anything else (`abc`, `0`, `1.5`, `1000`, `03`) is **not read**: it is an error, the badge is `?` and the card says `order not read: ` and the text as written. A step with no order has the badge `?` too and is a draft warning.
**The order of the cards**: the steps whose order is read, by order number (steps with the same number in the order written), then the steps whose order is not read, in the order written.
**The orders written** are the read orders, sorted, each as many times as written. **A repeat** is a number written n >= 2 times: `order 3 twice` for 2, `order 3 5 times` for 5. **A gap** is a pair of consecutive different written numbers a < b with b > a + 1: `gap after a`, once for each pair. **The order check** is `Orders written: ` and the numbers separated by `, ` (`none` when there is no read order), then each repeat in increasing order, then each gap in increasing order, or the line `No order repeated, no gap` when there is neither a repeat nor a gap (and at least one number).
**n** is the number of counted steps, **d** the number of counted steps whose diagram is read (1 to 120 characters, no control character or line break), **m** the number of counted steps with no outcome text. **The caption** is `n steps, d with a diagram, m with no outcome` (`1 step`).

**Worked numbers** (case `tutorial-worked`). Five steps numbered 1 to 5; diagrams on steps 1, 3 and 4; no outcome on step 4. n = 5, d = 3, m = 1: the caption reads `5 steps, 3 with a diagram, 1 with no outcome`; the orders written are `1, 2, 3, 4, 5` and the order check adds `No order repeated, no gap`.
Gaps (case `tutorial-order-gap`): orders 1, 2, 5, 6, 9 are written; 5 - 2 = 3 and 9 - 6 = 3 are over 1 (`gap after 2`, `gap after 6`), 6 - 5 = 1 is not. Repeats (case `tutorial-order-twice`): 1, 2, 2, 3 give `order 2 twice` and the cards stand First step, Second step, Another second step, Third step (equal numbers in the order written).

## 4. The header and the caption

**The width of a card** is `CARD_W = max(560, 56 + 12 + 16 + W1, H1 + 16)` where `W1` is the widest word (`widest`) of any text of the counted steps (the title at 14, the action, the state, the outcome, the note and the order note at 12, the diagram at 11) and `H1` the widest word of the header lines (the title at 18, the audience line at 12, the note line at 11). All cards and the header have this width. **The text column** of a card starts 56 from its left and is `TW = CARD_W - 68` wide.
**The header** (only when there is a tutorial) is one item at `x = 32`, `y = 64`, `CARD_W` wide: the title wrapped at `CARD_W` in size 18 bold, lines 24 apart, the first baseline 18 below the top; then 4 further down the audience line (`For: ...`, size 12, wrapped at `CARD_W`, lines 15 apart, the first baseline 12 below its top); then, when there is a note, 4 further down the note line (`Note: ...`, size 11, wrapped at `CARD_W`, lines 14 apart, the first baseline 11 below its top). Its height is `24 x (title lines) + 4 + 15 x (audience lines)` and, with a note, `+ 4 + 14 x (note lines)`.
**The caption** stands 12 below the header (at `y = 64` when there is no header): a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down.

## 5. The cards

The first card starts 16 below the caption; every other card starts **14** below the one above (the length of the arrow between them). A card is one item `CARD_W` wide at `x = 32`, a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 8, 1 wide) whose text column is at `x0 = 32 + 56 = 88`. **The badge** is a circle of 32 (a rounded rectangle of radius 16; fill `#e0f2fe`, outline `#0284c7`, 1.5 wide) at 12 from the left and 10 from the top, with the order number (14 bold, in the ink, centred, baseline 21 below the top of the circle) or `?`.
Inside the column, from `cy = card top + 10`:

1. **The title** (14 bold, wrapped at `TW`, 18 between lines, the first baseline 14 below `cy`); then `cy` moves down `18 x lines + 4`.
2. **Blocks**, each a small heading (11 bold, `#64748b`, baseline 11 below `cy`, then `cy` moves down 14) and its content, followed by a gap of 6: `Do` with the action (12, wrapped at `TW`, 15 between lines, the first baseline 12 below `cy`; `not written` when there is no action); `Example state` with the state (only when written); `Order` with `order not read: ...` (only when the order is written and not read); `Diagram` with a **chip** (only when a diagram is written); `You should see` with the outcome box; `Note` with the note (only when written).
3. **The chip** is a rounded rectangle (fill `#e0f2fe`, outline `#0284c7`, radius 10, 1 wide; the outline is dashed `4 3` when the reference is not read) at `x0`, as wide as its widest line plus 16 and `10 + 14 x lines` high; its text (11, wrapped at `TW - 16`, lines 14 apart) starts 8 from its left, the first baseline `5 + 11` below its top. **It is a drawing of text: nothing is opened or resolved.**
4. **The outcome box** is a rounded rectangle `TW` wide (fill `#f0fdf4`, outline `#86efac`, radius 4, 1 wide), `12 + 15 x lines` high, the text (12, wrapped at `TW - 12`) 6 from its left, the first baseline `6 + 12` below its top. **With no outcome** the box is one line high (27), white with a dashed outline `4 3` in `#b45309` and the text `no outcome` in the same colour.

**The height of a card** is `max(52, cy - top)` where `cy` is the position after the last block (and its gap of 6). **The arrow** between two cards is an item 2 wide and 14 high at `x = 32 + 12 + 15 = 59`, starting at the bottom of the card above: a line (`#64748b`, 2 wide) down the middle of the badge column.

## 6. The table

When there is at least one card, **Steps at a glance** is drawn after a gap of **16** from the last card: a **heading** (15 bold, baseline 15 below its top, an item 19 high); the header row starts 21 below the top of the heading.

- **The columns** are `Order`, `Step`, `Diagram` and `Outcome`. The cell texts are in size 12 and the header texts in size 11 (bold). A column is `max(64, 12 + max(widest of its texts), min(240, 12 + max(whole of its texts)))` wide: as wide as its widest text up to 240, never narrower than its widest word, never narrower than 64. The table is as wide as its columns together. Cells are wrapped at the column width minus 12.
- **The cells of a row**: the badge (`?` when the order is not read), the step title, the diagram (`none`; the reference as written; `not read: ` and the reference when it is not read) and the outcome (`written` or `no outcome`).
- **The header row** is `max(24, 12 + 14 x (most lines in a header cell))` high. A header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide); its lines (11 bold) start 6 from the left, the first baseline `6 + 11` below the top of the row, 14 between lines.
- **A row** is `max(28, 12 + 15 x (most lines in a cell))` high; rows follow without a gap. A cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide); its lines (12) start 6 from the left, the first baseline `6 + 12` below the top of the row, 15 between lines. The heading, the header row and every row are separate items; a row is one item as wide as its table.

## 7. The lists

After the table, each of these lists that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. `wide = max(CARD_W, the table, whole(caption, 13) + 16, 360)`. A list is one item as wide as `wide`, `15 + 6 + (sum over the entries of 14 x lines + 2)` high.

| Heading | Entries, in the order written |
|---|---|
| Order check | the lines of section 3 (only when there is a tutorial) |
| How this was computed | two fixed sentences (only when there is a tutorial): `Counts of what is written: the steps are the objects inside the tutorial; a step has a diagram when its diagram text is one line of at most 120 characters, and no outcome when its outcome text is not written.` and `The cards stand in the order of their order numbers; a step with no readable number follows them, in the order written. Examples are shown, never run: nothing here is run, graded or tracked, and a diagram is only text, never opened.` |
| Not counted | what is written but not on a card: `step, kind task: not a step, not counted`; for a second tutorial `title, audience text, note text: a second tutorial, not drawn`; and, for a step outside every tutorial or inside a tutorial that is not drawn, `step, order 9, action ..., diagram ..., outcome ...: not inside a tutorial, not counted` (or `in a tutorial that is not drawn`), naming every part the author wrote (`order`, `action`, `state`, `diagram`, `outcome`, `note`) |

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. Colours

Fills and outlines are the ones named above. **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9`, `#f8fafc`, `#e0f2fe` and `#f0fdf4` are the surface colours of the theme and the text takes the ink of the theme, so every card, chip and cell stays readable (4.5 to 1 or more); the badge fill is a surface colour of the theme like the chip, so its number takes the ink of the theme too.

## 10. The worked example

Case `tutorial-worked` (caption `5 steps, 3 with a diagram, 1 with no outcome`; five cards, the fourth with no outcome).
**The width** is `CARD_W = 560` (no word is wider than 460). **The header** is at `y = 64`, 560 x 61 (`24 + 4 + 15 + 4 + 14`): `Your first board` with its baseline at 82, `For: People who have never used a board before` at 104 and `Note: Follow each step on your own board.` at 122. **The caption** is at `y = 137` (64 + 61 + 12), `351` wide (`whole(caption, 13) + 16`), its text at `x = 40`, baseline 156.
**The cards**: card 1 at `y = 181` (137 + 28 + 16), 193 high: the badge text `1` at (60, 212), the title `Open a blank board` at (88, 205), `Do` at 224, the action at 239, `Example state` at 259, the state at 274, `Diagram` at 294, the chip text `board-empty` at (96, 313) (the chip is 10 + 14 = 24 high), `You should see` at 338 and the outcome at (94, 359): the height is 10 (the top) + 22 (the title and its 4) + 35 (`Do`: 14 + 15 + 6) + 35 (`Example state`) + 44 (`Diagram`: 14 + 24 + 6) + 47 (`You should see`: 14 + 27 + 6) = **193**. Card 2 at `y = 388` (181 + 193 + 14), 149 high (no diagram); card 3 at 551, 193; card 4 at 758, 193, its outcome box dashed with `no outcome` at (94, 936); card 5 at 965, 114 high. The arrows are the items at `x = 59`, `y = 374, 537, 744, 951`, 2 x 14.
**Steps at a glance**: the heading at `y = 1095` (1079 + 16), the header row at 1116, 26 high; the columns are 64, 164, 181 and 95 wide (504); the rows at `y = 1142, 1170, 1198, 1226, 1254`, 28 high. **The lists**: `Order check` at `y = 1298` (1282 + 16), 53 high, with the lines `Orders written: 1, 2, 3, 4, 5` and `No order repeated, no gap`; `How this was computed` at `y = 1367`, 109 high.
The test `project/tests/sbn/verification/rendering-tutorial.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
