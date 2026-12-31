# Scenario calculations (`scenario.calc@1`)

Catalogue entry C150, "Scenario calculations" (an existing entry: only its `profiles` list is set; nothing is added or renumbered). Its included wording is "Deterministic what-if scenarios, parameter sweeps and comparison of results from accepted calculators/engines"; its excluded wording is "A universal optimiser, Monte Carlo uncertainty without a selected distribution model or AI-invented calculations". Where this file had to interpret, it took the **narrower** reading and says so under "Readings that were narrowed" below.
`scenario.calc@1` draws **a small, fully authored calculation**: its **inputs**, its **calculations** (formulas over the inputs), **named scenarios** that each set some inputs to other values, **parameter sweeps** (one input from a number to a number in at most 200 points) and **observed values** (a result a person got from another tool, written with the name of that tool). It **computes with the built-in expression language only** (`project/sbn/packages/profiles/src/expression.ts`: numbers, names, `+ - * / ^`, unary minus, parentheses and the functions `min max abs sqrt exp ln floor ceil round pow`; no assignment, no loops, no strings, no host access) and **states the values it used**. An observed value is **never trusted and never fed back**: it is drawn next to the computed value with the difference, and nothing else is done with it. The profile does not call any other calculator.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the inputs table, the results table, one sweep table with a small plot for each sweep, the notes and anything not drawn |
| `object` with `kind` `input`, written **outside every scenario** | An **input**: a row of the inputs table (name, label, unit, the value written, and the value each scenario uses) and a row of every sweep table it is not |
| `object` with `kind` `calc`, written **outside every scenario** | A **calculation**: a row of the results table (name, label, unit, the formula) and a column of every sweep table |
| `container` with `kind` `scenario` | A **scenario**: a column of the inputs table and of the results table; its title is its name |
| `object` with `kind` `override`, written **inside a scenario** | An **override**: it sets one input to another number in that scenario |
| `object` with `kind` `observed`, written **inside a scenario or outside every scenario** | An **observed value** of one calculation, in that scenario's column or, outside every scenario, in the **base** column |
| `object` with `kind` `sweep`, written **outside every scenario** | A **sweep** of one input over a range of numbers: a table and a small plot |
| `note` | A note of the drawing. It stands to the right |

No role was added. The base column (the inputs as written) is always the first column of both tables; the scenarios follow in the order written. **A scenario is a container**, so its overrides and observed values are written inside it, the way every `container` holds what is written inside it. An input, a calculation or a sweep inside a scenario, an override outside a scenario, a scenario inside a scenario and an object inside an object are errors.

## Settings

This profile has **no view option**: everything is written on the elements (`metadata.x_scenario`).

| On | Key | Meaning |
|---|---|---|
| a scenario (`container`) | `kind` | `scenario` (optional) |
| | `note` | text, listed in the Notes |
| an `input` | `name` | the name used in formulas: a letter or `_`, then letters, digits or `_` (`[A-Za-z_][A-Za-z0-9_]*`); **required** |
| | `value` | a number; **required** |
| | `unit` | optional text, drawn after the name |
| | `note` | optional text |
| a `calc` | `name` | as for an input; **required** |
| | `formula` | the expression, at most 500 characters; **required** |
| | `unit`, `note` | optional text |
| an `override` | `input` | the `name` of an input; **required** |
| | `value` | a number; **required** |
| | `note` | optional text |
| an `observed` | `calc` | the `name` of a calculation; **required** |
| | `value` | the number the other tool gave; **required** |
| | `tool` | the name of that tool, text; **required** |
| | `note` | optional text |
| a `sweep` | `input` | the `name` of an input; **required** |
| | `from`, `to` | numbers; **required**; they must differ |
| | `step` **or** `points` | exactly one of them; **required** |
| | `plot` | optional: the `name` of the calculation to draw (default: the first calculation written that can be computed) |
| | `note` | optional text |

The `title` of an input, a calculation or a sweep is a **label** drawn under its name (optional). The title of a scenario is its name. A **value is a number, never an expression**: an optional minus, digits with an optional decimal part and an optional exponent (`0.07`, `-5`, `1e3`). Formulas are the only place for arithmetic.

**Names are matched exactly, capital letters counting** (`Price` and `price` are two names), because the expression module matches its symbols exactly. Inputs and calculations **share one set of names**: a second use of a name (an input first, then the calculations) is an error and that element is left out. A name that is also the name of a function (`min`, `ln`) is allowed: the module tells a call from a name by the parenthesis. Scenario titles are compared ignoring capital letters and extra spaces (only to warn about a repeat).

## The derived values (the only ones)

