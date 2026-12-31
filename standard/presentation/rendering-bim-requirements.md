# Rendering: BIM information requirements

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`bimRequirements` in `bim-requirements.ts`, with the specifications, the facets, the results and the checks in `profiles/src/ids.ts`) and the conformance cases whose names
begin `ids-`. It applies to the profile `bim.requirements@1`, whose rules are in `standard/codex/BIM-REQUIREMENTS-RULES.md`. A set of information requirements shows **specifications** as blocks, each with the
**applicability facets** (which elements it is about) and the **requirement facets** (what must be said about them) as cards, and a **table of results** that someone else supplied, with the passed count.
The picture records what was written: **nothing is checked against a model, no IFC file is read and no IDS file is read or written**. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `bim.requirements@1` (it has no options of its own):

- An element with the role `container` is a **specification**; its title is its name. `x_ids.ifc_version` is one of `IFC2X3`, `IFC4`, `IFC4X3` (written exactly so), `x_ids.identifier` and `x_ids.description` are text and `x_ids.note` is listed in the notes (section 7). Specifications are taken **in the order written** and stand one under the other in that order.
  A specification with no title, one whose title is the same as an earlier one ignoring capital letters and extra white space, and every specification after the twentieth that is read are **not read**; they are written under the picture (section 7) with their note, their description and every element they hold.
- An element with the role `object` that a specification lists as a member (the first specification that lists it holds it) and whose `x_ids.kind` is `facet` is a **facet**: `x_ids.side` (`applicability` or `requirement`) and `x_ids.facet_type` (`entity`, `attribute`, `classification`, `property`, `material`, `partof`), both written exactly so, the **parameters** its type uses (section 4), on the requirement side `x_ids.cardinality` (`required`, `optional` or `prohibited`), an optional title and an optional `x_ids.note`.
  Facets are taken in the order written. A facet whose side or type is missing or is not one of the words is **not placed** and is written under the picture. After the twelfth facet of a side of one specification, the rest of that side are written under the picture.
- An element with the role `object` that no specification lists and whose `x_ids.kind` is `result` is a **result**: `x_ids.spec` (the title of a specification that is read, matched ignoring capital letters and extra white space), `x_ids.checker` (text), `x_ids.checked` and `x_ids.failed` (digits only: whole numbers, not negative), an optional title and an optional `x_ids.note`.
  A result whose `spec` is missing or is not a specification that is read, whose `checked` or `failed` is missing or is not read, or whose `failed` is more than `checked`, is **not drawn** and is written under the picture; so is every result after the sixtieth that would be drawn. Results are taken in the order written.
- A facet that no specification lists, a result that a specification lists, a specification inside a specification (it is read as a specification of its own, after the outer one), an object inside an object, an object with another kind and an object with no kind are **not read**; they are written under the picture (section 7).
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The counts

**The caption** is `s specifications, f facets, r results` (`1 specification`, `1 facet`, `1 result`): s the specifications read, f the cards drawn, r the rows of the results table.
**Passed** is `checked - failed` for each result row. It is the only derived number. Nothing is added over several results (two results for one specification are two rows, whatever models or checkers they are for), nothing is a percentage, and the picture says nothing about whether a requirement is sensible or a model is good. A result is **supplied, never computed**: the table is headed by the line `Result supplied; not checked here. Passed is checked minus failed.`

## 4. The blocks

The blocks stand one under the other, the first at `x = 32`, `y = 108` (the caption is 28 high and 16 above the first block); the next block starts 16 below the end of the one before.

- **The text of a card** has three parts: the **head** (12, bold): the type word (`Entity`, `Attribute`, `Classification`, `Property`, `Material`, `Part of`) and, on the requirement side, the cardinality in brackets: `Property (required)`; with no cardinality `Property (cardinality not written)`, with a word that is not read `Property (cardinality not read: mandatory)`; the **title** (12), when the facet has one; then one wrapped text for each **parameter** (11), `label: text`, in the order of the table below. The label is the key with a space for each underscore (`predefined type`, `property set`, `data type`). A required parameter that is not written is drawn with the text `not written`.
  | Type | Parameters in the order drawn (`*` required) |
  |---|---|
  | Entity | `name`*, `predefined_type` |
  | Attribute | `name`*, `value` |
  | Classification | `value`*, `system` |
  | Property | `property_set`*, `name`*, `value`, `data_type` |
  | Material | `value` |
  | Part of | `entity`*, `relation` |
  A parameter that the type does not use, and a cardinality on an applicability card, are not drawn on the card; they are written under the picture (section 7).
