# Returns and circular flows (`circular.returns@1`)

Catalogue entry C154, "Returns and circular flows" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contract is VW03 (process and flow), the one the entry lists. Use: "Returns and circular-flow records; external operations remain external". Included: "Returns/circular-process records linking products, return reasons, assessment, disposition and recovery evidence". Excluded: "Automated credit/refund decisions, material certification or full lifecycle assessment".
`circular.returns@1` draws **a loop-shaped flow** of five fixed stages (**Product returned, Return reason, Assessment, Disposition, Recovery**), **tables of counts and quantities** per reason and per disposition, and the **recovery evidence** the author wrote. It records **what the author wrote** and counts and adds it **one unit at a time**. It is **not a returns system**: it decides no credit and no refund, certifies no material, assesses no life cycle and **scores no circularity**. External operations stay external.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the loop, the three tables, the lists and anything not counted |
| `container` with `kind` `reason` | A **reason** for a return: a group of rows of the table of products and a row (or rows) of the table by reason |
| `object` with `kind` `product`, written **inside a reason** | A **product returned** (one record of a return): a row of the table of products, and counted in its reason and in its disposition |
| `note` | A note of the drawing. It stands to the right |

No role was added. A product is held by its reason the way every `container` holds what is written inside it (the first reason that lists it holds it); **the products of a reason and the reasons are in the order written**. A reason has one title (the reason as the author words it, for example "Faulty") and an optional `note`.
A product has a title (the product returned, as the author words it) and these optional parts, all written on the product itself (`metadata.x_returns`):

| Part | Meaning |
|---|---|
| `kind` | `product` (optional inside a reason) |
| `quantity` | how much came back: a number, **not negative**, written with at most 9 digits before the decimal point and at most 3 after it (`30`, `8.5`, `0.125`; a number or a text of that form) |
| `unit` | the unit of the quantity: text (`pcs`, `kg`, `pairs`) |
| `assessment` | what the assessment step found: text |
| `disposition` | one of the six fixed words `resell`, `repair`, `refurbish`, `remanufacture`, `recycle`, `dispose` |
| `recovered` | the recovery evidence, quantity: a number of the same form as `quantity` |
| `recovered_unit` | the unit of the recovered quantity: text (it may differ from `unit`; nothing is converted) |
| `evidence` | the recovery evidence, text (a receipt, a log, a photograph described in words) |
| `note` | a note about the product |

**There are no view options in version 1.** The five stages are fixed in the picture: they are the shape of the loop, not data, and the author cannot add, remove or rename one.
**Names, units and the disposition words are matched ignoring capital letters and extra spaces.** A unit is **the same unit** as another when its text, trimmed, with each run of white space made one space and in lower case, is the same (`kg`, `KG` and ` kg ` are one unit). The unit is drawn **as first written**. `kg` and `kilogram` are two units: **nothing is converted**.

## What is derived

Only these. Nothing else is computed from what was written.

| Value | Rule |
|---|---|
| p, products | the number of products **inside a reason** whose kind is `product` or not written |
| r, reasons | the number of reasons written (a reason with another kind is an error but is still counted) |
| d, dispositions | the number of **different** valid disposition words used by the counted products (0 to 6) |
| Returns per reason, per disposition | the number of counted products in that reason, or with that disposition |
| Quantity per reason, per disposition, **in each unit** | the sum of the `quantity` of the counted products in that reason (or with that disposition) **that have a valid quantity and a unit and that unit**; one line for each unit used in that row |
| Share | the quantity of a row **in one unit** divided by the total of **the same unit** over the table, as a whole percent, **a half rounded up**, by whole-number arithmetic: `floor((200 x part + total) / (2 x total))` on the quantities taken as whole thousandths. The text is `p% of T unit` (`50% of 100 pcs`). When that total is 0 the share is `n/a` |
| Assessed, with evidence | the number of counted products with an `assessment` text, and with an `evidence` text (the numbers in the stage boxes) |

The total of a share is **the total of that table** for the unit: for the table by reason it is the quantity of the unit over **all counted products that have a valid quantity and unit**; for the table by disposition it is the same over **the counted products that have a valid disposition** (so a product with no disposition is in the total of the first table and not of the second, and each share says its own total). Quantities are added **exactly**: they are read as whole thousandths and added as whole numbers, so `0.1 + 0.2` is `0.3` and a share never depends on floating-point rounding.
**The shares of one unit in a table need not add up to 100**, because each is rounded by itself. **No total across units is ever drawn**, no unit is converted and no ratio between quantities of different units is formed.
**The caption** reads `p products, r reasons, d dispositions` (`1 product`, `1 reason`, `1 disposition`).