1. **The order of the calculations.** Every calculation may read inputs and other calculations. They are computed in an order in which each comes after the calculations it reads (`dependencyOrder` of the module; a calculation that reads a name that is neither an input nor a calculation is an error and is not computed). **A cycle** (a reads b, b reads a; a calculation that reads itself) is an error, and **every calculation on the cycle is not computed**; one that reads a calculation that was not computed has no value either, and says so.
2. **One column.** The base column computes every calculation with the inputs as written. A scenario column computes them again with the inputs it sets replaced by its overrides and the others as written. A calculation whose value cannot be found (a division by zero, the logarithm of a number that is not positive, the square root of a negative number, a result that is not a finite number, or a read of a value that was not computed) is **not computed**: its cell reads `n/a` and a line under the picture says why. **A value that could not be computed is never drawn as a number.**
3. **Six significant digits.** A computed value is drawn with the module's `formatNumber`: rounded to 6 significant digits, trailing zeros dropped, a plain minus sign, no exponent from 0.000001 up to (not including) 1e15, never `-0`. Inputs, overrides, observed values and the numbers `from`, `to` and `step` of a sweep are drawn **as written**; the values of a sweep's own points are computed numbers and use `formatNumber`.
4. **Sweeps.** A sweep takes the **base** values of every input except the swept one. Its points are
   - with `step` s (not zero, and with the sign of `to - from`): `count = floor((to - from) / s + 0.000000001) + 1` points, point k being `from + k x s` (**never repeated addition**); `to` is a limit that is not passed: from 0 to 1 in steps of 0.3 gives 0, 0.3, 0.6, 0.9 (four points); from 10 to 4 in steps of -2 gives 10, 8, 6, 4;
   - with `points` p (a whole number from 2): p points, point k being `from + k x (to - from) / (p - 1)` and the last point being exactly `to`: from 0 to 1 in 4 points gives 0, 0.333333, 0.666667, 1.
   **At most 200 points.** A sweep that would have more is an error and is **not drawn** (it is never cut to 200). The sweep table has one row for each point: the value of the input, then every calculation computed with it. The small plot draws **one** calculation (the `plot` one) against the input: a point that was not computed is a **gap in the line**, never a zero.
5. **Observed values and the difference.** An observed value is drawn in the cell of its calculation and its column as `observed V (tool)` and, under it, `difference D`, where **D = observed value minus the computed value as it is drawn** (the computed value rounded to 6 significant digits), written with `formatNumber` and an explicit plus sign when it is positive (`+5.5`, `-0.003333`, `0`). When the calculation was not computed the difference reads `n/a`. The difference is a number and nothing more: **no tolerance, no match or mismatch, no good or bad**. The observed value is **not** an input of anything.
6. **The caption** reads `i inputs, c calculations, s scenarios` (`1 input`, `1 calculation`, `1 scenario`): i counts the inputs that are read, c the calculations that are read (with or without a value), s the scenarios that are read; **the base column is not a scenario**.

**Worked numbers** (case `scenario-calc-worked`). Inputs `price` 20 (USD), `units` 100, `discount` 0.1, `cost` 12 (USD). Calculations, in the order written: `revenue = price * units * (1 - discount)` (USD), `spend = cost * units` (USD), `profit = revenue - spend` (USD), `margin = profit / revenue`. Scenarios: `Bigger discount` sets `discount` to 0.2; `Lower cost` sets `cost` to 10.

| | Base | Bigger discount | Lower cost |
|---|---|---|---|
| revenue | 20 x 100 x 0.9 = **1800** | 20 x 100 x 0.8 = **1600** | **1800** |
| spend | 12 x 100 = **1200** | **1200** | 10 x 100 = **1000** |
| profit | 1800 - 1200 = **600** | 1600 - 1200 = **400** | 1800 - 1000 = **800** |
| margin | 600 / 1800 = **0.333333** | 400 / 1600 = **0.25** | 800 / 1800 = **0.444444** |

