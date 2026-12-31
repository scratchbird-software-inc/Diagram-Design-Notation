# Rendering: organisation change analysis

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`orgChange` in `org-change.ts`, with the groups, the counts and the checks in `profiles/src/orgchange.ts`) and the conformance cases whose names
begin `orgchange-`. It applies to the profile `org.change@1`, whose rules are in `standard/codex/ORG-CHANGE-RULES.md`. An organisation change analysis shows **one change** (the title of the view), the **groups** it affects with the **impacts** on each,
the **concerns** people raised, the **interventions** with their status and the concerns each addresses, the **outcomes** with the numbers before and after, and the **counts**.
The picture records what was written and counts it: it **scores nothing, ranks nothing, decides no success and prescribes no method**. Every value is the author's and the picture says so. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `org.change@1` (it has no options of its own):

- The **title of the view** is the change. It is drawn as `Change: ` and the title, or `Change: not written` when the view has no title.
- An element with the role `object` and `x_orgchange.kind` `group`, `impact`, `concern`, `intervention` or `outcome` is read as that kind, **in the order written**; its title is its text. An element with no kind and an element with another kind are **not read**; they are written under the picture (section 8). A field that the kind does not use is not drawn in a table and is written under the picture.
- A **group** needs a title. A group whose title is the same as an earlier one ignoring capital letters and extra white space, and a group with no title, are **not read** (section 8).
- An **impact** needs a title (its text) and `x_orgchange.group`, the title of a group that is read (matched ignoring capital letters and extra white space). An impact with no text, with no group or with a group that is not read is **not drawn** and is written under the picture. Impacts stand in the row of their group, in the order written.
- A **concern** needs a title; `x_orgchange.raised_by` is text (`not written` is drawn when it is missing). An **intervention** needs a title; `x_orgchange.owner` and `x_orgchange.due` are text, drawn as written (`not written` when missing) and never read as dates; `x_orgchange.status` is one of `planned`, `in-progress`, `done`, `dropped` (lower case, written exactly so). The intervention is **counted** (section 3) when its status is one of the four words; it is always drawn.
- An **outcome** needs a title; `x_orgchange.measure` and `x_orgchange.unit` are text (`not written` when missing); `x_orgchange.before` and `x_orgchange.after` are numbers: an optional minus sign, digits and an optional decimal part. A number that is not written is drawn as `not written`; one that is written and not a number is drawn as written followed by ` (not read)`.
- An `assoc` connector whose `x_orgchange.kind` is `addresses` (or not written) and that goes **from a read intervention to a read concern** is a **link**; there is one link for each pair of an intervention and a concern, the first written is kept. Any other connector (another kind, the other direction, an end that is not read, a pair already linked) is **not drawn** and is written under the picture. Connectors are taken in the order written; the interventions of a concern are in the order of its links.
- An element with the role `note` is a **note of the drawing** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values

| Value | Is |
|---|---|
| Impacts of a group | the number of impacts drawn in its row; the last row of the first table is the sum |
| Interventions of a concern | the number of links that end at it (the `Count` of its row) |
| Concerns of an intervention | the number of links that start at it (the `Concerns addressed` of its row) |
| Counts by status | the number of **counted** interventions with each of the four status words, and their total |
| Difference | for an outcome whose before and after are both numbers, `after - before`, written as below |
| Concerns with no linked intervention | the concerns that no drawn link ends at, in the order written; the number is written `n of c`, c being the concerns drawn |

A **number** is written rounded to two decimals, a half rounded up (`floor(x x 100 + 0.5 + 0.000000001) / 100`), without trailing zeros: `71`, `6.5`, `1234567.89`, `-5`. A **difference** is `after - before` of the numbers as the author wrote them (not of the rounded ones), written the same way, with a `+` in front when it is above zero: `+7`, `-1.25`, `0` (a difference that rounds to zero is `0`, never `-0`), `+0.2` for 0.1 to 0.3. The unit is the one written for the outcome and is not compared or converted. An outcome with a number that is not read has no difference: its cell reads `no difference`.
A dropped intervention that is linked still counts as linked. The picture states the concerns with no linked intervention as a fact and says it is not a verdict; it does not call them neglected, open or at risk, and no colour is used for them.
**The caption** is `g groups, i impacts, c concerns, v interventions, o outcomes` (`1 group`, `1 impact`, `1 concern`, `1 intervention`, `1 outcome`): the groups, impacts, concerns, interventions and outcomes that are drawn. The arithmetic is done with ordinary double-precision numbers; only the written values are specified, so two programs agree on them.

## 4. The blocks, from the top

From `y = 64`, one under the other:

