# Procurement flow (`procurement.flow@1`)

Catalogue entry C152, "Procurement and supplier processes" (an existing entry; this profile is the first one registered on it). Use: "Procurement flow and records; no purchasing transactions". Included: "Procurement/sourcing plans, needs, alternatives, evaluation criteria, supplier handoffs and imported order status". Excluded: "Placing orders, executing contracts, payments or full ERP procurement".
`procurement.flow@1` draws **a record of a buying flow, from left to right**: needs, a sourcing plan for each, the alternatives that were considered with an evaluation matrix, the handoff to a supplier and the status of the orders that came back. It records **what the author wrote** and derives **only the weighted score of each alternative** (and the total of the weights and the caption). It never names a winner, never ranks, never highlights an alternative, places no order, executes no contract and never compares a date with today. The order status is **imported text**: the author (or a tool that wrote the file) says what the status was and as of which date.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, five columns under arrow-linked headings, the notes and what is not drawn |
| `object` with `kind` `need` | **A card** in the column **Need** |
| `object` with `kind` `plan` | **A card** in the column **Sourcing plan**, with the line `For need: <the need>` |
| `object` with `kind` `alternative` | **A column** of the matrix in **Alternatives and evaluation**, in the order written |
| `object` with `kind` `criterion` | **A row** of the matrix with its weight and its scores |
| `container` with `kind` `handoff` (optional word) | **A card** in the column **Supplier handoff**, with the line `Follows: <the alternative>`, and a group in the column **Order status** |
| `object` with `kind` `order`, written inside a handoff | **A chip** in its handoff's group in the column **Order status**: its title, then `status, as of date` |
| `note` | A note of the drawing. It stands to the right |

No role was added. Needs, plans, alternatives and criteria are written **outside** every handoff; an order is written **inside** a handoff. Everything is in the order written.

## Settings

The view has **no option of its own** in version 1.

On a handoff (`metadata.x_procurement`): `kind` (`handoff`, optional), `alternative` (text: the title of the alternative it follows; required) and `note` (text, drawn in the Notes list).
On an object: `kind` (`need`, `plan`, `alternative`, `criterion` or `order`; required), `need` (a plan: the title of the need it is for; required), `weight` (a criterion: a number or text, 0 to 1000 with at most two decimals; required), `scores` (a criterion: text `Alternative=number, Alternative=number`, the titles of alternatives and numbers of the same kind as the weight; every alternative needs one), `status` (an order: one of the fixed lowercase words `planned`, `requested`, `ordered`, `shipped`, `received`, `closed`, `cancelled`; required), `as_of` (an order: a real calendar date written `YYYY-MM-DD`, in quotes; required) and `note` (text, drawn in the Notes list).
Titles are matched ignoring capital letters and the amount of white space. A title that holds a comma or an equals sign cannot be named in `scores`, so it is an error on an alternative.

## The derived values (the only ones)

- **A number** (a weight or a score) is read as whole **hundredths**: up to four digits, optionally a point and one or two digits, at most 1000 (`3`, `3.5`, `0.25`). It is drawn with the trailing zeros left off.
- **The weighted score of an alternative**: with `W_i` the weight and `S_i` the score of that alternative on criterion `i`, both in hundredths, `N = sum(W_i x S_i)` and `D = sum(W_i)`; the weighted score in hundredths is `floor((2 N + D) / (2 D))` (rounded to the nearest hundredth, **a half rounded up, by whole-number arithmetic**) and is drawn with two decimals (`3.90`). It is the sum of weight x score divided by the sum of the weights.
  It is **n/a** unless **every** criterion has a weight that reads and a score for that alternative that reads, and `D` is not 0. A missing or unreadable value is never treated as 0 and never dropped from the sum.
