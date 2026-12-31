# Stock-and-flow diagram (`stock.flow@1`)

Catalogue entry C149, "Stock-and-flow modelling" (existing; `stock.flow@1` is now listed in its `profiles`, and no entry was added or renumbered). Decision GO, scope bounded proposal. Included: "Stock-flow diagrams and bounded local fixed-step simulation of explicit ordinary differential equations using RK4, initial values, units, step and horizon". Excluded: "Stiff solvers, differential-algebraic systems, unrestricted events/delays, physical certification or unqualified forecasts".

`stock.flow@1` draws **stocks** (boxes), **flows** (pipes with a valve), **clouds** (outside sources and sinks), and **auxiliaries** and **constants** (circles), and runs a **bounded simulation** of what was written: fixed step, Runge-Kutta of the fourth order (RK4) and nothing else. It records **what the author wrote** and computes **only** what these rules say. It is **no forecast** and makes no claim about a real system: the caption says `simulated, RK4, step s, horizon h, n steps` so that nobody mistakes the picture for one.

The expressions (rates and formulas) are written in the small safe arithmetic language of `profiles/src/expression.ts`, shared with the scenario calculations: numbers, symbols, `+ - * / ^`, unary minus, parentheses and the functions `min max abs sqrt exp ln floor ceil round pow`; no assignment, no loops, no strings, no host access; at most 500 characters and nesting 64. `^` binds tighter than unary minus (`-2^2` is -4) and is right-associative.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the stocks and the clouds, the pipes, the auxiliaries and constants, the table of flows, the results and the plots, the lines under the picture |
| `object` with `kind` `stock` | A **stock**: a box with its title, its initial value and unit, and its symbol when that is not the title |
| `object` with `kind` `cloud` | A **cloud**: an outside source or sink. It holds no value. The title is optional and is drawn under it |
| `object` with `kind` `auxiliary` | An **auxiliary**: a circle with its title; its formula is written under it |
| `object` with `kind` `constant` | A **constant**: a dashed circle with its title; its value is written under it |
| `assoc` connector (`kind` `flow`, optional) | A **flow**: a pipe from the element it takes from to the element it gives to, with a valve, an arrowhead and a tag `F1`, `F2`... |
| `note` | A note of the drawing. It stands to the right |

No role was added: a flow is the plain `assoc` connector, and everything about it is drawn by this profile. The `kind` of an object is required (a missing one is listed under the picture as not drawn). Elements are not written inside one another.

On an object (`metadata.x_stock`):

| Field | Meaning |
|---|---|
| `kind` | `stock`, `cloud`, `auxiliary` or `constant` |
| `symbol` | The name an expression uses for it: letters, digits and `_`, not starting with a digit, case matters. Optional: when it is not written and the title is itself such a name, the title is the symbol |
| `initial` | A stock only: the number it starts with. Required to simulate |
| `value` | A constant only: its number. Required to simulate |
| `formula` | An auxiliary only: its expression. Required to simulate |
| `unit` | Optional text (stock, auxiliary, constant): drawn, never computed with |
| `note` | Optional text, listed under the picture |

On a flow: `rate` (its expression, required to simulate), `name` (optional, drawn in the table of flows), `unit` (optional text, the unit of the rate), `note` and `kind` (`flow`, optional).

`time` and the names of the functions (`min`, `max`, `abs`, `sqrt`, `exp`, `ln`, `floor`, `ceil`, `round`, `pow`) cannot be symbols. Two elements cannot have the same symbol. A number is written with an optional minus, digits, an optional decimal part and an optional exponent (`2`, `-0.5`, `1e3`).

The view options (`projection.options`): `step` (the length of one step, a number above zero; this option already existed and is reused), `horizon` (how far the simulation runs, a number above zero) and `report_every` (a whole number of steps of at least 1, optional). `step` and `horizon` are required to simulate.

## The derived values (the only ones)

**The equations.** A flow takes its rate out of the stock at its start and puts it into the stock at its end; a cloud holds no value, so a flow from or to a cloud changes only the stock at its other end. For a stock S:

