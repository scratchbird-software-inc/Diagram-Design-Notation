# Service-level review (`slr.review@1`)

Catalogue entry C116, "Service-level and performance reviews". `slr.review@1` draws **one service-level review**: the objectives or agreed levels the author lists, the measurement window each applies to, the observations the author supplies, and the **explicit comparison** of each observation with its target. It records and compares **numbers the author gives**. It never reads or interprets a contract, never computes a penalty, credit or fee, never ranks suppliers, and never says that a service is good or bad beyond the fixed words `met` and `missed`.

## What this version covers, and what it does not

The catalogue entry includes "Service-level objectives/agreements as records, measurement windows and supplied availability/latency/error observations; explicit calculations" and excludes "Automatically interpreting contracts or a universal SLA penalty engine". An objective here is **a record of what was written down**. All names, texts and words are **text the author writes, drawn as written**.

**Not in version 1:** reading or interpreting contracts, penalties, credits or fees, error-budget burn rates over time, multi-window or rolling calculations, weighting or scoring, supplier ranking, ingestion of raw measurements, and percentiles from raw samples (a percentile figure can only be typed in as `observed`). There is no average across objectives, no score, no percentage of objectives met and no overall verdict.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The review**: the header band, the table of objectives, the caption |
| `object` element (`x_slr.kind objective`, or no kind) | An **objective**: one row of the table, in the order written, numbered 1, 2, 3 |
| `note` | A note of the drawing. It stands to the right. It is not an objective |

No role was added and the profile has no relation. An `object` whose kind is not `objective` is an error (a missing kind is accepted).

## Settings

The view options, written under `projection.options` of the view. **Option names:** `slr_review`, `slr_agreement` and `slr_note` are prefixed, because plain names such as `scale`, `note` and `window` belong to other profiles. No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `slr_review` | text | The name and period of the review as written, for example `Hosting service, November 2026`. Drawn in the header band. Required |
| `slr_agreement` | text | Optional. Which agreement or objective document the objectives are recorded from, as written. Drawn in the band after the word `Agreement:`. Never read or interpreted |
| `slr_note` | text | Optional. A note as written, drawn in the band |

On an **objective** (`metadata.x_slr`), all optional: `kind` (`objective`), `id`, `service`, `window` (the measurement window as written, never parsed), `measure` (for example `availability`), `unit` (for example `%` or `ms`) and `note`, all text as written; `target` (a finite number); `goal` (one of the fixed lowercase words `atleast` or `atmost`: the observation must be at least, or at most, the target; required when a target is written); and **either** `observed` (a finite number the author supplies) **or** the pair `good` and `total` (finite numbers; `good` not negative, `total` greater than 0); `min` and `max` (finite numbers: the ends of the gauge). The **title** is the objective as written.

## The calculations

These are the only calculations. Every comparison and the computed percentage use values **rounded to 12 significant digits** (so that float noise such as 0.1 + 0.2 = 0.30000000000000004 does not decide a result). A number is **displayed** with at most 4 decimals and trailing zeros removed (never `-0`).

1. **Observation.** `observed` when it is written; or, when `good` and `total` are written, **good / total x 100** (rounded to 12 significant digits), drawn with the words `computed from good / total` and the two numbers under it. The unit of a computed observation is `%` unless a `unit` is written. If any of `observed`, `good` or `total` is wrong (see the diagnostics), **there is no observation**.
2. **Result.** `met` when the goal is `atleast` and observation >= target, or the goal is `atmost` and observation <= target (a value **exactly on the target is `met`**); otherwise `missed`. **No result** (no chip) when the target, the goal or the observation is missing or unusable.
3. **Margin.** observation - target, rounded to 12 significant digits, in the same unit, drawn with an **explicit sign** (`+0.05`, `-120`) and the unit; drawn as `0` when the two are equal at 12 significant digits. A margin that is not zero but displays as zero (for example 0.00001) keeps its sign (`+0`, `-0`). No margin when the target or the observation is missing.
4. **Gauge range.** `min` and `max` when written; a missing `min` is 0; a missing `max` is the **nice maximum** of the larger of 0, the target and the observation: with `largest` that number, the step is the first of 1, 2 or 5 times a power of ten (from one power below `largest` up) for which `ceil(largest / step)` is at most 5, and the maximum is `step x ceil(largest / step)` (the rule of the monitoring snapshot and the burndown chart). The range is valid only when `min` is less than `max`.
5. **Caption.** `n objectives` (`1 objective`; `0 objectives`), then a colon and `m met` and `x missed` separated by a comma, **zero counts left out**. An objective with no result counts only in n.

## What is drawn

The **header band** holds the review name, then `Agreement:` and the agreement text, then the note. The **table** has the columns No., Objective, Window, Target, Observed, Gauge, Result, Margin and Note. **Objective** holds the identifier (bold), the objective as written, then `Service:` and the service and `Measure:` and the measure in small type. **Target** holds the symbol `>=` (atleast) or `<=` (atmost), then the number and the unit; a target that is not a number is drawn as written; a goal that is not one of the two words has no symbol. **Observed** holds the number and the unit, and, when computed, the words `computed from good / total`, `good` and its number, `total` and its number in small type. **Gauge** is the gauge of the monitoring snapshot: a bar from the minimum to the maximum, a filled part up to the observation, a **tick** for the target with the label `target` and its number, a **marker** above the bar for the observation, and the labels of the two ends. An observation outside the range is drawn at the nearest end with the words `off scale`; a target outside the range is labelled `target x (off scale)` and has no tick; a range that is not valid draws the words `no scale`. **Result** is a white chip with an outline and a dot (green for `met`, red for `missed`). **Margin** and **Note** are text. Rows grow to hold every word; nothing is cut; the notes stand to the right.

## Diagnostics

| Code | When |
|---|---|
| `DDN-SLR-REVIEW` | No `slr_review`: a warning while drafting, an error in a review |
| `DDN-SLR-KIND` | A kind that is not `objective`: an error. A missing kind is accepted |
| `DDN-SLR-VALUE` | A `target`, `observed`, `good`, `total`, `min` or `max` that is not a finite number, a negative `good`, or a `total` that is not greater than 0: an error (the text is drawn as written) |
| `DDN-SLR-GOAL` | A `goal` that is not `atleast` or `atmost`: an error. A `target` with no `goal`: a warning |
| `DDN-SLR-OBSERVATION` | `observed` written together with `good` or `total`, or only one of `good` and `total`: an error. An objective with a `target` and no observation: a warning |
| `DDN-SLR-RANGE` | `min` not less than `max`: an error |
| `DDN-SLR-WINDOW` | An objective with no `window`: a warning |
| `DDN-SLR-GOOD` | `good` greater than `total`: an error |
| `DDN-SLR-DUPLICATE` | Two objectives with the same `id` text (compared ignoring capital letters and spaces at both ends): a warning |
| `DDN-SLR-EMPTY` | No objective: a warning |

There is **no diagnostic** about the number of objectives, about the wording of any agreement, or about penalties. Nothing is checked against any contract.

## Drawn labels

The words drawn by the renderer (`Agreement:`, `Service:`, `Measure:`, `computed from good / total`, `good`, `total`, `target`, `off scale`, `no scale`, `met`, `missed`, the column headings and the caption) are not translated by the interface languages. This is the same open point as the earlier types.
