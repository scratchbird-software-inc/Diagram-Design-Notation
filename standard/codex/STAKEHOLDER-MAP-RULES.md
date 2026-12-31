# Stakeholder relationship mapping (`stakeholder.map@1`)

Catalogue entry C122, "Stakeholder relationship mapping" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contracts are VW05 and VW06, the ones the entry lists. Use: "Stakeholder maps with declared dimensions". Included: "Stakeholder maps with roles, relationships, concerns and explicitly authored interest/influence assessments". Excluded: "Automatically inferring attitudes or treating an influence score as objective fact".
`stakeholder.map@1` draws **a grid** of two dimensions the view names, with each stakeholder at the place of **two numbers the author wrote**, **the relationships** between the stakeholders on a second panel, **a table of the values**, and the **concerns** the author listed. It records **what the author wrote**: the numbers are the author's assessment, not a measurement, and the picture says so. It **infers no attitude**, treats **no number as a fact**, gives **no quadrant a name that judges** and recommends **no strategy**.

Where the catalogue entry or the scope text leaves a choice, the **narrower reading** is taken and written here: the scale is one scale for both dimensions; a stakeholder has one pair of numbers (no history, no second assessment); the only counts are the ones listed under "What is derived"; the corners say only high or low; relationships have a type, a direction and a note and nothing else (no weight, no strength).

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the grid, the relationships panel, the two tables and the lists |
| `object` (kind `stakeholder`, or no kind written) | A **stakeholder**: a numbered disc on the grid and on the circle, a row of the table of stakeholders |
| `assoc` between two objects | A **relationship**: a line on the circle, a row of the table of relationships |
| `note` | A note of the drawing. It stands to the right |

No role was added. `assoc` is used for a relationship because it is a plain line that claims nothing: the line, the arrowhead and the badge are drawn by this profile. **The stakeholders are numbered 1, 2, 3 in the order written**; the relationships R1, R2, R3 in the order written (only the relationships that are counted).
A stakeholder has a title (the name of the person, group or organisation) and these optional parts, all written on the stakeholder itself (`metadata.x_stakeholder`):

| Part | Meaning |
|---|---|
| `kind` | `stakeholder` (optional) |
| `role` | text: what the stakeholder is or does |
| `concerns` | text: what the stakeholder cares about, in the author's words |
| `x` | the author's number on the **horizontal** dimension: a number, or a text such as `2.5`, with an optional minus sign, at most 6 digits before the point and at most 2 after it, from `scale_min` to `scale_max` |
| `y` | the author's number on the **vertical** dimension, of the same form |
| `note` | text: a note about the stakeholder or about how the numbers were assessed |

A relationship has these optional parts (`metadata.x_stakeholder` on the `assoc`):

| Part | Meaning |
|---|---|
| `kind` | `relation` (optional) |
| `type` | text: what the relationship is (`approves the budget of`, `reports to`) |
| `direction` | one of the fixed words `directed` and `undirected`. When absent the relationship is **undirected**. A directed relationship runs **from the first end to the second end** of the `assoc` |
| `note` | text |

**The view options** (all optional):

| Option | Meaning | Default |
|---|---|---|
| `x_axis` | the name of the horizontal dimension, text, drawn as written | `interest` |
| `y_axis` | the name of the vertical dimension, text, drawn as written | `influence` |
| `scale_min` | the lowest value of the scale of **both** dimensions: a whole number of at most 4 digits, with an optional minus sign | `1` |
| `scale_max` | the highest value of the scale of both dimensions: a whole number of the same form, greater than `scale_min` and **at most 10 above it** | `5` |

A scale that is not read (a text that is not a whole number, `scale_min` not below `scale_max`, more than 10 steps) is an error and **the scale 1 to 5 is used**; the picture and the checks of the values then use 1 to 5. An empty `x_axis` or `y_axis` is the same as an absent one. Names, titles and types are compared ignoring capital letters and extra spaces.

## What is derived

Only these. Nothing else is computed from what was written.

