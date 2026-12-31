# Emissions inventory documentation (`emissions.inventory@1`)

Catalogue entry C157, "Emissions inventory documentation" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contracts are VW07 and VW08, the ones the entry lists. Use: "Emissions inventory arithmetic with declared factors boundaries units and evidence". Included: "Emissions-inventory documentation with explicit organisational/period boundaries, activity data, sourced factors, units and transparent multiplication/aggregation". Excluded: "Automatic legal reporting, certified GHG inventories, bundled universal factors or all lifecycle assessment models".
`emissions.inventory@1` draws **the boundary** the author wrote (organisation, period, approach), **a table of the activities** with the multiplication across each row (amount, times a factor, equals kg CO2e, equals t CO2e) and the evidence, **the totals** per scope and overall, and **a table of the factors** with their sources. It records **the author's arithmetic**: every number is the product, the sum or the rounding of numbers the author wrote, and the picture says **Documentation of the author's arithmetic.** It **supplies no factor**, **converts no unit**, **reports nothing**, **certifies nothing**, compares nothing with a target or another period and judges no total.

Where the catalogue entry or the scope text leaves a choice, the **narrower reading** is taken and written here: the scope (1, 2, 3) is a label only (it decides which total a value is added to and nothing else); an activity uses **at most one** factor; amounts and factor values are **never negative** (no removals); the only emission quantity is CO2-equivalent in kilograms (other gases, uncertainty and global-warming-potential tables are not modelled); the unit of an activity must equal the unit of its factor **as written** (ignoring capital letters and extra spaces), otherwise nothing is computed.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the boundary, the tables and the lists |
| `object` with kind `activity` | An **activity**: a row of the table of activities (numbered A1, A2 in the order written) |
| `object` with kind `factor` | A **factor**: a row of the table of factors (numbered F1, F2 in the order written) |
| `assoc` with kind `uses`, **from an activity to a factor** | The **use link**: it fills the factor cell of the activity's row and raises the factor's "Used by" count. It is not drawn as a line |
| `note` | A note of the drawing. It stands to the right |

No role was added. The kind is written on the element (`metadata.x_emissions.kind`) and is **required**: an element with no kind is not counted.

A **factor** (`metadata.x_emissions` on an `object`; the title is the name of the factor):

| Part | Meaning |
|---|---|
| `kind` | `factor` |
| `value` | kilograms of CO2-equivalent for **one** unit named by `per`: a non-negative number or text of at most **6 digits before the point and 6 after it** |
| `per` | text: the unit one value refers to (`kWh`, `litre`) |
| `source` | text: where the author took the value from |
| `year` | a whole number of exactly 4 digits: the year the value is for |

An **activity** (`metadata.x_emissions` on an `object`; the title says what it is):

| Part | Meaning |
|---|---|
| `kind` | `activity` |
| `scope` | `1`, `2` or `3` (a number or the text `1`, `2`, `3`): a label only |
| `amount` | a non-negative number or text of at most **12 digits before the point and 3 after it** |
| `unit` | text: the unit the amount is in |
| `evidence` | text: what the amount was taken from |

A **use link** is an `assoc` from an activity to a factor with `metadata.x_emissions.kind` `uses` (optional when written; another kind is an error).

**The view options** (all drawn as written; each is required to be complete, see the diagnostics):

| Option | Meaning |
|---|---|
| `organisation` | text: the organisational boundary |
| `period_start` | a date written year-month-day (`2025-01-01`) that is a real calendar day |
| `period_end` | a date of the same form, **not before** `period_start` |
| `approach` | text: the consolidation approach |

**Limits:** at most **40 activities** and **20 factors** are counted, in the order written; the others are an error, are written under "Not counted" and are not in any total. Names, titles and units are compared ignoring capital letters and extra spaces.

## What is derived

Only these. All arithmetic is **exact decimal arithmetic** on the numbers written (whole numbers of millionths and billionths: nothing is a binary fraction).