- **The total of the weights** is drawn in the weight cell of the weighted-score row when every criterion has a weight that reads (`n/a` otherwise). The weights need not add up to 100.
- **The caption**: `n needs, a alternatives, c criteria, o orders` (`1 need`, `1 alternative`, `1 criterion`, `1 order`); o counts the orders drawn in a handoff.
- **Order chips** are shaded by the position of the status word on one ramp (planned 0, requested 20, ordered 40, shipped 60, received 80, closed 100 percent); `cancelled` is white with a dashed outline. The status word is always written, so the shade is never the only carrier; it is a stage, not a judgement.

**Worked numbers** (the gallery example): weights 5, 3 and 2 (total 10). Hartley Machines scores 4, 3 and 5: N = 500 x 400 + 300 x 300 + 200 x 500 = 390000, D = 1000, so 390 hundredths: **3.90**. Brennan Catering scores 3, 4 and 4: 150000 + 120000 + 80000 = 350000, so **3.50**. Dunmore used sale scores 5, 2 and 1: 250000 + 60000 + 20000 = 330000, so **3.30**. The picture shows the three numbers in the order written and says nothing about which is higher.
A half: two criteria of weight 1 scoring 3.01 and 3.02 give N = 100 x 301 + 100 x 302 = 60300, D = 200, N / D = 301.5, drawn **3.02**. Weights 1 and 2 with scores 4 and 3.5 give 110000 / 300 = 366.67, drawn **3.67**.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-PROCUREMENT-KIND` | error | a handoff kind other than `handoff`; an object kind that is not one of the five |
| `DDN-PROCUREMENT-KIND` | draft warning, review error | an object with no kind (it is not read and is written under the picture) |
| `DDN-PROCUREMENT-OUTSIDE` | error | a handoff inside a handoff, an object inside an object, an order outside every handoff, a need, plan, alternative or criterion inside a handoff |
| `DDN-PROCUREMENT-TITLE` | draft warning, review error | an element with no title |
| `DDN-PROCUREMENT-DUPLICATE` | warning | two elements of one kind with the same title ignoring capital letters |
| `DDN-PROCUREMENT-LINK` | error | a plan's `need` that is not a written need; a handoff's `alternative` that is not a written alternative |
| `DDN-PROCUREMENT-LINK` | draft warning, review error | a plan with no `need`; a handoff with no `alternative` |
| `DDN-PROCUREMENT-WEIGHT` | error | a weight that is not a number from 0 to 1000 with at most two decimals |
| `DDN-PROCUREMENT-WEIGHT` | draft warning, review error | a criterion with no weight |
| `DDN-PROCUREMENT-WEIGHT` | warning | every weight is 0, so no weighted score can be worked out |
| `DDN-PROCUREMENT-SCORE` | error | a part of `scores` with no equals sign; an alternative that is not written; an alternative scored twice in one criterion; a score that does not read; an alternative whose title holds a comma or an equals sign |
| `DDN-PROCUREMENT-SCORE` | draft warning, review error | a criterion that does not score every alternative |
| `DDN-PROCUREMENT-STATUS` | error | a word that is not one of the seven (capital letters included) |
| `DDN-PROCUREMENT-STATUS` | draft warning, review error | an order with no status |
| `DDN-PROCUREMENT-ASOF` | error | a date that is not a real date written `YYYY-MM-DD` (2026-02-30 is one) |
| `DDN-PROCUREMENT-ASOF` | draft warning, review error | an order with no date |
| `DDN-PROCUREMENT-EMPTY` | warning | nothing written; criteria with no alternative; alternatives with no criterion; a handoff with no order |

There is no diagnostic about a supplier, a price, a weight that is too high or low, an order that is late or old, or a missing winner.

## Not in version 1

Placing, changing or cancelling an order; contracts, payments, invoices and full ERP procurement; choosing, ranking, recommending or highlighting a supplier or an alternative; price, cost, lead-time or total-cost calculations and supplier ratings; sourcing strategies or award rules; ageing, lateness or any comparison of a date with today; live feeds (the status is text the author wrote); arrows between single cards (the links are the lines `For need:` and `Follows:`); per-order quantities and amounts; several evaluations in one view.

The picture and its arithmetic are in `standard/presentation/rendering-procurement-flow.md`.