`dS/dt = (the sum of the rates of the flows that end at S) - (the sum of the rates of the flows that start at S)`.

**The steps.** `n = horizon / step` must be a whole number (it is compared with a tolerance of 1e-9 relative) of at most **10,000**. A larger request is an **error** and nothing is cut short. The time of step k is `t(k) = k x step`.

**The right-hand side f(t, y).** Given a time t and the values y of all stocks: the constants are known, `time` is t, each stock symbol is its value in y; the auxiliaries are computed **in the order of what they read** (an auxiliary after the auxiliaries it reads; a tie goes to the one written first); then every rate is computed; `f` is the vector of `dS/dt` of the stocks in the order written. Every expression is computed at every stage, including those whose result no stock uses.

**One RK4 step** from step k (time t = t(k), values y):

```
k1 = f(t,            y)
k2 = f(t + step / 2, y + step / 2 x k1)
k3 = f(t + step / 2, y + step / 2 x k2)
k4 = f(t + step,     y + step x k3)
y(k+1) = y + step / 6 x (k1 + 2 x k2 + 2 x k3 + k4)
```

with the arithmetic of 64-bit floating-point numbers, computed in exactly this order. A division by zero, the logarithm of a number that is not above zero, the square root of a negative number and any result that is not a finite number stop the simulation with `SBN-STOCKFLOW-SIMULATION`: the step, the time and the expression are written and **no table and no plot is drawn**, never a number from a failed computation.

**Worked example** (the gallery example, `211-stock-flow.sbnd`): one stock Rabbits (initial 100), Births = `birth_rate * Rabbits * (1 - Crowding)` from a cloud into it, Deaths = `death_rate * Rabbits` from it into a cloud, Crowding = `Rabbits / Capacity`, with birth_rate 0.4, death_rate 0.1, Capacity 500, step 0.5, horizon 10 (n = 20), report_every 5. At step 0: Crowding = 100 / 500 = 0.2; Births = 0.4 x 100 x (1 - 0.2) = 32; Deaths = 0.1 x 100 = 10; so k1 = 32 - 10 = 22. Then y + 0.25 x 22 = 105.5 gives k2 = 22.7458, and y + 0.25 x 22.7458 = 105.68645 gives k3 = 22.770234...; y + 0.5 x k3 = 111.385117... gives k4 = 23.490219...; y(1) = 100 + 0.5 / 6 x (22 + 2 x 22.7458 + 2 x 22.770234... + 23.490219...) = 111.376857..., shown as 111.377. The result table has five rows: step 0 time 0 value 100; step 5 time 2.5 value 163.114; step 10 time 5 value 232.398; step 15 time 7.5 value 290.732; step 20 time 10 value 329.84. These equal the numbers of an independent RK4 written in the verification test, and the closed-form logistic solution `K'/(1 + (K'/S0 - 1) exp(-r t))` with r = birth_rate - death_rate = 0.3 and K' = Capacity x r / birth_rate = 375 differs from them by less than 4e-7 of its value (the test requires less than 1e-6).

**The result table.** It reports **step 0, every `report_every`-th step and the last step n** (the last step once, even when it is a multiple), with the time and the value of each stock, to **6 significant digits** (trailing zeros dropped, no exponent from 1e-6 up to 1e15). The default `report_every` is `max(1, ceil(n / 10))`. More than **200 rows** is an error.

**The plots.** One small line plot for each stock, drawn from the **computed points**: the steps 0, k, 2k... and the last step, with the **smallest k** that gives **at most 200 points**. The axis ranges are written: `value min to max` (the smallest and largest plotted value) and `time 0 to horizon`; the line is scaled so that min is the bottom and max the top of the plot (a stock that never changes is drawn at half height).

**The caption** reads `simulated, RK4, step s, horizon h, n steps` (`1 step`), with s and h to 6 significant digits; it reads `not simulated` when nothing was simulated. Nothing is simulated when anything is missing or wrong (see the checks); the reasons are then written under the picture in a section Not simulated, and the pipes, boxes and circles are still drawn.

