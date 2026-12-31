# OLAP cube and measure model (`olap.cube@1`)

Catalogue entry C161, "OLAP cube and measure model" (new, added after C160; cloned field for field from C160 "Multi-touch attribution record", which was cloned from C159 "Cohort retention matrix" and that from C068 "Kano model", so it reuses their element, relation, view, module and capability ids: EL07, EL13, EL14, EL28; RL43, RL54; VW06, VW08; AP01 to AP09, AP11, AP12, AP14; K01 to K05, K08, K09, K11, S01, S03, S05). Kind `process`, as every neighbouring data-model entry uses (C088 entity relationship diagrams with `dimensional.star@1`, C089 data-flow diagrams, C090 dataset lineage). Use: "Dimensions, hierarchies, measures and authored facts with bounded roll-up arithmetic". Included: "authored dimensions with member hierarchies, measures with a declared aggregation, authored facts at dimension coordinates, and a pivot slice with subtotals computed only for additive aggregations". Excluded: "query languages (MDX, DAX), storage engines, sparse-cube optimisation, calculated-member scripting, forecasting and any claim about what the numbers mean".
`olap.cube@1` draws **a small, fully authored cube**: its **dimensions** with their **member hierarchies**, its **measures**, a set of **facts written at coordinates**, and a **pivot slice** drawn from them with subtotals. It records **what the author wrote** and **rolls up only what is safe to roll up**. It is **not a query engine**: it never runs MDX or DAX and it never infers a measure. Counting is by what was written: it does not know what a number means.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the structure panel, the slice line, the pivot, the notes and anything not drawn |
| `container` with `kind` `dimension` | A **dimension**: its title and its member tree in the structure panel, and the rows or the columns of the pivot when it is chosen |
| `object` with `kind` `member`, written **inside a dimension** | A **member**: a line of the tree, indented under its `parent`, and a row or a column of the pivot |
| `object` with `kind` `measure`, written **outside every dimension** | A **measure**: a line of the structure panel (name, unit, aggregation word) and a sub-column of the pivot |
| `object` with `kind` `fact`, written **outside every dimension** | A **fact**: one value for each measure it writes, at the members it names. A fact is not drawn on its own; it is drawn through the cells it feeds |
| `note` | A note of the drawing. It stands to the right |

No role was added. A member is held by its dimension the way every `container` holds what is written inside it; **the members of a dimension are in the order written**, children after their parent in that order. A dimension inside a dimension, an object inside an object, and a fact or a measure inside a dimension are errors.

## Settings

| Option | Meaning |
|---|---|
| `rows`, `columns` | Text: the title of a dimension each, two different dimensions. **Both are required to draw the pivot.** (These two option names already existed with other value types; their schema now also accepts one text. Other profiles are unchanged: each profile admits only its own options) |
| `measures` | Text, optional: a comma-separated list of measure titles, in the order to draw them. Default: every measure with a readable aggregation, in the order written |
| `slice` | Text, optional: `Dimension=Member, Dimension=Member`. Fixes the dimensions other than the rows and the columns. A member that has children fixes the dimension to that member **and all its descendants** |
| `show_totals` | `true` (default) or `false`. `false` leaves out the grand-total row and the grand-total column. The subtotal rows and columns of parent members are the hierarchy and are always drawn |

On a dimension (`metadata.x_olap`): `kind` (`dimension`, optional) and `note` (text, listed in the Notes).
On a member: `kind` (`member`, optional inside a dimension), `parent` (the title of another member **of the same dimension**; none means a top member) and `note`.
On a measure: `kind` (`measure`), `aggregation` (`sum`, `count`, `min`, `max` or `none`), `unit` (text, drawn in the heading of the sub-column and in the panel) and `note`.
On a fact: `kind` (`fact`), `at` (`Dimension=Member, Dimension=Member`) and `values` (`Measure=number, Measure=number`), an optional `title` (a label for the notes and the lists under the picture) and `note`.
**Names are matched ignoring capital letters and extra spaces.** A name cannot contain a comma or an equals sign (they separate the parts of `at`, `values` and `slice`). A number is written with an optional minus, digits and an optional decimal part.
A **fact should name leaf members** (members that have no children). A fact may name any member; naming a member that has children is a warning.

## The aggregation words

