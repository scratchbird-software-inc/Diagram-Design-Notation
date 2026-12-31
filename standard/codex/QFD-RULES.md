# House of quality (`qfd.house@1`)

Catalogue entry C067, "Quality function deployment" ("QFD house-of-quality matrix linking needs, engineering characteristics, weights and authored correlations").
`qfd.house@1` draws **one house of quality**: the **customer needs** as rows, each with a **weight**; the **engineering characteristics** as columns; in each cell the **relationship strength** the author
wrote; above the columns the **roof**, with a plus or a minus for each pair of characteristics the author correlated; and a bottom row, **Importance**, with the one value it computes for each
characteristic. It records **what the author wrote**. It **never decides which trade-off is valid**, **never proposes a target**, never ranks the characteristics or marks a best one, and it is **one house only**.
The catalogue entry excludes "automatic technical trade-off validity or a complete multi-phase QFD system", and so does this profile.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The house**: the roof, the headings, the rows, the Importance row, the key, the caption |
| `object` with `kind` `need` | A **row**: the need, its note and its weight on the left, then one cell for each characteristic. Rows are in the order written |
| `object` with `kind` `characteristic` | A **column**: a heading with the direction glyph, the title, the unit and the note. Columns are in the order written |
| `connect` with the relation role `assoc` between two characteristics | A **roof mark**: a plus or a minus (see below) |
| `note` | A note of the drawing. It stands to the right. It is not a row or a column |

No role was added. `object` already means "a plain box" and `assoc` is a plain line that points nowhere: a correlation has no direction and claims no cause. There are no containers.

## Settings

The view option, written under `projection.options` of the view:

| Option | Meaning |
|---|---|
| `qfd_strengths` | Text. The strength symbols and their numbers **as written**, for example `blank 0, weak 1, medium 3, strong 9`. Drawn as a legend under the house and **never read**: the numbers used in the calculation are the numbers written in the links of the needs. **The option is not called `scale`** because that name belongs to the gantt chart |

On an `object` (`metadata.x_qfd`):

| Field | On | Meaning |
|---|---|---|
| `kind` | both | `need` or `characteristic`. Any other word is an error and a missing kind is a warning while drafting and an error in a review; an object of either sort is **not part of the house** and is drawn under it as written |
| `weight` | need | A **finite number that is not negative** (a decimal is allowed). A number written as text is an error |
| `note` | both | Text, drawn under the title |
| `links` | need | Text of the form `CharacteristicTitle:number, CharacteristicTitle:number` (see below) |
| `unit` | characteristic | Text, drawn under the title |
| `direction` | characteristic | `up`, `down` or `target`, drawn above the column as an arrow pointing up, an arrow pointing down or a ring. Any other word is an error and is drawn under the house as written |

On the `assoc` connect (`metadata.x_qfd`): `correlation`, the word `positive` (drawn as a plus) or `negative` (drawn as a minus).

## The links text

`links` is split at the **commas**. Each part is split at its **last colon**: the title is the text before it, the number the text after it. The title is matched to the title of a characteristic
**ignoring capital letters and the spaces at its ends** (the inner spaces must be the same; a title that contains a comma cannot be linked). The number must be **finite and not negative**; a decimal such as `0.5` is allowed. An
empty part (a trailing comma) is ignored. A need that names the same characteristic twice uses the **first** number; the repeat is drawn under the house as written. If two characteristics have the same title the
first one is the one that is linked. A cell with no number written is empty; a cell with the number `0` shows `0`.

A cell shows the number, with a ring style for three bands: **1** an open circle, **3** a double ring, **9** a filled circle. **Any other number** (including 0, 5 and decimals) is drawn as the number alone.
The bands are a drawing rule: they do not change the calculation, which uses the number written.

## The roof

The roof is a triangle above the columns whose cells are diamonds. The cell for the columns *i* and *j* (*i* before *j* in the order written) stands half way between the two column centres, (*j* - *i*) half column widths above
the headings (the exact numbers are in `rendering-qfd.md`). The roof is drawn **only when at least one correlation is drawn**. Each pair is drawn once: when the same two characteristics are correlated twice, in either direction, the
**first one written is kept** and the other is a warning. A correlation that is **not drawn** (no word, an unknown word, a need at an end, the same characteristic at both ends) is listed under the house as written.

## The computed value (the only one)

The **importance** of a characteristic is the **sum, over the needs in the order written, of (the weight of the need x the number in its cell)**. A need whose weight is missing or not valid **adds nothing**; a need with
no number in the cell adds nothing; a characteristic nobody links has importance **0**. The sum is rounded to **12 significant digits** to remove binary noise and shown with **at most 4 decimals, trailing zeros removed**,
in the bottom row. There is no ranking, no relative percentage, no normalisation of the weights or of the importance, no target value and no highlight of a best characteristic. The **caption** reads `n needs, c characteristics`.

## What is drawn

The roof; the heading row (`Need`, `Weight`, then a heading for each characteristic); one row for each need; the `Importance` row; under the table a **key** of three parts (the legend text as written, the ring styles and the
arithmetic of the importance); every written text that has no place in the house (**not part of the house**, **not read**, **no such characteristic**, **named twice**, **direction not read**, **correlation not drawn**), as written; the
caption. A view with no element at all draws nothing.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-QFD-WEIGHT` | error; warning when missing | a weight that is present but is not a finite number that is not negative is an error; a need with no weight is a warning while drafting and an error in a review. The need adds nothing to the importance either way |
| `SBN-QFD-LINKS` | error | a part that does not read as `title:number`, a number that is negative or not finite, or a title that matches no characteristic |
| `SBN-QFD-KIND` | error; warning when missing | an unknown kind is an error; an object with no kind is a warning while drafting and an error in a review |
| `SBN-QFD-DIRECTION` | error | a direction other than `up`, `down` or `target` |
| `SBN-QFD-CORRELATION` | error; warning when missing | an unknown correlation word, a correlation from or to a need, or from a characteristic to itself is an error; a correlation with no word is a warning while drafting and an error in a review. None of them is drawn |
| `SBN-QFD-DUPLICATE` | warning | two needs or two characteristics with the same title (ignoring capitals and the spaces at the ends); the same pair of characteristics correlated twice; a characteristic named twice in the links of one need |
| `SBN-QFD-EMPTY` | warning | no need, or no characteristic |
| `SBN-QFD-STRENGTHS` | warning while drafting, error in a review | no `qfd_strengths` text |

There is **deliberately no check on the number of needs or characteristics, on the size of a weight or an importance, or on which characteristic comes out highest.**

## Not included in this version

- The four-phase QFD cascade (one house only).
- Competitive benchmarking columns.
- Target values and technical difficulty rows.
- Automatic trade-off or conflict detection from the roof.
- Normalising weights, ranking the characteristics, relative percentages.

Gallery example: `website/examples/basics/184-qfd-house.sbnd`.
