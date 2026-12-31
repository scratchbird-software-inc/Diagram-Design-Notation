# Rendering: returns and circular flows

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`circularReturns` in `presentation/src/circular-returns.ts`, with the tables, the lists and the checks in `profiles/src/circular-returns.ts`) and the conformance cases whose names
begin `returns-`. It applies to the profile `circular.returns@1`, whose rules are in `standard/codex/CIRCULAR-RETURNS-RULES.md`. A returns record shows **a loop-shaped flow** of five fixed stages
(**Product returned, Return reason, Assessment, Disposition, Recovery**), **tables of counts and quantities** by reason and by disposition, and the **recovery evidence** the author wrote. The picture records what was written and
counts and adds it **one unit at a time**: it decides no credit or refund, certifies no material, assesses no life cycle and scores no circularity. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in a table is written in a list under it.

## 1. The input

In a view of `circular.returns@1` (there are no view options):

- An element with the role `container` is a **reason**; its title is the reason as the author words it (a reason with no title is drawn `Reason k`, k counting the reasons from 1 in the order written) and the optional `x_returns.note` is listed in the notes (section 6). Reasons are taken in the order written.
- An element with the role `object` that a reason lists as a member (**the first reason that lists it holds it**) and whose `x_returns.kind` is `product` or is not written is a **product returned**, counted in that reason. Its title is the product (a product with no title is drawn `Product k`, k counting the counted products from 1 in the order written, reason by reason). The products of a reason are taken in the order written. Its parts, all optional text or numbers on the product itself:
  `quantity` (a number, not negative, with at most 9 digits before the decimal point and at most 3 after it; written as a number or as a text such as `8.5`), `unit` (text), `assessment` (text), `disposition` (one of `resell`, `repair`, `refurbish`, `remanufacture`, `recycle`, `dispose`),
  `recovered` (a number of the form of `quantity`), `recovered_unit` (text), `evidence` (text) and `note` (text). Texts are trimmed. **Names, units and disposition words are matched ignoring capital letters and extra white space**; two units are **the same unit** when their text, trimmed and with every run of white space made one space, is the same in lower case. The unit is drawn **as first written**.
- A product outside every reason, an object inside a product, an object with a kind other than `product` and a reason inside a reason are **not counted** (a reason inside a reason is still drawn as a reason); the first three are written under the tables (section 6).
- An element with the role `note` is a **note of the drawing** (section 7).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values

**A quantity is read as whole thousandths**: the digits before the point followed by the three digits after it (a missing digit is a 0): `8.5` is 8500, `0.125` is 125, `30` is 30000. Anything else (a minus sign, a letter, more than 3 decimals, more than 9 digits before the point, an exponent) is **not read**. Quantities are added as whole numbers, so the sums are exact (`0.1 + 0.2` is `0.3`).
A quantity is written back without trailing zeros: `8500` is `8.5`, `30000` is `30`, `0` is `0`.

**Which products add to a quantity**: a counted product with a quantity that is read **and** a unit. Its quantity is added in **its own unit** only: units are never converted, and no total across units exists. **The units** of the record are the units of those products in the order they are first written.
**A share** is `floor((200 x part + total) / (2 x total))` on the thousandths, a whole percent with a half rounded up, where `part` is the sum of one row in one unit and `total` the sum of the **whole table in the same unit** (for the table by reason, every counted product that adds to a quantity; for the table by disposition, those that also have a valid disposition). It is drawn `p% of T unit` (`50% of 100 pcs`, T written as a quantity) and **`n/a` when the total is 0**. The shares of one unit need not add to 100.

| Table | Rows |
|---|---|
| Products returned | one row for each counted product |
| By reason | for each reason in the order written: its count of returns, and one line for each unit among its products that add to a quantity |
| By disposition | for each of the six words **that is used by a counted product**, in the order `resell`, `repair`, `refurbish`, `remanufacture`, `recycle`, `dispose`: the count of products with that word, and one line for each unit |

**A row of the table of products** has four cells: the product; its reason; the quantity (`30 pcs`; `not written` when absent; `not read: lots` when it is not read, written as the author wrote it; `30, no unit` when there is no unit); the disposition (the word, lower case; `not written`; `not read: give-away`).
**A group of the other two tables** has the title and the count on its first line and `quantity unit` and the share on every line; a group with no quantity has one line with the title and the count only; the title and the count are blank on the lines after the first.
**p** is the number of counted products, **r** the number of reasons and **d** the number of different valid disposition words used. **The caption** is `p products, r reasons, d dispositions` (`1 product`, `1 reason`, `1 disposition`).