- **One width for every column of every block**: `colW = max(260, need)`, `need` being, over every card drawn, `18 + widest(its head, 12)`, `18 + widest(its title, 12)` and `18 + widest(each parameter text, 11)`, and `12 + max(widest('Applicability', 12), widest('Requirements', 12))`. So no word is ever split. `textW = colW - 18`.
  **One width for every block**: `blockW = max(36 + 2 x colW, 24 + the widest word of any title (13), meta line (11) or description (11))`.
- **The header** of a block holds the title wrapped at `blockW - 24` (13, bold, 17 between lines), under it, 4 below, the **meta line** `IFC version IFC4, identifier REQ-01` (11, wrapped at `blockW - 24`, 14 between lines; `IFC version not written` when there is none, the word followed by ` (not read)` when it is not one of the three; the identifier part only when one is written) and under that, 2 below, the **description** (11, 14 between lines), when there is one. Its height is `hh = 12 + 17 x (title lines) + 4 + 14 x (meta lines) + (2 + 14 x description lines when there is one)`. The block is a rounded box (radius 8, outline `#94a3b8`, 1.5 wide, fill `#f8fafc`) and the header a rounded box over its top (same outline, fill `#f1f5f9`); the first baseline of the title is 6 + 13 below the top, the first meta baseline `6 + 17 x (title lines) + 4 + 11` below it.
- **The columns** start `12` below the header: `yh = by + hh + 12`. The **left column** (Applicability) is at `x = bx + 12`, the **right column** (Requirements) at `x = bx + 24 + colW`, both `colW` wide. Each has a **heading** `22` high (a rounded box, radius 4, outline `#cbd5e1`, fill `#f1f5f9`; the word 12 bold, at 6 from the left, baseline 15 below its top). The cards start `8` below the heading: `yc = yh + 22 + 8`, one under the other, 8 apart, in the order written.
  **A card** is a rounded box (radius 4, outline `#cbd5e1`, 1.5 wide, fill `#ffffff`) with a **stripe**, a rectangle 6 wide from 1 below its top to 1 above its bottom at its left edge. Its height is `12 + 15 x (lines of the head and the title) + (4 + 14 x (lines of the parameters) when there are any)`; the text is at `x + 12` (wrapped at `textW`): the first baseline `6 + 12` below the top, 15 between lines, the first parameter baseline `11` below `6 + 15 x (lines of the head and the title) + 4` and 14 between lines.
  **Colours of the stripe**: applicability `#3b82f6`; required `#16a34a`; optional `#94a3b8`; prohibited `#dc2626`; a cardinality that is missing or not read `#94a3b8` with a dashed outline (`4 3`). The cardinality is **always also written as text**, so no meaning rests on a colour.
  A column with no card has the line `No facet written` (11, an item `14` high, at 6 from the left, baseline 11) in place of the cards. `body` is the height of the taller column (the cards plus 8 between them, or 14 for the line); `yEnd = yc + body`.
- **A specification with no result row** has the line `No result written for this specification` (11, bold) at `x = bx + 12`, `blockW - 24` wide, 14 high, starting `8` below `yEnd`; the block then ends `12` below that line. A specification that has a result ends `12` below `yEnd`. `bh` is the height of the block.
  The theme repairs white, the two palest greys and the ink; the stripes keep their own colours under every theme.

## 5. The results

**Under the last block**, 16 below it, stands the heading `Results` (15 bold, an item 19 high, baseline 15 below its top), and 21 below the heading's top the statement `Result supplied; not checked here. Passed is checked minus failed.` (11, an item 14 high, baseline 11). A view with no specification read and no result row draws neither.
The **table** starts 20 below the top of the statement and has the columns `Specification`, `Result`, `Checker`, `Checked`, `Failed`, `Passed`; a result with no title leaves its cell blank and a checker that is not written is drawn as `not written`. It is drawn only when there is at least one row.

- **Each column** is `max(64, 12 + max(widest(its heading, 11), widest(each cell, 12)), min(240, 12 + max(whole(its heading, 11), whole(each cell, 12))))` wide: as wide as its widest text, up to 240, and never narrower than its widest word. `tw` is the sum.
- **The heading row** is `hT = max(24, 12 + 14 x (the most lines of a heading wrapped at its width - 12, size 11))` high; each heading is at 6 from the left of its cell (11 bold, baselines `6 + 11` and 14 apart). Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (the most lines of a cell wrapped at its width - 12, size 12))` high; each cell's text is at 6 from the left (12, baseline `6 + 12`, 15 between lines); the cells are `#ffffff` with the outline `#cbd5e1`.