| Value | Rule |
|---|---|
| n, stakeholders | the number of objects whose kind is `stakeholder` or not written (an object with another kind is an error and is not counted) |
| r, relationships | the number of `assoc` whose kind is `relation` or not written and whose two ends are **two different counted stakeholders** |
| Links of a stakeholder | the number of those relationships that have the stakeholder as an end (as the first end, the second end or both) |
| The place of a stakeholder on the grid | its two values are read as whole **hundredths**; when both are read and inside the scale the disc is centred at `px + 16 + (x - min) x 288 / (max - min)` and `py + 320 - 16 - (y - min) x 288 / (max - min)` (`px`, `py` the left and the top of the plot), rounded to two decimals |
| Stakeholders that share a place | those with the same two values: their discs stand side by side, 26 apart, centred on the place, in the order written |
| The position on the circle | the k-th stakeholder (k from 0) of n stands at the angle `-90 degrees + 360 degrees x k / n` on a circle of radius `max(110, 10 x n)`, so the first is at the top and the others follow clockwise |
| The corners of the grid | the four corner labels `low X, high Y`, `high X, high Y`, `low X, low Y` and `high X, low Y`, with X and Y the names of the dimensions as drawn. They are words, not a count and not a class: **no quadrant is named, counted or judged** |

**The caption** reads `n stakeholders, r relationships` (`1 stakeholder`, `1 relationship`).
**Every number on the grid is the author's**: the picture writes **Author's assessment; not a measurement.** under the plot, and no value is rescaled, averaged, ranked or compared with another stakeholder's.

**Worked numbers** (case `stakeholder-worked`). The scale is the default 1 to 5, the plot is 320 wide with 288 usable, one step of the scale is 288 / 4 = **72**. Three stakeholders: Council interest 5, influence 4; Residents interest 4, influence 2; Developer interest 3, influence 5. With `px = 88` and `py = 153` (see the chapter) Council is at `x = 88 + 16 + 4 x 72 = 392` and `y = 153 + 320 - 16 - 3 x 72 = 241`; Residents at `x = 88 + 16 + 3 x 72 = 320` and `y = 153 + 304 - 1 x 72 = 385`; Developer at `x = 88 + 16 + 2 x 72 = 248` and `y = 153 + 304 - 4 x 72 = 169`. The caption is `3 stakeholders, 3 relationships`.

## The diagnostics

Prefix `SBN-STAKEHOLDER-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges a stakeholder, a number or a relationship.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `SBN-STAKEHOLDER-KIND` | a stakeholder with a kind other than `stakeholder` (not counted); a relationship with a kind other than `relation` (not counted) | | |
| `SBN-STAKEHOLDER-NAME` | | | a stakeholder with no title |
| `SBN-STAKEHOLDER-VALUE` | a value that is not a number, has more than 2 decimals or more than 6 digits, or is outside the scale (the stakeholder is in the tables and has no disc on the grid) | | no `x`; no `y` |
| `SBN-STAKEHOLDER-SCALE` | `scale_min` or `scale_max` that is not a whole number; `scale_min` not below `scale_max`; more than 10 steps (the scale 1 to 5 is used) | | |
| `SBN-STAKEHOLDER-AXIS` | | `x_axis` and `y_axis` with the same name | |
| `SBN-STAKEHOLDER-DUPLICATE` | | two stakeholders with one title; the same relationship written twice (same ends, same direction word and same type; an undirected relationship is the same either way round). Both are counted and drawn | |
| `SBN-STAKEHOLDER-RELATION` | a relationship with an end that is not a counted stakeholder; a relationship with both ends the same stakeholder (neither is counted or drawn; both are written under the lists) | | |
| `SBN-STAKEHOLDER-TYPE` | | | a relationship with no `type` |
| `SBN-STAKEHOLDER-DIRECTION` | a direction that is neither `directed` nor `undirected` (drawn as undirected) | | |
| `SBN-STAKEHOLDER-LIMIT` | | more than three relationships between one pair of stakeholders: the first three are drawn as lines, the others are in the table of relationships and not drawn as lines | |
| `SBN-STAKEHOLDER-OUTSIDE` | a stakeholder written inside a stakeholder (the inner one is drawn as a stakeholder of its own) | | |
| `SBN-STAKEHOLDER-EMPTY` | | no stakeholder at all | |

There is **no diagnostic** about where a stakeholder stands, about two stakeholders at one place, about a stakeholder with no relationship, about the number of relationships or about what a concern says.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: inferring an attitude, support or resistance from a number, a role or a concern; treating an interest or influence number as a measurement; named quadrants or advice such as "manage closely" or "keep informed"; scores, rankings, priorities or sums; sentiment analysis of concerns; a different scale for each dimension; a second assessment or a date for one stakeholder; weights or strengths of relationships; groups of stakeholders; links to other records.