**Accuracy of the integrator** (what the tests assert). For dS/dt = r S the exact growth over one step is exp(z) with z = r x step and one RK4 step multiplies by 1 + z + z^2/2 + z^3/6 + z^4/24, so one step is short by z^5/120 relative, and over n = T / step steps the relative error is about `|r T| (r x step)^4 / 120`. The tests assert that the relative difference from `S0 exp(r T)` is below **twice** this bound, for example r = 0.5, step 0.1, T = 10 gives a bound of 2.6e-7 and r = -0.3, step 0.25, T = 10 gives 7.9e-7. The numbers of an independent RK4 written in the test agree with the module to 1e-12 relative.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-STOCKFLOW-KIND` | error (wrong); warning while drafting, error in a review (missing); warning (unused field) | A kind that is not stock, cloud, auxiliary or constant (an element) or not flow (a flow); an element with no kind (it is not drawn and is listed); a field that the kind does not use, such as a formula on a stock (listed, not used) |
| `SBN-STOCKFLOW-SYMBOL` | error; warning while drafting, error in a review (no title) | A symbol that is not a name, a reserved symbol, two elements with the same symbol; a stock, auxiliary or constant with no title |
| `SBN-STOCKFLOW-VALUE` | error (wrong); warning while drafting, error in a review (missing) | An initial value or a value that is not a number; a stock with no initial value, a constant with no value |
| `SBN-STOCKFLOW-EXPRESSION` | error (wrong); warning while drafting, error in a review (missing) | A formula or a rate that does not read, or that reads a symbol that is not a stock, an auxiliary, a constant or `time`; an auxiliary with no formula, a flow with no rate |
| `SBN-STOCKFLOW-CYCLE` | error | Auxiliaries that read each other in a loop (a stock breaks no loop of auxiliaries: an auxiliary reading a stock is fine) |
| `SBN-STOCKFLOW-FLOW` | error | An end of a flow that is not a stock or a cloud; a flow from an element to itself; a flow between two clouds. The flow is not drawn |
| `SBN-STOCKFLOW-UNIT` | warning | A flow that joins two stocks written in different units (compared ignoring capital letters and extra spaces; a stock with no unit is not compared; a cloud is never compared). Nothing else is done with units |
| `SBN-STOCKFLOW-OPTION` | error (wrong); warning while drafting, error in a review (missing) | step or horizon missing; step or horizon not a number above zero; a horizon that is not a whole number of steps; more than 10,000 steps; report_every not a whole number of at least 1; more than 200 rows |
| `SBN-STOCKFLOW-SIMULATION` | error | The simulation stopped: an expression could not be computed (a division by zero and so on) or a value was not finite |
| `SBN-STOCKFLOW-OUTSIDE` | error | A flow written as an element, a connector with the kind of an element, an element written inside an element |
| `SBN-STOCKFLOW-EMPTY` | warning | No stock |

A **missing** value is a warning while a view is being drafted and an error in a review (the same `incomplete` mechanism as the other profiles); a **wrong** value is an error everywhere. There is **no diagnostic about whether a model is realistic, balanced, stable, conserving or good**, none about a stock that goes negative, and none about an element that nothing reads.

## What is not in version 1

- Any method other than fixed-step RK4: stiff solvers, adaptive steps, implicit methods.
- Algebraic constraints (the equations are explicit), delays, events (a stock reaching a level), random numbers, optimisation and fitting.
- Dimensional analysis: units are text that is drawn; the only check is the warning for a flow between stocks written in different units.
- Arrows for what an auxiliary or a rate reads (the information links of the usual notation): the reading is in the formulas and the table of flows.
- Stocks as expressions of other stocks, flows named in expressions, and an initial value that is an expression.
- Any claim that the numbers describe a real system.

## Layout

Specified in `standard/presentation/rendering-stock-flow.md`: the layers, the columns, the pipes and their lanes, the valves and tags, the circles, the tables and the plots.
