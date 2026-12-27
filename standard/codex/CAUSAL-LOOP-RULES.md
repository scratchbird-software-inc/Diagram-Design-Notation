# Causal-loop diagram (`causal.loop@1`)

Catalogue entry C148, "Causal-loop modelling" (existing; `causal.loop@1` is now listed in its `profiles`, and no entry was added or renumbered). Decision GO, scope bounded proposal. Included: "Causal-loop diagrams with authored polarity, delays and reinforcing/balancing loop classification". Excluded: "Numerical simulation or empirically proven causation from loop signs".

`causal.loop@1` draws **variables joined by causal links**. Each link carries the **polarity** the author wrote and, optionally, a **delay**; the diagram then names the **reinforcing and balancing loops** those links form. It records **what the author wrote**. The classification of a loop is **pure arithmetic on the polarities**. It **never simulates**, never claims that a cause is proven and never calls a loop good, bad, dominant or stable.

## The elements

| Item | Drawn as |
|---|---|
| The view | The circle of variables, the markers of the loops, the table Loops, the notes and anything not drawn, and the caption |
| `object` (`kind` `variable`, optional) | A **variable**: a box with its title on the circle. An optional `note` is listed under the table |
| `assoc` connector (`kind` `link`, optional) | A **causal link**, from the **cause** to the **effect**: a curved arrow with its sign at the arrowhead |
| `note` | A note of the drawing. It stands to the right |

No role was added. `assoc` is used because it is a plain line that claims nothing: the curve, the arrowhead, the sign and the delay marks are drawn by this profile. A link from a variable to itself is allowed and is a **loop of one link**. Variables are not written inside one another. There are **no view options**.

On a link (`metadata.x_causal`):

| Field | Meaning |
|---|---|
| `polarity` | `positive` (the two variables move in the **same** direction) or `negative` (they move in **opposite** directions); the signs `+` and `-` written as text mean the same. Words are compared ignoring capital letters and extra spaces. Drawn as `+` or `-` at the arrowhead |
| `delay` | Optional. The fixed word `delay` draws two short parallel bars across the link. Any other text draws the same bars and the text, as written, beside them |
| `note` | Optional text, listed under the table |
| `kind` | `link`, optional |

On a variable: `kind` (`variable`, optional) and `note`.

## The derived values (the only ones)

**The loops.** A loop is a **simple directed loop** (no variable twice) of the links that **have a polarity**. The search covers the **first 40 variables** in the order written (the *limit of variables*), and a link written twice in one direction counts once (the first one written).

- A loop is written **starting at its variable written first**. It is **reinforcing** when its number of negative links is **even** (zero included) and **balancing** when it is **odd**.
- **The order of the loops** is fixed: by the written position of the first variable of the loop, then by the written positions of the variables that follow, compared one by one. A loop that is the beginning of a longer one (the same positions, then the end) comes first: this is why a link from a variable to itself comes before the longer loops that start at that variable.
- The reinforcing loops are named **R1, R2...** and the balancing loops **B1, B2...**, each counted in that order.
- **At most 64 loops are listed** (the *limit of loops*). When more exist, the list stops after the 64th, a line reads `more loops exist than are listed (limit 64)`, the warning `DDN-CAUSAL-LIMIT` is given and the caption says `loops listed`.
- The search is bounded: it looks one step ahead (a step is taken only to a variable from which the first variable can still be reached), uses no recursion and stops as soon as the 65th loop is found, so it ends on any input.

**The caption** reads `v variables, l links, n loops (r reinforcing, b balancing)` (`1 variable`, `1 link`, `1 loop`). v counts the variables, l the links that are drawn (both ends are variables; a repeated link is not counted again), n the loops listed.

A link with **no polarity or a wrong polarity** is drawn with a `?` instead of a sign and is **in no loop**; a line under the picture says so.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-CAUSAL-POLARITY` | warning while drafting, error in a review (missing); error (wrong) | A link has no `polarity`; the polarity is not positive, negative, `+` or `-` |
| `DDN-CAUSAL-VARIABLE` | warning (repeated, alone); warning while drafting, error in a review (no title) | Two variables with the same title ignoring capital letters; a variable with no link; a variable with no title |
| `DDN-CAUSAL-LINK` | error (end); warning (repeat) | A link whose end is not a variable (it is not drawn); the same link written twice in one direction (the repeat is not drawn and is written under the picture) |
| `DDN-CAUSAL-LIMIT` | warning | More than 64 loops exist; more than 40 variables are written (the others are drawn and are in no loop) |
| `DDN-CAUSAL-KIND` | error | A variable `kind` other than `variable`, a link `kind` other than `link` |
| `DDN-CAUSAL-OUTSIDE` | error | A variable with the kind `link`, a link with the kind `variable`, a variable written inside a variable |
| `DDN-CAUSAL-EMPTY` | warning | No variable |

A **missing** value is a warning while a view is being drafted and an error in a review (the same `incomplete` mechanism as the other profiles); a **wrong** value is an error everywhere. There is **no diagnostic about whether a loop is good, dominant or stable**, and none about a diagram that has no loop (the list says `no loops`).

## What is not in version 1

- Numerical simulation, and any quantification: link strengths, sizes, rates.
- Stock-and-flow structure (a separate catalogue entry, C149, will have its own profile).
- Loop dominance, archetype detection (limits to growth, shifting the burden, and so on) and any naming of a pattern.
- Any claim that a cause is proven because a loop has a sign.

## Layout

Specified in `standard/presentation/rendering-causal-loop.md`: the variables on the same circle as `irel.diagram@1`, the curved links, the signs, the delay marks, the loop markers and the table.
