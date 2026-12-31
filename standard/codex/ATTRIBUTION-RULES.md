# Multi-touch attribution record (`attribution.record@1`)

Catalogue entry C160, "Multi-touch attribution record" (new, added after C159; cloned field for field from C159 "Cohort retention matrix", which was itself cloned from C068 "Kano model", so it reuses their element, relation, view, module and capability ids: EL07, EL13, EL14, EL28; RL43, RL54; VW06, VW08; AP01 to AP09, AP11, AP12, AP14; K01 to K05, K08, K09, K11, S01, S03, S05). Use: "Customer journeys, conversions and bounded credit-allocation arithmetic". Included: "authored journeys of channel touchpoints ending in a conversion with a value, an authored named attribution model, and the credit each channel receives under that model". Excluded: "choosing or recommending a model, incrementality or causal claims, identity resolution across devices, forecasting and marketing-mix modelling".
`attribution.record@1` draws **a record of customer journeys** and **how the credit for each conversion is shared among the channels that touched it**, under attribution models **the author names**. It records **what the author wrote** and does **only the allocation arithmetic**. It never says which model is right, never claims that a channel caused a conversion and defines no tracking method. Counting is by what was written: it does not know who the customer is, and it never joins two journeys.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the journeys, the credit table, the notes and anything not drawn |
| `container` with `kind` `journey` | **One row**: the journey label (the title), its value and its touches as a left-to-right chain of chips joined by arrows |
| `object` with `kind` `touch`, written inside a journey | **One chip** of that journey's chain: the channel and, when written, the day |
| `note` | A note of the drawing. It stands to the right |

No role was added. A touch is held by its journey the way every `container` holds what is written inside it. **The touches of a journey are in the order written**: the first written is the first touch and the last written is the last touch. A touch outside every journey, a journey inside a journey and an object inside an object are errors.

## Settings

| Option | Meaning |
|---|---|
| `attribution_models` | Text, **required to draw anything**: a comma-separated list chosen from the fixed words `first`, `last`, `linear`, `position` and `decay`, in the order to draw the columns. There is no default model |
| `position_first`, `position_last` | Numbers of percent for the first and the last touch under `position` (each from 0 to 100, together at most 100); required when `position` is listed |
| `decay_half_life` | A number of days above 0; required when `decay` is listed |
| `value_unit` | Text, optional. Drawn after the values of the journeys and in the heading of the credit table, for example `USD` |

On a journey (`metadata.x_attribution`): `kind` (`journey`, optional), `value` (the value of the conversion: a number that is not negative; **1 when not written**, then drawn as `value 1 (default)`) and `note` (text, drawn in the Notes list).
On a touch (`metadata.x_attribution`): `kind` (`touch`, optional), `channel` (text, **exactly as written**), `day` (a number that is not negative: how many days before the conversion; required under `decay`) and `note` (text, drawn in the Notes list).
**A channel is its name exactly as written, capital letters included**: `Email` and `email` are two channels (a warning says so).

## The derived values (the only ones)

For each journey and each listed model, the **share** of each touch (the shares of a journey add up to 100%):

| Model | The share of a touch |
|---|---|
| `first` | 100% to the first touch |
| `last` | 100% to the last touch |
| `linear` | 1 / (the number of touches) each |
| `position` | the first touch `position_first` %, the last touch `position_last` %, each middle touch the rest divided equally: `(100 - position_first - position_last) / (touches - 2)` %. **One touch** gets 100%. **Two touches** have no middle: the two weights are scaled to sum to 100 (`first / (first + last)` and `last / (first + last)`; both 0 gives 50% each) |
| `decay` | each touch has the weight `2 ^ (-day / decay_half_life)`; the share is its weight divided by the sum of the weights of the journey |

The **credit** of a touch is its share times the value of the journey. Per channel and model, the **credit of the channel** is the sum over all journeys of the credits of its touches (a channel touched twice in one journey adds both). A cell reads `credit (percent%)`: the percent is the credit divided by the total of the column, rounded to the nearest whole percent, a half rounded up. The **total** of a column is the sum of the values of the journeys that gave credit in it, and the total row also says how many journeys that is. Credits are written rounded to two decimals, a half rounded up, without trailing zeros. Channels are in the order of first appearance and models in the order listed. The **caption** reads `j journeys, t touches, m models` (`1 journey`, `1 touch`, `1 model`).
A journey that cannot be worked out under a model (a touch without a readable `day` under `decay`) is **left out of that column**, and a line under the table says so. A model whose settings are missing or wrong is **left out** and a line says so.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-ATTRIBUTION-MODELS` | error | an unknown model word, or a model listed twice |
| `SBN-ATTRIBUTION-MODELS` | draft warning, review error | no `attribution_models` at all |
| `SBN-ATTRIBUTION-WEIGHTS` | error | a weight that is not a number from 0 to 100, or two weights above 100 together |
| `SBN-ATTRIBUTION-WEIGHTS` | draft warning, review error | `position` listed without both weights |
| `SBN-ATTRIBUTION-HALFLIFE` | error | a half-life that is not a number above 0 |
| `SBN-ATTRIBUTION-HALFLIFE` | draft warning, review error | `decay` listed without a half-life |
| `SBN-ATTRIBUTION-DAY` | error | a day that is negative or not a number |
| `SBN-ATTRIBUTION-DAY` | draft warning, review error | a touch with no `day` while `decay` is listed |
| `SBN-ATTRIBUTION-VALUE` | error | a value that is negative or not a number (the journey gives no credit) |
| `SBN-ATTRIBUTION-CHANNEL` | warning | channel names that differ only by capital letters |
| `SBN-ATTRIBUTION-CHANNEL` | draft warning, review error | a touch with no channel (drawn as `(no channel written)`) |
| `SBN-ATTRIBUTION-KIND` | error | a kind other than `journey` on a container or other than `touch` on an object |
| `SBN-ATTRIBUTION-OUTSIDE` | error | a touch outside every journey, a journey inside a journey, or an object inside an object |
| `SBN-ATTRIBUTION-DUPLICATE` | warning | two journeys with the same title ignoring capital letters |
| `SBN-ATTRIBUTION-EMPTY` | warning | no journey, or a journey with no touch |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about a sample size, the choice of a model or a "dominant" channel.

## Not in version 1

Data-driven models (Shapley value, Markov chains, logistic models), incrementality tests, cross-device identity, view-through windows, spend and return on spend, and forecasting.

The picture and its arithmetic are in `standard/presentation/rendering-attribution.md`.
