# Wardley map (`wardley.map@1`)

Catalogue entry C021, "Wardley Mapping" (existing; `wardley.map@1` is now listed in its `profiles`, and no entry was added or renumbered). Decision GO, scope bounded proposal. Use: "Wardley value-chain dependencies and explicit evolution coordinates". Included: "Wardley-style maps with user need, value-chain dependencies and author-selected evolution positions". Excluded: "Automatic strategic recommendations or inference that position proves maturity".

`wardley.map@1` draws **user needs and the components that serve them, placed where the author put them**. Across, a position is **always the evolution number the author wrote** (0 to 1). Up and down it is the **visibility number the author wrote** or, when none is written, a **height worked out from the depth of the dependencies**, by a rule that is printed in the picture. Four bands are drawn at quarters of the evolution axis and named **Genesis, Custom, Product and Commodity**; the picture says **"Bands are drawn at quarters; the position is the author's."** It records **what the author wrote**: it never recommends anything and never says that a position proves maturity.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the band headings, the plot, the axis words, the two rule lines, the table of elements, the lists Dependencies, Notes and Not drawn |
| `object` with `kind` `need` | A **user need**: a box with its title in the strip at the top of the plot, at its evolution |
| `object` with `kind` `component` | A **component**: a small circle with its title beside it, at its evolution and its height |
| `assoc` connector with `kind` `dependency` | A **dependency**: a line from the thing that needs to the thing needed |
| `assoc` connector with `kind` `movement`, from a component to the same component | A **movement**: a dashed arrow from the component to the evolution written in `target` |
| `note` | A note of the drawing. It stands to the right |

No role was added. `assoc` is used because it is a plain line that claims nothing: the line, the circle and the arrowhead are drawn by this profile. An `assoc` cannot end on a number, so a **movement is written from a component to itself** (the narrowest reading of "to an authored target evolution number") and the number is in `x_wardley.target`. There are **no view options**. Objects are not written inside one another.

On an object (`metadata.x_wardley`):

| Field | Meaning |
|---|---|
| `kind` | `need` or `component` (required: an object with no kind is not read) |
| `evolution` | The author's number from 0 to 1 with **at most three decimals** (a number, or a text such as `"0.25"`). Required: with none, or one that does not read, the element has no place on the map |
| `visibility` | A component only: the author's number from 0 to 1 with at most three decimals. Optional. A need always stands at the top, so a visibility written on a need is a warning and is not used |
| `note` | Optional text, listed under the map |

On a connector: `kind` (`dependency` or `movement`, required), `target` (a movement: the evolution it moves to, required) and `note` (optional text, listed under the map).

## What a number is

A number **reads** when it is the digit 0 or 1, optionally followed by a point and one to three digits, and is **not more than 1** (`0`, `0.5`, `0.125`, `1` and `1.000` read; `1.001`, `.5` and `0.1234` do not). It is held as whole **thousandths** (`0.25` is 250, `1` is 1000). It is drawn with the trailing zeros left off (`0`, `0.5`, `0.25`, `1`). A number that does not read (negative, above 1, four decimals, an exponent, a word) is an error, is drawn as `not read: <as written>` and has no effect on a position.

## The positions