Observed values (tool `Spreadsheet`): the base margin 0.33, difference 0.33 - 0.333333 = **-0.003333**; the `Bigger discount` profit 400, difference **0**; the `Lower cost` revenue 1805.5, difference 1805.5 - 1800 = **+5.5**. Sweep `discount` from 0.1 to 0.3 in steps of 0.1: `(0.3 - 0.1) / 0.1 + 0.000000001` floors to 2, so **three points**, 0.1, 0.2 and `0.1 + 2 x 0.1` (which is 0.30000000000000004 and is drawn **0.3**); revenue 1800, 1600 and **1400** (20 x 100 x 0.7 is 1399.9999999999998 and is drawn 1400), profit 600, 400, 200, margin 0.333333, 0.25 and 200 / 1400 = **0.142857**. The caption is `4 inputs, 4 calculations, 2 scenarios`.
Further numbers: `round(2.5)` is 3 and `round(-2.5)` is -3 (a half away from zero); `-2^2` is -4; `2^3^2` is 512; `min(1, 2, 3)` is 1; 2 / 3 is drawn 0.666667; 1234567 is drawn 1234570; 0.0000012345678 is drawn 0.00000123457 and 0.0000001 is drawn 1e-7.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-SCENARIO-KIND` | error | a kind on a container other than `scenario`; a kind on an object that is not `input`, `calc`, `sweep`, `override` or `observed` |
| `SBN-SCENARIO-KIND` | draft warning, review error | an object with no kind (it is not read and is listed) |
| `SBN-SCENARIO-INPUT` | error | a name that is not a valid name; a name used twice (the second element is left out); a `value` that is not a number |
| `SBN-SCENARIO-INPUT` | draft warning, review error | an input with no name or no value |
| `SBN-SCENARIO-CALC` | error | a name that is not valid or is used twice; a formula that does not read (the message gives the character); a formula that reads a name that is neither an input nor a calculation; a cycle |
| `SBN-SCENARIO-CALC` | draft warning, review error | a calculation with no name or no formula |
| `SBN-SCENARIO-EVAL` | error | a calculation that cannot be computed in the base or in a scenario (division by zero, the logarithm of a number that is not positive, the square root of a negative number, a result that is not finite). Only the first failure of a chain is named: a calculation that reads it says so in the lines under the picture |
| `SBN-SCENARIO-EVAL` | warning | a calculation that cannot be computed at some points of a sweep (the cell reads `n/a`; a sweep may pass through zero on purpose) |
| `SBN-SCENARIO-SCENARIO` | warning | two scenarios with the same title ignoring capital letters; a scenario that sets no input (it repeats the base) |
| `SBN-SCENARIO-SCENARIO` | draft warning, review error | a scenario with no title (it is left out and listed) |
| `SBN-SCENARIO-OVERRIDE` | error | an input that is not an input (unknown, or a calculation); a value that is not a number; the same input set twice in one scenario (the second is left out) |
| `SBN-SCENARIO-OVERRIDE` | draft warning, review error | an override with no input or no value |
| `SBN-SCENARIO-SWEEP` | error | an input that is not an input; `from` or `to` or `step` that is not a number; `from` equal to `to`; `step` that is zero or does not move from toward `to`; `points` that is not a whole number from 2; both `step` and `points`; more than 200 points; a `plot` that is not a calculation. The sweep is left out and listed |
| `SBN-SCENARIO-SWEEP` | draft warning, review error | a sweep with no input, no `from`, no `to`, or neither `step` nor `points` |
| `SBN-SCENARIO-OBSERVED` | error | a `calc` that is not a calculation; a `value` that is not a number; a second observed value of one calculation in one column (the second is left out) |
| `SBN-SCENARIO-OBSERVED` | draft warning, review error | an observed value with no `calc`, no `value` or no `tool` |
| `SBN-SCENARIO-OUTSIDE` | error | an input, a calculation or a sweep inside a scenario; an override outside every scenario; a scenario inside a scenario; an object inside an object |
| `SBN-SCENARIO-EMPTY` | warning | no input; no calculation |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** An input that is left out because its value is missing (or wrong) is already reported once: the calculations that read it simply have no value, and an override or a sweep of it is left out and listed without a second diagnostic. **There is no diagnostic about whether a result is good, bad, likely or close to an observed value**, and none about the number of scenarios or sweeps.

## Not in version 1

Optimisers and goal seeking; Monte Carlo and probability distributions of any kind; calling an external calculator or any host function; sweeping two inputs at once; sweeping a scenario or a calculation; several plotted calculations in one plot; sensitivity ranking; units conversion or unit checking (a `unit` is text that is drawn); text, true/false and date values; scenarios that inherit from other scenarios; formulas in an input, an override or an observed value; user-defined functions; a tolerance or a pass mark for an observed value; and any claim about what a result means.

## Readings that were narrowed

- A **sweep runs over the base inputs** (not over a scenario) and varies one input; the other values are the base values.
- A **scenario holds overrides of inputs only**: it cannot change a formula.
- An **observed value belongs to one calculation in one column**; it is drawn, never used.
- **The difference is observed minus computed**, computed as it is drawn (6 significant digits), so that what a reader sees adds up.
- A **sweep with more than 200 points is an error and is not drawn**, never truncated.
- `points` is the number of points **including both ends** (at least 2); `step` never passes `to`.
- A **name matches exactly**; a **value is a number**; formulas are limited to the expression module (500 characters, nesting depth 64).

The picture and its arithmetic are in `standard/presentation/rendering-scenario-calc.md`.
