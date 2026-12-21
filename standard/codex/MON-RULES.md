# Monitoring and event management (`mon.board@1`)

Catalogue entry C113, "Monitoring and event management". `mon.board@1` draws **one monitoring snapshot**: what a set of named **sources** reported at one moment, how each reading compares with the **thresholds the author wrote**, how **old** each reading was, and the **events** the author lists. It records **numbers and texts the author supplies**. It ingests nothing, stores no time series, takes no action, and never says that a system is healthy or broken beyond the fixed comparison words `ok`, `warning` and `critical`.

## What this version covers, and what it does not

The catalogue entry includes "Read-only monitoring/event feed display, source identities, timestamps, freshness, thresholds and derived views" and excludes "An observability ingestion backend, high-volume time-series database or automatic remedial control". DDN is a notation, so **this profile writes down readings; it collects and decides nothing**. The names, numbers, times and notes are **text or numbers the author writes, drawn as written**. Times are never parsed, compared or converted.

**Not in version 1:** ingestion of live data, time series or history, trends and forecasts, rates and aggregation functions, alert routing, automatic remedies, parsing of timestamps, anomaly detection, service-level or error-budget arithmetic (a later service-level review profile is meant to cover that), and any health score or average.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The snapshot**: the header band, the Sources section, the Events section, the caption |
| `object` element (`x_mon.kind source`, or no kind) | A **source**: one row of the Sources table, in the order written |
| `object` element (`x_mon.kind event`) | An **event**: one row of the Events table, in the order written |
| `note` | A note of the drawing. It stands to the right. It is not a source or an event |

No role was added and the profile has no relation. An `object` whose kind is neither `source` nor `event` is an error; it is listed under a last heading, `Kind not understood`, with the kind as written, and counted nowhere.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `mon_board`, `mon_asof`, `mon_stale` and `mon_note` are all prefixed, because plain names such as `scale`, `unit` and `max` belong to other profiles. No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `mon_board` | text | The name of the snapshot as written, for example `Production, evening check`. Drawn in the header band. Required |
| `mon_asof` | text | The moment the snapshot represents, as written, for example `2026-12-20 21:30 UTC`. Never parsed. Drawn in the header band. Required |
| `mon_stale` | number | Optional. A finite number above 0: minutes. A reading older than this is `stale`. When absent no freshness word is drawn |
| `mon_note` | text | Optional. A note as written, drawn in the band |

On a **source** (`metadata.x_mon`), all optional: `kind` (`source`; a missing kind is accepted), `value` (a finite number: the reading), `unit` (text as written), `age` (a finite number, not negative: how many minutes old the reading was at the snapshot), `observed` (text as written: the reading's own time, drawn in a smaller line), `warn` and `crit` (finite numbers: thresholds), `bad` (`above` or `below`: which side of a threshold is bad; `above` when absent), `min` and `max` (finite numbers: the gauge range) and `note`. The **title** of the element is the source's identity as written, for example `db-primary / cpu`.

On an **event**: `kind` (`event`, required to make the element an event), `time` (text as written), `source` (text matched to a source title), `severity` (`info`, `warning` or `critical`; missing is allowed and drawn blank) and `note`. The **title** is the event message.

A number written as text (for example `"high"`) is an error, and is drawn as written.

## The state of a source

Every number is first **rounded to 12 significant digits** (so that `0.1 + 0.2` is `0.3`), then compared. For a source with a `value` and at least one threshold:

| `bad` | `critical` when | else `warning` when | else |
|---|---|---|---|
| `above` (or absent) | `value >= crit` (and `crit` is written) | `value >= warn` (and `warn` is written) | `ok` |
| `below` | `value <= crit` (and `crit` is written) | `value <= warn` (and `warn` is written) | `ok` |

A value **exactly on** a threshold is therefore the **worse** state. A source with no value, or no threshold, or an unusable `bad` word, has **no state word**. The state is drawn as a white chip with a coloured outline and a coloured dot (`ok` green, `warning` amber, `critical` red) with the word inside.

## Freshness

`stale` when `mon_stale` and `age` are both usable and `age > mon_stale`; `fresh` when both are usable and `age <= mon_stale`; no word otherwise (no `mon_stale`, no `age`, an `age` that is not a usable number). The word is drawn as a chip under the age (`fresh` green, `stale` amber). The age is drawn as `n min`.

## The gauge

The gauge range is `min` to `max`. `min` defaults to **0**. `max` defaults to the **nice maximum** of the **largest of 0, `value`, `warn` and `crit`**: the same rule as the axis of the burndown chart. The step is the smallest of 1, 2 or 5 times a power of ten for which at most 5 steps reach the largest number; the maximum is the step times the number of steps (at least one step). With nothing above 0 the maximum is 1. So 85 gives 100, 7 gives 8 and 94 gives 100.

A range whose `min` is **not less than** its `max` (written or defaulted) is an error; that source has no bar (the words `no scale` are drawn instead).

The **position** of a number on the bar is `(number - min) / (max - min)`, clamped to 0..1, of the bar's width. The bar has a **filled part** from the left end to the value and a **marker** (a small triangle above the bar) at the value. A value outside the range is drawn **clamped to the end** of the bar with the words `off scale` beside the marker. `warn` and `crit` are drawn as a thin **tick** on the bar (amber and red); a threshold outside the range has no tick and its label ends with `(off scale)`. Under the bar stand small labels: the minimum at the left, the maximum at the right, `warn n` and `crit n` under their ticks; a label that would touch another moves to the next line down.

## The only derived values

The **state** of each source, its **freshness** word, its **gauge range** and the **caption** `n sources: o ok, w warning, c critical, s stale; e events`. A count of zero is left out, and so is a part that does not apply (no sources: no `sources` part; no events: no `events` part; nothing written at all: `0 sources`). Numbers are shown with **at most 4 decimals**, trailing zeros removed. There is **no health score, no average, no trend, no forecast and no alert**.

## Diagnostics

| Code | When |
|---|---|
| `DDN-MON-BOARD` | No `mon_board`, or no `mon_asof`: a warning while drafting, an error in a review |
| `DDN-MON-KIND` | A kind that is neither `source` nor `event`: an error. A missing kind is accepted (as a source) |
| `DDN-MON-VALUE` | A `value`, `age`, `warn`, `crit`, `min`, `max` or `mon_stale` that is not a finite number, a negative `age`, or a `mon_stale` that is not above 0: an error. A source with no `value`: a warning |
| `DDN-MON-THRESHOLD` | With `bad` above, `warn` greater than `crit`; with `bad` below, `warn` less than `crit` (when both are written): an error. A `bad` word that is not `above` or `below`: an error |
| `DDN-MON-RANGE` | `min` not less than `max`: an error |
| `DDN-MON-SEVERITY` | A `severity` that is not `info`, `warning` or `critical`: an error |
| `DDN-MON-SOURCE` | An event whose `source` matches no source title (ignoring capital letters and spaces at both ends): a warning |
| `DDN-MON-DUPLICATE` | Two sources with the same title (compared as above): a warning |
| `DDN-MON-EMPTY` | No source and no event: a warning |

There is deliberately **no diagnostic about how many sources or events there are**, and none that claims that anything is healthy or broken.

## Drawn labels

The column headings, the section headings, `As of`, `Stale after`, `min`, the words `ok`, `warning`, `critical`, `fresh`, `stale`, `info`, `warn`, `crit`, `off scale`, `no scale`, `none written` and the caption words are drawn in English and cannot yet be translated (the same open point as the earlier types).
