# Flow metrics (`flow.metrics@1`)

Catalogue entry C048, "Flow metrics". `flow.metrics@1` draws one page that shows how work is flowing:
four figures (work in progress, throughput, average cycle time, oldest age) and a bar for each work item.
Everything is computed **only from the dates the author wrote**. Nothing is guessed: not a missing start, not
a queue time, not a forecast.

## Elements

| Item | Drawn as |
|---|---|
| `object` | A **work item**: one bar in the list under the figures |
| `note` | A note beside the picture |

There are no connectors. Items are written at the top level of the view, one `element ... as object` each.

## The observation cutoff

The view option `projection.options.cutoff` is a date (`YYYY-MM-DD`). **It is required.** Every figure is as of
that day. A date is never read from a clock. A view without a cutoff gives `SBN-FLOW-CUTOFF`: an **error** when the
file is checked as finished (review level), a **warning** while it is a draft, so that a new, empty view can still be
edited. The picture shows a line asking for a cutoff instead of the figures.

The option `projection.options.window_start` is the first day of the **throughput window**. Without it, the
window starts on the earliest `arrived` date among the items that are drawn; if no item has an arrival, on the
earliest date of any kind among them; if there is none, on the cutoff. A `window_start` after the cutoff is the
error `SBN-FLOW-DATES` and is not used.

## Settings (`metadata.x_flow`, on a work item)

| Field | Meaning |
|---|---|
| `arrived` | The day the item was requested or first seen. Optional |
| `started` | The day work began. Optional |
| `finished` | The day work ended. Optional. Written once (a list of two dates is the error below) |
| `class` | Text such as `bug` or `feature`; it chooses the bar colour. Optional |

A date is a real calendar day written `YYYY-MM-DD`.

## Status is derived

| Status | When |
|---|---|
| waiting | `arrived` and no `started` |
| in progress | `started` and no `finished` |
| done | `finished` (with a `started`) |
| no dates | none of the three dates: listed with "(no dates)", counted nowhere |

An item with a date **after the cutoff** is **ignored**: not counted, not drawn, with the warning
`SBN-FLOW-AFTERCUTOFF`. An item with an error in its dates (below) is listed with "(check its dates)", has no
bar and is counted nowhere.

## The four figures

Days are **whole calendar days**: the later date minus the earlier date, so the same day is 0. There is no
weekend or holiday calendar.

| Figure | Meaning |
|---|---|
| **WIP** | The number of items in progress at the cutoff |
| **Throughput** | The number of items finished in the window: `window_start` <= finished <= cutoff, both ends included. The tile also says the window length in days: cutoff minus window start |
| **Average cycle time** | For the items finished in the window, the mean of finished minus started, in days, to one decimal place with halves rounded up (a sum of 29 days over 5 items is 5.8; 11 over 2 is 5.5). `n/a` when no item finished in the window |
| **Oldest age** | For the item in progress with the earliest start: cutoff minus started, in days, with its title. If two items started the same day, the one written first. `n/a` when nothing is in progress |

Items that finished before the window starts are drawn but not counted.

## The bar list

One horizontal bar for each item, in the order written, on one shared day axis that runs from the earliest
date shown (or the window start, if earlier) to the cutoff. A done item is a bar from its start to its finish
(at least 2 pixels wide, so a same-day item is still seen). An item in progress is a bar from its start to the
cutoff with an arrow end. A waiting item is a thin outlined stub at its arrival day. A dashed line marks the
cutoff. The axis has a tick and a date at a step chosen so that ticks are at least 72 pixels apart.

**Colour by class.** The classes are taken in the order they first appear in the list and given, in turn, the
colours blue, amber, green, purple, pink and teal, starting again after six. An item with no class is slate grey.
A key below the list names each class and its colour.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-FLOW-CUTOFF` | error (review), warning (draft) | the view has no `cutoff` |
| `SBN-FLOW-DATES` | error | a date is not a real `YYYY-MM-DD` day (the cutoff and the window start too); an item has `finished` but no `started`; it finishes before it starts; it has two finish dates (`finished` written as a list of two); the window starts after the cutoff |
| `SBN-FLOW-AFTERCUTOFF` | warning | an item has a date after the cutoff and is ignored |

## Not included in this version

- **Forecasts** of any kind, and any claim that a figure guarantees a future result.
- **Queue time**, or any other time the author did not write down. Arrival is shown, but no time between
  arrival and start is calculated.
- **Reopened items.** An item finishes once; a second finish date is an error, not a guess about what it meant.
- **Percentiles and cumulative-flow charts.**
- **Weekend and holiday calendars.** Every calendar day counts.

The drawing arithmetic is in `standard/presentation/rendering-flow-metrics.md`.

Gallery example: `website/examples/basics/151-flow-metrics.sbnd`.