**Worked numbers** (case `returns-worked`). Five products: Kettle 30 pcs, repair, in Faulty; Toaster 20 pcs, recycle, in Faulty; Cotton jacket 12 pcs, resell, in Wrong size; Fabric offcuts 8.5 kg, recycle, in Wrong size; Blender 38 pcs, resell, in Changed mind.
**The units** are `pcs` and `kg`. Pieces total 30 + 20 + 12 + 38 = **100**; kilograms **8.5**. The caption is `5 products, 3 reasons, 3 dispositions`.
**By reason**: Faulty has 2 returns and 30 + 20 = 50 pcs, share `floor((200 x 50000 + 100000) / 200000)` = **50**; Wrong size has 2 returns, 12 pcs (**12**%) and 8.5 kg (`floor((200 x 8500 + 8500) / 17000)` = **100**%); Changed mind has 1 return and 38 pcs (**38**%).
**By disposition** (only the words used, in the fixed order): resell 2 returns and 12 + 38 = 50 pcs (**50**%); repair 1 return and 30 pcs (**30**%); recycle 2 returns, Toaster 20 pcs (**20**%) and Fabric offcuts 8.5 kg (**100**%).
Rounding (case `returns-rounding`): of 3 boxes, 1 is 33.3 and gives **33**% (`floor((200 x 1 + 3) / 6)`) and 2 gives **67**% (`floor(403 / 6)`); of 8 crates, 1 is 12.5 and gives **13**% (`floor((200 + 8) / 16)`) and 7 is 87.5 and gives **88**% (`floor(1408 / 16)`); 13 + 88 is 101, which is not a defect.
Decimals (case `returns-decimals`): 0.1 kg + 0.2 kg is **0.3 kg** (100 + 200 thousandths); the record's total is 0.1 + 0.2 + 0.125 + 1.5 = 1.925 kg and 0.3 is `floor((200 x 300 + 1925) / 3850)` = **16**%.

## 4. The caption and the loop

**The caption** stands at `x = 32`, `y = 64`: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down.
**The five stage boxes** are in a row at `y0 = 64 + 28 + 16 = 108`, each 52 high and `SW = max(120, 24 + max(whole(title, 13), whole(count line, 12)))` wide, the same width for all five, over the five titles and count lines; box k starts at `x = 32 + k x (SW + 36)`.
A box is a rounded rectangle (fill `#f1f5f9`, outline `#94a3b8`, radius 8, 1.5 wide) with its title centred (13 bold, baseline `y0 + 22`) and its count line centred (12, baseline `y0 + 40`). The five boxes, in order, read:

| Box | Title | Count line |
|---|---|---|
| 0 | Product returned | `p products` (`1 product`) |
| 1 | Return reason | `r reasons` (`1 reason`) |
| 2 | Assessment | the number of counted products with an assessment text, then ` assessed` |
| 3 | Disposition | `d dispositions` (`1 disposition`) |
| 4 | Recovery | the number of counted products with an evidence text, then ` with evidence` |

**The four arrows** join box k to box k + 1 at the mid-height `y0 + 26`: a line (colour `#64748b`, 2 wide) from the right edge of box k to 10 before the left edge of box k + 1, and a filled arrowhead (same colour) with its tip at that left edge and its base 10 back, 10 wide (5 each side). Each arrow is an item `36` wide and `10` high at `y = y0 + 21`.
**The return arrow** is dashed (`6 4`, same colour and width): from the bottom middle of box 4 (`y0 + 52`) down 28, along to the x of the middle of box 0, and up to 10 below the bottom of box 0, with an arrowhead pointing up whose tip is at `y0 + 52` (10 high, 10 wide). The text `next cycle` (12, 80% opacity) is centred between the two middle x values with its baseline `6` above the horizontal line. Its item starts 5 left of the middle of box 0, at `y0 + 52`, and is `(x of the middle of box 4) - (x of the middle of box 0) + 10` wide and 28 high.
The loop ends at `y0 + 52 + 28 = y0 + 80`.

## 5. The tables

Each table that has at least one row is drawn; the next one starts after a gap of **16** from the end of the one above (and the first after a gap of 16 from the loop). A table is: a **heading** (15 bold, baseline 15 below its top, an item 19 high); the header row starts 21 below the top of the heading.

- **The columns**: the cell texts are in size 12 and the header texts in size 11 (bold). A column is `max(64, 12 + max(widest of its texts), min(240, 12 + max(whole of its texts)))` wide: as wide as its widest text up to 240, never narrower than its widest word, never narrower than 64. The table is as wide as its columns together. Cells are wrapped at the column width minus 12.
- **The header row** is `max(24, 12 + 14 x (most lines in a header cell))` high. A header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide); its lines (11 bold) start 6 from the left, the first baseline `6 + 11` below the top of the row, 14 between lines.
- **A row** is `max(28, 12 + 15 x (most lines in a cell))` high; rows follow without a gap. A cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide); its lines (12) start 6 from the left, the first baseline `6 + 12` below the top of the row, 15 between lines. The text is left aligned and is never centred or aligned by its decimal point.
- The tables are, in order: **Products returned** (columns `Product`, `Reason`, `Quantity`, `Disposition`), **By reason** (`Reason`, `Returns`, `Quantity`, `Share`) and **By disposition** (`Disposition`, `Returns`, `Quantity`, `Share`). The heading, the header row and every row are separate items; a row is one item as wide as its table.