## 6. The items

The caption; for each block, in order: the block (with its header), then for each of the two columns the heading and its cards (or the line `No facet written`), then the line `No result written ...` when there is one; the heading `Results`; the statement; the heading row; each row; the notes; what is not drawn. Each is a separate item, so a program can find each by its bounds.

## 7. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: for each specification in order, its note `title: note`, then the notes of its facets in the order written, `title, Entity IFCWALL: note` (the type word, then the text of the first parameter drawn when there is one); then the notes of the results in the order written, `Walls, result Model v3: note` (the title of the specification, `result`, the title of the result when there is one).
- **Not drawn** (a list in the same form, the heading `Not drawn`): the lines below, in the order they are found, **first** for every object in the order written (`Kind not read: ...`, `No kind written: ...`, `Inside a specification, not read as a result: ...`, `Outside every specification, not read as a facet: ...`), then for each specification in order (a specification left out, `A specification with no title`, `Specification left out (same title as another): title`, `Specification beyond the 20 drawn, left out: title`, each followed by its note after a colon and `. Description: text` and one line `In the specification left out: ...` for each element it held; for each facet in order: `Facet not placed (side or type not read): ...`, `Parameter not used by a Entity facet, not drawn: system Uniclass 2015 (title)`, `Cardinality not drawn on an applicability facet: required (title, Entity)`, `Facet beyond the 12 drawn on the applicability side of title, not drawn: ...`), and last for each result in order (`Result left out: spec, title, checked 10, failed 11: note` and `Result beyond the 60 drawn, left out: ...`).
  Where an element is described, the description is its title, then `kind` and its kind, then each of `side`, `facet type`, the eight parameters, `cardinality`, `spec`, `checker`, `checked`, `failed` that is written (the label and the text), then `note` and the note, separated by commas; `Untitled` when nothing is written.
  `wide = max(blockW, tw, whole(caption, 13) + 16, 360)`.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. The worked example

Case `ids-worked`: two specifications. `Walls are classified` (IFC4, identifier `W-1`) with the applicability facet `Entity` (`name: IFCWALL`) and two requirement facets, `Classification (required)` (`value: EF_25`, `system: Uniclass 2015`) and `Property (required)` (`property set: Pset_WallCommon`, `name: FireRating`); `Doors have a name` (IFC4X3) with `Entity` (`name: IFCDOOR`) and `Attribute (required)` (`name: Name`). Two results for the walls: `Model v3` by `Solibri`, 148 checked, 12 failed, and `Model v2` by `Own script`, 140 checked, 31 failed. The caption is `2 specifications, 5 facets, 2 results` (`whole(caption, 13) + 16 = 301` wide).
**The numbers** (section 3): passed 148 - 12 = **136** and 140 - 31 = **109**; they are not added. The doors have no result, so their block says so.
**The sizes**: no word needs more than the minimum, so `colW = 260` and `blockW = 36 + 520 = 556`. Block 1 starts at `by = 108`; the title and the meta line are one line each, so `hh = 12 + 17 + 4 + 14 = 47`, `yh = 108 + 47 + 12 = 167` and `yc = 167 + 22 + 8 = 197`. The entity card has a head line and one parameter line, `12 + 15 + 4 + 14 = 45` high; the classification and property cards have a head line and two parameter lines, `12 + 15 + 4 + 28 = 59` high; so the right column is `59 + 8 + 59 = 126` and is the taller, `yEnd = 197 + 126 = 323`, and the block, which has a result, ends at `323 + 12 = 335` (`bh = 227`). The left column is at `x = 44`, the right at `x = 32 + 24 + 260 = 316`, and the second card of the right column at `y = 197 + 59 + 8 = 264`.
Block 2 starts at `by = 335 + 16 = 351`; `hh = 47`, `yh = 410`, `yc = 440`, both cards are 45 high, `yEnd = 485`; with no result the line `No result written for this specification` is an item at `y = 485 + 8 = 493`, and the block ends at `493 + 14 + 12 = 519` (`bh = 168`).
**The results**: the heading is at `y = 519 + 16 = 535`, the statement at `y = 556` (428 wide), the table at `y = 576`. The columns are `158` (`whole('Walls are classified', 12) = 146`, plus 12), `80` (`Model v3`), `92` (`Own script`), `71` (the heading `Checked`, `12 + 59`), `64` and `64`: `tw = 529`. The heading row is `hT = 12 + 14 = 26`, the two rows start at `602` and `630` and are 28 high each; the table ends at 658.
The test `project/tests/sbn/verification/rendering-bim-requirements.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
