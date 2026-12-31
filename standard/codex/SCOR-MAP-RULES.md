# SCOR supply-chain mapping (`scor.map@1`)

Catalogue entry C151, "SCOR supply-chain mapping" (an **existing** entry: no new entry is added and nothing is renumbered; its `profiles` list now names `scor.map@1`). Use: "SCOR process mapping and measures; no supply-chain execution engine". Included: "SCOR DS high-level mapping of Orchestrate plus Plan, Order, Source, Transform, Fulfill and Return; links to organisation-owned sub-processes and measures". Excluded: "Bundling the full SCOR practice/benchmark corpus, universal performance formulas or SCOR certification".
`scor.map@1` draws **the high-level SCOR DS shape only**: **seven fixed process categories**, the **sub-processes** the author wrote in each (a name, an owner and a link text to the organisation's own process view) and the **measures** the author wrote in each (a name, a value, a unit and an optional target, **written side by side and never compared or judged**). The only derived values are the **counts** of each category and the caption. **No SCOR practice, no metrics catalogue, no benchmark data and no formula is included**, and **no SCOR certification is implied**. The seven category names are the only fixed words. The map is not an execution engine and it does not follow a link.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the seven categories, the arrows, the measures table, the notes and anything not drawn |
| `container` with `category` | A **category**: a box with its fixed label, its title when written and its counts |
| `object` written inside a category, with `kind` `process` (or no kind) | A **sub-process**: a chip with its name, its owner and its link text, inside the box of its category |
| `object` written inside a category, with `kind` `measure` | A **measure**: a row of the measures table (category, measure, value, target) |
| `note` | A note of the drawing. It stands to the right |

No role was added. A sub-process or a measure is held by its category the way every `container` holds what is written inside it; **they are in the order written**. A category inside a category, an object inside an object, and a sub-process or a measure that stands inside no category are errors.

## The arrangement (fixed)

The seven boxes are always drawn, in this arrangement, whatever is written: **Orchestrate** as a band across the top; **Plan** as a band under it; then the chain **Order, Source, Transform, Fulfill** from left to right (four blocks of one width, with an arrow from each block to the next); then **Return** as a band under the chain with an arrow that runs back (right to left) along the chain. A category that is not written is drawn as a white box that says `not written`.
**Choice recorded here (the narrower reading):** there is **one measures table** for the whole map, under the map, rather than a table in each category; its first column names the category.

## Settings

There is **no view option**. On a category (`metadata.x_scor`): `category` (one of the seven fixed words `orchestrate`, `plan`, `order`, `source`, `transform`, `fulfill`, `return`; capital letters do not matter), `kind` (`category`, optional) and `note` (text, listed in the Notes). The `title` of the category element is optional text: it is drawn under the fixed label, unless it is the label again (ignoring capital letters).
On a sub-process: `kind` (`process`, optional inside a category), `owner` (text), `link` (text: a pointer to the organisation's own process view; **it is drawn as written and never followed, opened or checked**), `note`. The `title` is its name.
On a measure: `kind` (`measure`, required), `value` (a number), `unit` (text, optional, drawn after the value and after the target), `target` (a number, optional) and `note`. The `title` is its name.
A number is written with an optional minus, digits and an optional decimal part. A value that was written on the wrong kind of element (a `value`, `unit` or `target` on a sub-process; an `owner` or `link` on a measure) is **not drawn in its place**, is a warning (`SBN-SCOR-PROCESS` or `SBN-SCOR-MEASURE`) and is written under the picture.
**Names are matched ignoring capital letters and extra spaces** (for the repeated-name warning). A category is written **at most once**.

## The derived values (the only ones)

- **The counts of a category**: the number of sub-processes and the number of measures read in it, drawn in its header as `p sub-processes, m measures` (`1 sub-process`, `1 measure`). A category that is not written says `not written`.
- **The caption**: `c categories used, s sub-processes, m measures` (`1 category used`, `1 sub-process`, `1 measure`). A category is **used** when it holds at least one sub-process or one measure that is read; s and m count what is read, over all categories.
- **A number** (value or target) is written rounded to two decimals, a half rounded up, without trailing zeros (`98.456` is `98.46`, `7.0` is `7`).

**Worked numbers** (case `scor-worked`): Plan holds the sub-process Demand plan; Order holds Receive orders; Source holds Buy stocked items, Receive goods and the measure Supplier lead time (value 12, unit days, target 10); Fulfill holds the measure Delivered on the promised day (value 93.456, unit %, target 95). Four categories are used, there are four sub-processes and two measures: **`4 categories used, 4 sub-processes, 2 measures`**. The header of Source says `2 sub-processes, 1 measure`; that of Fulfill `0 sub-processes, 1 measure`; that of Orchestrate `not written`. The lead time reads `12 days` beside `10 days`, and `93.456` is written `93.46 %`: nothing says that 12 is more than 10 or that 93.46 is under 95.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-SCOR-CATEGORY` | error | a category word that is not one of the seven; a category written twice (the second is left out with all it holds) |
| `SBN-SCOR-CATEGORY` | draft warning, review error | a category with no category word (it is left out with all it holds) |
| `SBN-SCOR-PROCESS` | draft warning, review error | a sub-process with no name |
| `SBN-SCOR-PROCESS` | warning | a `value`, `unit` or `target` written on a sub-process (not read there; written under the picture) |
| `SBN-SCOR-MEASURE` | error | a `value` or a `target` that is not a number |
| `SBN-SCOR-MEASURE` | draft warning, review error | a measure with no name; a measure with no value |
| `SBN-SCOR-MEASURE` | warning | an `owner` or `link` written on a measure (not read there; written under the picture) |
| `SBN-SCOR-KIND` | error | a kind on a category other than `category`; a kind on an object inside a category other than `process` or `measure` |
| `SBN-SCOR-OUTSIDE` | error | a sub-process or a measure inside no category; a category inside a category; an object inside an object |
| `SBN-SCOR-DUPLICATE` | warning | two sub-processes, or two measures, with the same name ignoring capital letters in one category (both are drawn) |
| `SBN-SCOR-EMPTY` | warning | no category at all; a category with no sub-process and no measure |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about a value, a target, the number of sub-processes or the shape of the map.

## Not in version 1

SCOR practices, the SCOR metrics catalogue, benchmark data and performance formulas (nothing is bundled); comparing a value with its target, a difference, a percentage of target or any colouring of a measure; levels below the sub-process (no level 3 and no process elements, no flows between sub-processes); following, opening or checking a link; several views or the other SCOR editions; a claim of SCOR certification or conformance.

The picture and its arithmetic are in `standard/presentation/rendering-scor-map.md`.