- **The heading**: `Change: ` and the change, wrapped at `wide` (section 5), size 16 bold, 21 between lines; the first baseline is 16 below the top. Its height is 21 per line. It is `x = 32`, `wide` wide.
- **The caption strip**, 8 below the heading: a rounded box (radius 6, outline `#94a3b8`, 1 wide, fill `#f8fafc`), 28 high and `whole(caption, 13) + 16` wide, with the caption (13, semi-bold) at 8 from the left, the baseline 19 below the top.
- **The author's line**, 6 below the strip: `All values are the author's. The counts and the differences are worked out from them; nothing is scored.` (11, `#64748b`), wrapped at `wide`, 14 between lines, the first baseline 11 below its top.
- **The tables**, each after a gap of 16, in this order, **a table with no rows is not drawn**: groups, concerns, interventions, outcomes, counts. The counts table (and the lines under it) is drawn when there is a concern or an intervention.

## 5. The tables

Each table has a **title** (13 bold, a box 15 high, the baseline 13 below the top) and, 6 below it, a **heading row** and its rows.

| Table | Title | Columns (minimum widths) | A row |
|---|---|---|---|
| groups | `Affected groups and impacts` | `Group` 180, `Impacts` 520, `Count` 60 | one for each group: the title (bold); its impacts, each as `- ` and the text, one under the other (`no impact written` for none); the number of impacts. Then the row `All groups` (heavy) with the total of the impacts |
| concerns | `Concerns and the interventions that address them` | `Concern` 240, `Raised by` 120, `Interventions linked` 340, `Count` 60 | the title (bold); raised by; each linked intervention as `title (status)` (`(status not read)` when its status is not read), or `none linked`; the number linked |
| interventions | `Interventions` | `Intervention` 250, `Owner` 130, `Due` 110, `Status` 110, `Concerns addressed` 160 | the title (bold); owner; due; the status word in a cell with the colour of its status (below); the number of concerns it is linked to |
| outcomes | `Outcomes` | `Outcome` 190, `Measure` 190, `Unit` 80, `Before` 90, `After` 90, `After minus before` 120 | the title (bold); measure; unit; the two numbers; the difference (bold) |
| counts | `Counts` | (empty) 160, `planned`, `in-progress`, `done`, `dropped`, `Total` each 120 | one heavy row `Interventions` with the four counts and the total (bold) |

- **The width of a column** is its minimum, or `12 + widest` of what it holds if that is more (the heading at size 11, every text of every row at size 12), the same in every row. `tw` is the sum of the widths of a table and `wide = max(760, every tw, whole(caption, 13) + 16)`.
- **The heading row** is `max(24, 12 + 14 x (the most lines of a heading wrapped at width - 12, size 11))` high; the headings are bold (11), the first column's at 6 from the left, the others centred, the baselines `6 + 11` below the top and 14 apart. Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (the most lines of its cells))` high; each text is wrapped at the width of its column minus 12 (size 12, 15 between lines). A text in a left-aligned column stands at 6 from the left, the first baseline `6 + 12` below the top; a text in a centred column (the number columns, `Status`) is centred, the baseline of line k of n at `height / 2 + 4 + 15 x (k - (n - 1) / 2)`. The title cells (first column) are semi-bold; a bold cell in a centred column, and every cell of a heavy row, is bold. Cells have the fill `#ffffff`, the outline `#cbd5e1`, radius 4, 1 wide. A **heavy** row has the fill `#e2e8f0`, the outline `#94a3b8`, 1.5 wide, and bold text.
- **The status cell** has the colours of the status (fill, outline, 1.5 wide): `planned` `#e2e8f0`, `#94a3b8`; `in-progress` `#dbeafe`, `#3b82f6`; `done` `#dcfce7`, `#16a34a`; `dropped` `#ede9fe`, `#7c3aed`. A status that is not read has the fill `#ffffff`, the outline `#94a3b8` dashed (`4 3`) and the text `x (not read)` (or `not written`). **The status is always also written as text**, so no meaning rests on a colour. **Under a theme marked dark** the theme repairs white, the two palest greys and the ink; the fills no theme repairs take their deep form: `planned` `#16233a`, `in-progress` `#1e3a5f`, `done` `#1a3d2b`, `dropped` `#2e1f5b` (outlines unchanged), every heavy cell `#16233a` instead of `#e2e8f0`, and the grey text `#93a8c1` instead of `#64748b`.
- **After the outcomes table**, 8 below the last row: `The difference is after minus before, in the unit written. It is a plain difference of the two numbers the author wrote, not a verdict.` (11, `#64748b`, wrapped at `wide`, 14 between lines).
- **After the counts table**, 8 below the last row: `Concerns with no linked intervention: n of c` followed by ` (` the titles joined by `; ` and `)` when n is not 0 (12 bold, wrapped at `wide`, 15 between lines, the first baseline 12 below the top); 4 below that: `This is a fact about what was written, not a verdict. A concern may have none linked because it is not acted on, or because nothing is written yet.` (11, grey, wrapped at `wide`).