| Word | The value of a cell is |
|---|---|
| `sum` | the sum of the values |
| `count` | **the number of values** (the facts that wrote a value for the measure; the values themselves are not used) |
| `min`, `max` | the smallest, the largest value |
| `none` | for a measure that cannot be added up, such as a ratio or a distinct count. **Nothing is ever computed**: the cell shows the authored value when exactly **one** fact matches, and `n/a` when more than one matches |

## The derived values (the only ones)

**One rule makes every cell.** A cell is the aggregation, by the word of its measure, of the values of that measure written by the facts that **match** it. A fact matches when

- its member in the **rows** dimension is the row member **or one of its descendants**,
- its member in the **columns** dimension is the column member **or one of its descendants**,
- its member in each **slice** dimension is the slice member or one of its descendants.

A dimension that is in the rows, the columns and the slice by none matches every member: it is **summed over** (for `none`, any number of facts above one gives `n/a`). A line under the slice names such dimensions.
The grand-total row and column match every member of their dimension. **A parent member's row or column** is the same rule, so it is the aggregation **over its descendants** and not over the cells under it (this is what makes `count`, `min` and `max` right). A fact that names a parent member counts in that parent and its ancestors and **in none of its children**. A row or a column of a parent is a **subtotal**: drawn heavier, with its children indented under it.
A cell that no fact matches is **blank, never zero**; a subtotal over only blanks is blank. A zero that was written is a zero.
A number is written rounded to two decimals, a half rounded up, without trailing zeros. The **caption** reads `d dimensions, m measures, f facts` (`1 dimension`, `1 measure`, `1 fact`): d counts the dimensions that are read, m the measures that are read, f the facts written (each fact element counts).
A fact that has an error is **left out** of every cell and written under the picture. A fact that does not name every dimension that is in the rows, the columns or the slice is **left out of the pivot** with a written note, because its place in the pivot is not known.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-OLAP-DIMENSION` | error | a kind other than `dimension` on a container |
| `SBN-OLAP-DIMENSION` | warning | two dimensions with the same title ignoring capital letters (the second is left out); a dimension with no member |
| `SBN-OLAP-DIMENSION` | draft warning, review error | a dimension with no title |
| `SBN-OLAP-MEMBER` | error | a `parent` that is not a member of the same dimension; a parent cycle; two members of one dimension with the same title; a member outside every dimension; a kind other than `member` inside a dimension |
| `SBN-OLAP-MEMBER` | draft warning, review error | a member with no title |
| `SBN-OLAP-MEASURE` | error | an aggregation word that is not one of the five; an object outside every dimension with a kind that is not `member`, `measure` or `fact` |
| `SBN-OLAP-MEASURE` | warning | two measures with the same title (the second is left out); no measure at all |
| `SBN-OLAP-MEASURE` | draft warning, review error | a measure with no aggregation or no title; an object outside every dimension with no kind |
| `SBN-OLAP-FACT` | error | an `at` or `values` that does not read; an unknown dimension, member or measure in them; a dimension twice in `at` or a measure twice in `values`; a value that is not a number; two facts at the same coordinates writing the same measure |
| `SBN-OLAP-FACT` | warning | a fact naming a member that has children; a fact that does not name every dimension that is in the rows, the columns or the slice |
| `SBN-OLAP-FACT` | draft warning, review error | a fact with no `at` or no `values` |
| `SBN-OLAP-VIEW` | error | `rows` or `columns` that is not a dimension; the same dimension in both; a `slice` that does not read, names an unknown dimension or member, or a dimension already in the rows, the columns or the slice; a `measures` that names an unknown measure or lists one twice; a `show_totals` that is not `true` or `false` |
| `SBN-OLAP-VIEW` | draft warning, review error | `rows` or `columns` not written |
| `SBN-OLAP-OUTSIDE` | error | a dimension inside a dimension; an object inside an object; a fact or a measure inside a dimension |
| `SBN-OLAP-EMPTY` | warning | no dimension; no fact |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about the size of a cube, its sparsity or the quality of its design.

## Not in version 1

MDX, DAX or any other query language; calculated members; many-to-many or ragged hierarchies; several hierarchies in one dimension; time intelligence (year to date and the like); storage or aggregation tables; drill-through; security.

The picture and its arithmetic are in `standard/presentation/rendering-olap.md`.