## 6. The lists

After the tables, each of these lists that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. `wide = max(5 x SW + 4 x 36, the widest table, whole(caption, 13) + 16, 360)`. A list is one item as wide as `wide`, `15 + 6 + (sum over the entries of 14 x lines + 2)` high.

| Heading | Entries, in the order written |
|---|---|
| Assessment | `product: assessment` for each counted product that has an assessment text |
| Recovery evidence | `product: ` and then, joined by `. `: `20 pcs recovered` (the recovered quantity written back, then its unit; `recovered not read: most pcs` when the number is not read; `recovered unit pcs, no quantity` when there is only a unit) and `Evidence: text` |
| Notes | for each reason in order: `reason: note`, then `product: note` for each product of that reason that has a note |
| Not counted | what is written but not counted: `product, kind service: not a product, not counted`; and, for a product outside every reason or an object inside a product, `product, quantity 4, unit pcs, ...: not inside a reason, not counted`, naming every part the author wrote (`quantity`, `unit`, `disposition`, `assessment`, `recovered`, `recovered unit`, `evidence`, `note`) |

**Everything the author wrote about a counted product is drawn** in a table or in the lists; a quantity or a disposition that is not read is drawn as written in the table of products, a recovered quantity that is not read in the recovery evidence.

## 7. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 8. Colours

Fills and outlines are the ones named above. **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9` and `#f8fafc` are the surface colours of the theme and the text takes the ink of the theme, so every cell stays readable (4.5 to 1 or more); there is no other fill, so no cell has a colour of its own to repair.

## 9. The worked example

Case `returns-worked` (caption `5 products, 3 reasons, 3 dispositions`).
**The caption** is `whole(caption, 13) + 16 = 305` wide. **The boxes**: the widest text is the title `Product returned` (`15 x 0.65 x 13 + 0.4 x 13 + 8 = 139.95`, 140), so `SW = 24 + 140 = 164` (it is above the minimum 120) and the boxes start at `x = 32, 232, 432, 632, 832`, all at `y = 108`, each 164 x 52; the titles are centred at `x = 114, 314, 514, 714, 914` with baselines 130 and 148 (the count lines `5 products`, `3 reasons`, `1 assessed`, `3 dispositions`, `1 with evidence`).
The arrows are the items at `x = 196, 396, 596, 796`, `y = 129`, 36 x 10; the return arrow is the item at `x = 109`, `y = 160`, 810 x 28, with `next cycle` centred at `x = 514`, baseline 182. The loop ends at `y = 188`.
**Products returned**: the heading is at `y = 204` (188 + 16) and the header row at `y = 225` (a heading of 19 and 2 more); the columns are `Product` 124 (the widest word is under it; the widest text `Fabric offcuts` is `8.6 x 12 + 8 = 111.2`, 112, plus 12), `Reason` 108 (`Changed mind`), `Quantity` 75 and `Disposition` 91, so the table is **398** wide; the header row is 26 high (12 + 14), the five rows 28 high at `y = 251, 279, 307, 335, 363`; the row of Kettle has `Kettle` at `x = 38`, baseline 269, `Faulty` at 162, `30 pcs` at 270 and `repair` at 345.
**By reason**: the heading at `y = 407` (391 + 16), the header row at 428, columns 108, 71, 75 and 124 (`50% of 100 pcs` is the widest text) so 378 wide; rows at `y = 454` (Faulty: `2` at `x = 146`, `50 pcs` at 217, `50% of 100 pcs` at 292), 482 (Wrong size, `12 pcs`), **510** (the second line of Wrong size, with no title and no count: `8.5 kg` and `100% of 8.5 kg`) and 538 (Changed mind).
**By disposition**: the heading at `y = 582`, the header row at 603, rows at 629 (resell), 657 (repair), 685 (recycle, `20 pcs`) and 713 (`8.5 kg`); the table is 361 wide.
**The lists**: `wide = max(5 x 164 + 4 x 36 = 964, 398, 305, 360) = 964`. Assessment is at `y = 757` (741 + 16), 37 high (`15 + 6 + 14 + 2`), with the line `Kettle: Element failed after two months` at `x = 44`, baseline 789; Recovery evidence at `y = 810` with the line `Kettle: 20 pcs recovered. Evidence: Repair log R-17`. There are no notes and nothing to say is not counted.
The test `project/tests/sbn/verification/rendering-circular-returns.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