## 6. The items

The heading, the caption strip, the author's line, then for each table drawn its title, its heading row, each of its rows, and the lines under it (the note under the outcomes; the fact and the line under it under the counts), then the notes and the list of what is not drawn, are separate items, in this order, so a program can find each by its bounds.

## 7. What is not drawn nor counted

There is no layout choice: nothing is moved to avoid overlap and nothing is routed, because the tables are the whole picture. A concern is not drawn as a node and a link is not drawn as a line: it is written in the row of the concern and in the count of the intervention.

## 8. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: the note of each group (`title: note`), then of each impact drawn, then of each concern, intervention and outcome, each kind in the order written, then for each link drawn with a note `Link from intervention to concern: note`.
- **Not drawn** (a list in the same form, the heading `Not drawn`): the lines the rules name, in the order they are found: an element with no kind (`No kind written: title (fields)`) or another kind (`title (kind written: x, fields)`); a field the kind does not use (`title: field value (not used by a kind)`); a group, concern, intervention or outcome with no text (`A concern with no text: note`); a group left out (`Group left out (same title as another): title: note`); an impact that stands in no group (`Impact under no group (group not written): text` or `(not a group: x)`); an intervention that is not counted (`Not counted (status not written): title`, `Not counted (status not read: x): title`); a link left out (`Link not drawn: intervention to concern: note`, with `an element that is not read` for an end that is not read).
  `wide` is as in section 5.

## 9. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 10. The worked example

Case `orgchange-worked` (title `Moving customer support: the worked example`): two groups, Support agents (impacts `New ticket screen`, `One shared inbox`) and Team leads (`New Monday report`); four concerns (`Old tickets searchable?` by Support agents, `No time to train` by Team leads, `Slower answers at first` by Customers, `Refunds may get lost` by Billing team); four interventions, `Move old tickets` (done), `Training sessions` (in-progress), `Temporary agents` (dropped) and `Keep the refund address` (planned); links `Move old tickets` to the first concern, `Training sessions` to the second and the third, `Temporary agents` to the second; and two outcomes, `Answered within an hour` (71 to 78 percent) and `Wait on the phone` (6.5 to 5.25 minutes).
**The values** (section 3): impacts 2, 1 and the total **3**; concerns with 1, 2, 1 and 0 interventions linked; interventions address 1, 2, 1 and 0 concerns; counts planned 1, in-progress 1, done 1, dropped 1, total **4**; differences `78 - 71 = ` **+7** and `5.25 - 6.5 = ` **-1.25**; one concern with no linked intervention, written `Concerns with no linked intervention: 1 of 4 (Refunds may get lost)`. The caption is `2 groups, 3 impacts, 4 concerns, 4 interventions, 2 outcomes`, `whole(caption, 13) + 16 = 479` wide.
**The widths**: no word is wider than its column, so every table has its minimum widths and `wide = 760`.
**The blocks**: the heading is one line (`y = 64`, 21 high); the strip is at `y = 64 + 21 + 8 = 93`; the author's line at `93 + 28 + 6 = 127` (one line, 14 high, ends at 141).
**The groups table**: title at `141 + 16 = 157`, heading row at `157 + 15 + 6 = 178`, 26 high (`12 + 14`); the rows start at 204: Support agents has two impact lines, `12 + 15 x 2 = 42` (204 to 246); Team leads 28 (246 to 274); `All groups` 28 (274 to 302), with the count 3.
**The concerns table**: title at `302 + 16 = 318`, heading row at 339, rows at 365 (42: `Support agents` wraps to two lines in the 120 wide column), 407 (42: two interventions), 449 (28), 477 (28); it ends at 505.
**The interventions table**: title at 521, heading row at 542, rows at 568 (28), 596 (28), 624 (42: `after the launch` wraps), 666 (42: `end of March` wraps); it ends at 708.
**The outcomes table**: title at 724, heading row at 745, 40 high (`After minus before` wraps to two lines: `12 + 28`), rows at 785 (42: the measure wraps) and 827 (28); it ends at 855; the note under it starts at `855 + 8 = 863`.
**The counts table**: the note under the outcomes is wrapped at 760 into two lines, 28 high, so it ends at `863 + 28 = 891`; the title is at `891 + 16 = 907`, the heading row at 928 (26 high; the first heading is empty), the row at 954 (28 high, ends at 982); the fact line at `982 + 8 = 990` (one line, 15 high) and the line under it at `1005 + 4 = 1009`.
The test `project/tests/sbn/verification/rendering-orgchange.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