**Worked numbers** (case `returns-worked`). Five products: Kettle 30 pcs, repair, in Faulty; Toaster 20 pcs, recycle, in Faulty; Cotton jacket 12 pcs, resell, in Wrong size; Fabric offcuts 8.5 kg, recycle, in Wrong size; Blender 38 pcs, resell, in Changed mind.
Totals: pieces 30 + 20 + 12 + 38 = **100**, kilograms **8.5**. The caption is `5 products, 3 reasons, 3 dispositions`.
**By reason**: Faulty 2 returns and 50 pcs, **50%** of 100 pcs; Wrong size 2 returns, 12 pcs (**12%** of 100 pcs) and 8.5 kg (**100%** of 8.5 kg); Changed mind 1 return and 38 pcs (**38%** of 100 pcs).
**By disposition** (in the fixed order, only the words used): resell 2 returns and 50 pcs (**50%**); repair 1 return and 30 pcs (**30%**); recycle 2 returns, 20 pcs (**20%**) and 8.5 kg (**100%**).
Rounding (case `returns-rounding`): of 3 boxes, 1 is 33.3 and gives **33%**, and 2 is 66.7 and gives **67%**; of 8 crates, 1 is 12.5 and gives **13%** (a half rounded up) and 7 is 87.5 and gives **88%**; 13 + 88 is 101, which is not a defect. Decimals (case `returns-decimals`): 0.1 kg + 0.2 kg is **0.3 kg**; with 0.125 kg and 1.5 kg the total is 1.925 kg and 0.3 is 15.58 and gives **16%**.

## The tables and lists

- **Products returned**: one row for each counted product, in the order written, reason by reason: the product, its reason, its quantity with its unit (`30 pcs`; `not written`; `not read: lots`; `30, no unit` when the unit is missing) and its disposition (the word; `not written`; `not read: give-away`).
- **By reason**: for each reason in the order written the count of returns and, for each unit used in it (units in the order they were first written among the counted products), a line with the quantity and the share. A reason with no quantity has one line with the count only. **By disposition**: the same for each disposition word used, in the fixed order of the six words.
- **Assessment**: a line `product: assessment` for each counted product that has one. **Recovery evidence**: a line `product: 20 pcs recovered. Evidence: text` for each counted product that has any of the three recovery parts; a recovered quantity that is not read is drawn as written. **Notes**: the note of each reason followed by the notes of its products.
- **Not counted**: everything written that is not in the tables: a product outside every reason, an object inside a product, a product with another kind, each with everything the author wrote about it.
- **The picture draws every authored text**; a text with no place elsewhere is in one of these lists.

## The diagnostics

Prefix `SBN-RETURNS-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges a return, a reason, a quantity or a disposition.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `SBN-RETURNS-KIND` | a reason with a kind other than `reason`; a product with a kind other than `product` (not counted) | | |
| `SBN-RETURNS-REASON` | | | a reason with no title |
| `SBN-RETURNS-PRODUCT` | | | a product with no title |
| `SBN-RETURNS-QUANTITY` | a quantity that is not a number, is negative or has more than 9 digits before or 3 after the point | a quantity of 0 | no quantity; a valid quantity with no unit |
| `SBN-RETURNS-DISPOSITION` | a word that is not one of the six | | no disposition |
| `SBN-RETURNS-RECOVERY` | a recovered quantity that is not a number of the same form | | a recovered quantity with no `recovered_unit`; a recovered quantity with no `evidence` text; a `recovered_unit` with no recovered quantity |
| `SBN-RETURNS-DUPLICATE` | | two reasons with one title; one product title twice in one reason (ignoring capital letters and extra spaces; both are counted) | |
| `SBN-RETURNS-OUTSIDE` | a product outside every reason; a reason inside a reason; an object inside a product | | |
| `SBN-RETURNS-EMPTY` | | no reason at all; a reason with no product | |

There is **no diagnostic** about the number of returns, the size of a quantity, a recovered quantity larger or smaller than the quantity returned, a disposition that seems unlikely for a reason, or the units used.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: credit or refund decisions and amounts; any rule that routes a product to a disposition; material or product certification; life-cycle assessment, carbon or cost accounting; a **circularity score**, a recovery rate, a ratio of recovered to returned quantity or any other derived judgement; conversion between units (including `kg` and `kilogram`); totals across units; several assessments or several dispositions for one product (split it into products); time, dates and status of a return; a stage that the author can add, rename or remove; links to external systems (warehouse, refund, certification). External operations remain external.