| Value | Rule |
|---|---|
| n, m | the number of counted activities and counted factors; the caption reads `n activities, m factors` (`1 activity`, `1 factor`) |
| kg CO2e of an activity | `amount x factor value`, written in full with no trailing zeros (up to 9 decimals). Computed only when the activity uses a factor, the amount and the factor value are read, and the two units agree |
| t CO2e of an activity | `kg CO2e / 1000`, **rounded half away from zero to three decimals** (always written with three decimals) |
| A total (scope 1, 2, 3, and the overall total) | the **sum of the unrounded kg CO2e** of the computed activities of that scope (all of them for the overall total), then **one** rounding to tonnes as above. A total is **never** a sum of rounded values |
| "No valid scope" row | present only when an activity with a missing or wrong scope was computed; its value is in the overall total only |
| Activities, Computed (in a total) | how many counted activities carry that scope, and how many of them were computed |
| Used by (a factor) | the number of counted activities that use it |

**Worked numbers** (case `emissions-worked`). Two factors: Natural gas 0.184 kg CO2e per kWh, Diesel 2.68 kg CO2e per litre. Activities (all scope 1): Oven gas 48200 kWh, Delivery van 3150.5 litre, Pilot light 0.5 kWh. Oven gas: 48200 x 0.184 = **8868.8 kg CO2e** = 8868.8 / 1000 = 8.8688 t, rounded **8.869 t CO2e**. Delivery van: 3150.5 x 2.68 = **8443.34 kg** = 8.44334 t = **8.443 t**. Pilot light: 0.5 x 0.184 = **0.092 kg** = 0.000092 t = **0.000 t**. Scope 1 total: 8868.8 + 8443.34 + 0.092 = **17312.232 kg** = 17.312232 t = **17.312 t CO2e** (the rounded values 8.869 + 8.443 + 0.000 would give 17.312 here, but that is not the rule: in `emissions-rounding` they differ).

## The diagnostics

Prefix `SBN-EMISSIONS-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges an activity, a factor or a total.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `SBN-EMISSIONS-KIND` | an element with a kind other than `activity` or `factor`; a use link with a kind other than `uses` (neither is counted) | | an element with no kind (not counted) |
| `SBN-EMISSIONS-NAME` | | | an activity or a factor with no title |
| `SBN-EMISSIONS-SCOPE` | a scope that is not 1, 2 or 3 | | no scope |
| `SBN-EMISSIONS-AMOUNT` | an amount that is not a non-negative number inside the digit limits | | no amount |
| `SBN-EMISSIONS-UNIT` | | | an activity with no unit |
| `SBN-EMISSIONS-EVIDENCE` | | | an activity with no evidence |
| `SBN-EMISSIONS-FACTOR` | a value that is not a non-negative number inside the digit limits; a year that is not 4 digits | | a factor with no value, no `per`, no source or no year |
| `SBN-EMISSIONS-NOFACTOR` | | an activity that uses no factor (listed as "no factor"; no emissions are computed for it) | |
| `SBN-EMISSIONS-MISMATCH` | the unit of an activity differs from the `per` of its factor (not computed, nothing converted) | | |
| `SBN-EMISSIONS-LINK` | a use link that does not run from a counted activity to a counted factor; a second factor for one activity (the first link written is used, the others are not counted) | | |
| `SBN-EMISSIONS-BOUNDARY` | | | no `organisation`; no `approach` |
| `SBN-EMISSIONS-PERIOD` | a `period_start` or `period_end` that is not a real date year-month-day; an end before the start | | no `period_start`; no `period_end` |
| `SBN-EMISSIONS-DUPLICATE` | | two activities or two factors with one title (both are counted) | |
| `SBN-EMISSIONS-LIMIT` | more than 40 activities or more than 20 factors (the others are not counted) | | |
| `SBN-EMISSIONS-OUTSIDE` | an activity or a factor written inside another element (the inner one is still counted) | | |
| `SBN-EMISSIONS-EMPTY` | | no element at all | |

There is **no diagnostic** about the size of a value, about a factor that no activity uses, about a scope that has no activity, about the total, about the year of a factor against the period, or about the source text.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: any bundled or suggested emission factor; converting between units; gases other than the one CO2-equivalent number; uncertainty, data quality or global-warming-potential tables; removals (negative amounts); targets, intensities, comparisons between periods or between organisations; legal reporting formats; certification or verification statements; life-cycle models; a factor that depends on the activity (several factors for one activity); links to other records.