- **Across.** An element with an evolution of `t` thousandths stands at `x = plotX + floor((t x 840 + 500) / 1000)`: the plot is 840 wide, a **half rounded up**, by whole-number arithmetic. The bands are 210 wide each.
- **Up and down, a written visibility.** A component with a visibility of `v` thousandths stands at `y = compTop + floor(((1000 - v) x 440 + 500) / 1000)`: 1 is the top of the component area and 0 the bottom, 440 high.
- **Up and down, no visibility written: the depth rule.** A **need is level 0**. A component is **one level under the deepest thing that needs it** (its *longest* chain of dependencies from a need), and **level 1 when nothing needs it** (a warning says that no dependency joins it when it has none at all). `L` is the deepest level among the components. The height of the component at level `k` is `1 - k / (L + 1)`, in thousandths **`floor((2000 x (L + 1 - k) + (L + 1)) / (2 x (L + 1)))`** (a half rounded up). So with 3 levels the heights are 0.75, 0.5 and 0.25, and with 6 levels 0.857, 0.714, 0.571, 0.429, 0.286 and 0.143. Written and worked-out heights share one axis.
- **A dependency that closes a loop.** Dependencies are taken in the order written; one that would close a loop with those before it (the thing needed already needs the thing that needs) is an error, is **drawn dashed** and is **not used** for the levels. This is why the levels always exist.
- **The needs** stand in a strip at the top of the plot, at their evolution, every box 128 wide; a box that would pass the edge of the plot is moved inward until it touches it.
- The picture **never works out a stage** from a position and the table has no column for one: the bands are marks at quarters, nothing more.

## The derived values (the only ones)

The **height** of a component with no written visibility (above) and the **caption**, `n needs, c components, d dependencies, m movements` (`1 need`, `1 component`, `1 dependency`, `1 movement`): the needs and components read, the dependencies and movements read (their ends are valid, a repeat is counted once). Everything else is what the author wrote.

## Limits and what is drawn

At most **12 needs** and **60 components** are read (`DDN-WARDLEY-LIMIT`); the others are written under the picture. A need or component with no readable evolution is **not drawn** and is written under the picture and in the table; so is every dependency or movement that ends at it.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-WARDLEY-KIND` | error (wrong); warning while drafting, error in a review (missing) | An object kind that is not `need` or `component`; a connector kind that is not `dependency` or `movement`; no kind (the element is not read) |
| `DDN-WARDLEY-OUTSIDE` | error | An object written inside an object |
| `DDN-WARDLEY-TITLE` | warning while drafting, error in a review (none); warning (repeated) | No title; two elements with the same title ignoring capital letters |
| `DDN-WARDLEY-VALUE` | error (wrong); warning while drafting, error in a review (missing); warning (not used) | An evolution, visibility or target that does not read; no evolution; no target on a movement; a visibility on a need or a target on a dependency |
| `DDN-WARDLEY-LINK` | error; warning (repeat) | A dependency whose end is not a need or a component, that ends at a need or joins a component to itself; a movement that is not from a component to itself; the same dependency written twice (the repeat is not drawn) |
| `DDN-WARDLEY-CYCLE` | error | A dependency that closes a loop |
| `DDN-WARDLEY-MOVEMENT` | warning | A second movement of one component (not drawn); a target equal to the evolution the component already has (no arrow) |
| `DDN-WARDLEY-ALONE` | warning | A need or component no dependency joins |
| `DDN-WARDLEY-SAME-PLACE` | warning | Two components with the same evolution and the same height; two needs with the same evolution |
| `DDN-WARDLEY-LIMIT` | warning | More than 12 needs or 60 components |
| `DDN-WARDLEY-EMPTY` | warning | No need and no component |

A **missing** value is a warning while a view is being drafted and an error in a review (the same `incomplete` mechanism as the other profiles); a **wrong** value is an error everywhere. There is **no diagnostic about a position, a stage, a gap or a recommendation**.

## What is not in version 1

- Any recommendation, and any inference that a position proves maturity: no stage is worked out and no band is named in the table.
- Doctrine, climatic patterns, inertia, pipelines, the evolution of a user need as a path, and any built-in list of components or needs.
- Any scoring of a position, and any comparison of two maps.
- Label placement that avoids other labels: **positions are the author's**, so two elements the author puts close together overlap (the warning `DDN-WARDLEY-SAME-PLACE` covers the case of exactly the same place).

## Layout

Specified in `standard/presentation/rendering-wardley-map.md`: the caption, the four bands and their headings, the strip of needs, the circles and their labels, the lines and arrows, the axis words, the two rule lines and the table.
