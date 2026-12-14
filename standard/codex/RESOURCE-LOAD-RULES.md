# Resource load (`resource.load@1`)

Catalogue entry C054, "Resource assignments". `resource.load@1` draws who is booked when, and where they are
over-booked. It is computed **only from what the author declared**: how much each resource can take in a time
bucket, and which assignments use it, between which dates, and how much. Nothing is levelled, optimised or
inferred.

## Elements

| Item | Drawn as |
|---|---|
| `container` | A **resource**: one row, in the order written, with its title and its capacity |
| `object` indented under a resource | An **assignment**: a bar across the buckets it touches |
| `note` | A note beside the picture |

There are no connectors. An assignment says which resource it uses by being **written indented under it**, in the
same way as a card under a column in `kanban.board@1` (the resource's `members` list in the model). An `object`
written at the top level is under no resource: that is an error, and it is listed under the picture.

## Settings (`metadata.x_load`)

On a resource:

| Field | Meaning |
|---|---|
| `capacity` | A number: how many units the resource can take in one bucket (for example 40 hours a week, or 100 for percent). **Required**, 0 or more |
| `unit` | Text such as `hours` or `%`. Optional; shown after the capacity |

On an assignment:

| Field | Meaning |
|---|---|
| `from` | The first day, `YYYY-MM-DD`, a real calendar day. Required |
| `to` | The last day, `YYYY-MM-DD`. Required. Both `from` and `to` are **included** |
| `amount` | A number, 0 or more: how many units per bucket the assignment uses while it is active. Required |

The element's `title` is the label of the bar. Numbers are read in hundredths (rounded to the nearest hundredth)
so that sums and comparisons are exact, and are shown with up to two decimals, a trailing zero dropped (`40`,
`7.5`, `0.25`).

## Settings on the view (`projection.options`)

| Option | Meaning |
|---|---|
| `bucket` | `day`, `week` or `month`. Default `week`. A week starts on **Monday**; a month is a calendar month |
| `range_start` | The first day shown, `YYYY-MM-DD`. Default: the earliest `from` |
| `range_end` | The last day shown, `YYYY-MM-DD`. Default: the latest `to` |

The columns of the picture are the buckets from the one that holds `range_start` to the one that holds
`range_end`. **At most 60 buckets are drawn**; a longer range is an error (choose a larger bucket or a shorter range).

## The load of a bucket

The **load** of a resource in a bucket is the sum of the `amount` of **every assignment of that resource that
overlaps the bucket**: that has at least one day, from `from` to `to`, inside the bucket. **An assignment counts
fully in every bucket it touches. Nothing is pro-rated**: a one-day assignment on a Friday uses its whole amount
in that week, and a two-week assignment of 20 uses 20 in each of its weeks, whatever days of those weeks it covers.

A load **over capacity** is a load greater than the capacity. A load equal to the capacity is within it.

An assignment that reaches beyond the stated range is **clipped** to the range before it is placed: it counts
only in the buckets of the clipped days. One that is wholly outside the range is not drawn and counts nowhere.
(The first or last bucket may start before `range_start` or end after `range_end`: a clipped assignment still
counts fully in the buckets it touches.)

## What is drawn

- A header of the buckets: the year where it changes, and a date label for each bucket (the first day of the
  bucket for days and weeks, the month number for months).
- For each resource, in the order written: its title and `capacity N unit` at the left; its assignments as bars
  across the buckets they touch, **stacked in lanes** (first fit, in the order written) so that two assignments that
  share a bucket are never drawn over each other; and below the bars a **load strip**, the load of each bucket.
- In the strip a load over capacity is a number in a **red-outlined pill**; a load within capacity is a plain
  number; a load of zero is muted.
- A key below the picture explains the red pill.
- Below the key, in the order written, are listed the assignments that are not drawn, each with the reason: no
  resource, dates or amount to check, outside the range.

The drawing arithmetic is in `standard/presentation/rendering-resource-load.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `DDN-LOAD-OVER` | warning | a resource's load in a bucket is over its capacity; the message names the resource and the bucket (the first day of it) |
| `DDN-LOAD-DATES` | error (see below) | a date (an assignment's `from` or `to`, or `range_start` or `range_end`) is not a real `YYYY-MM-DD` day; `to` is before `from`; the range ends before it starts; a resource's `capacity` or an assignment's `amount` is not a number of 0 or more; `bucket` is not `day`, `week` or `month`; more than 60 buckets are needed; an assignment is written under two resources; and, in the cases that are only missing: a resource has no `capacity`, an assignment has no `from`, `to` or `amount`, or an assignment is under no resource |
| `DDN-LOAD-RANGE` | warning | an assignment is partly or wholly outside the stated range and is clipped, or not drawn |

**Drafts.** What is only *missing* (the last group above) is an **error when the file is checked as finished** (review level) and a **warning while it
is a draft**, so that a new resource or assignment, not yet filled in, can still be edited (as for `DDN-FLOW-CUTOFF` in `flow.metrics@1`). The
picture is the same either way.

An assignment with an error is listed under the picture and counts nowhere. A resource with no capacity is drawn
with the caption `capacity missing` and is never over capacity.

## Not included in this version

- **Levelling.** Nothing is moved to remove an over-booking.
- **Optimal staffing**, or any suggestion of who should do what.
- **Performance inference.** A load is a booking, not a measure of how well anyone works.
- **Skills matching.**
- **Calendars and holidays.** Every calendar day is a day; a bucket's capacity is what the author wrote.
- **Pro-rata of partly covered buckets.** See the rule above.
- **Costs.**

Gallery example: `website/examples/basics/152-resource-load.ddn`.
