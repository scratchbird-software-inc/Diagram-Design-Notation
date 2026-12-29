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
| `days_off` | Optional, read only with `calendar: business`. A list of days the resource is away: a date `YYYY-MM-DD`, or a range `YYYY-MM-DD/YYYY-MM-DD` whose **end is not included** (`2026-03-23/2026-03-27` is Monday to Thursday; the 27th is a working day). A range must end after it starts |
| `weekdays` | Optional, read only with `calendar: business`. The resource's working weekdays as numbers, 1 Monday to 7 Sunday, distinct; default `1 2 3 4 5`. The same vocabulary as the `calendar.weekdays` of a timeline (`rendering-timelines.md`, section 7) |

On an assignment:

| Field | Meaning |
|---|---|
| `from` | The first day, `YYYY-MM-DD`, a real calendar day. Required |
| `to` | The last day, `YYYY-MM-DD`. Required. Both `from` and `to` are **included** |
| `amount` | A number, 0 or more: how many units per bucket the assignment uses while it is active. Required. (Annotation, 2026-12-29: with `count: prorate` the amount is **shared over the days of the span** instead; see "Counting by share") |

The element's `title` is the label of the bar. Numbers are read in hundredths (rounded to the nearest hundredth)
so that sums and comparisons are exact, and are shown with up to two decimals, a trailing zero dropped (`40`,
`7.5`, `0.25`).

## Settings on the view (`projection.options`)

| Option | Meaning |
|---|---|
| `bucket` | `day`, `week` or `month`. Default `week`. A week starts on **Monday**; a month is a calendar month |
| `range_start` | The first day shown, `YYYY-MM-DD`. Default: the earliest `from` |
| `range_end` | The last day shown, `YYYY-MM-DD`. Default: the latest `to` |
| `count` | `full` or `prorate`. Default `full`. See "Counting by share" |
| `calendar` | `none` or `business`. Default `none`. See "Calendars". (The same option name and value as a timeline's) |

The columns of the picture are the buckets from the one that holds `range_start` to the one that holds
`range_end`. **At most 60 buckets are drawn**; a longer range is an error (choose a larger bucket or a shorter range).

## The load of a bucket

The **load** of a resource in a bucket is the sum of the `amount` of **every assignment of that resource that
overlaps the bucket**: that has at least one day, from `from` to `to`, inside the bucket. **An assignment counts
fully in every bucket it touches. Nothing is pro-rated**: a one-day assignment on a Friday uses its whole amount
in that week, and a two-week assignment of 20 uses 20 in each of its weeks, whatever days of those weeks it covers.

*(Annotation, 2026-12-29: "An assignment counts fully in every bucket it touches. Nothing is pro-rated" above is the default, `count: full` with `calendar: none`. The options below change it only when they are written.)*

A load **over capacity** is a load greater than the capacity (with a calendar, the capacity of that bucket: see "Calendars"). A load equal to the capacity is within it.

An assignment that reaches beyond the stated range is **clipped** to the range before it is placed: it counts
only in the buckets of the clipped days. One that is wholly outside the range is not drawn and counts nowhere.
(The first or last bucket may start before `range_start` or end after `range_end`: a clipped assignment still
counts fully in the buckets it touches.)

## Counting by share (`count: prorate`)

*Added 2026-12-29 (ScratchRobin planning finding 2.5). Off by default: with `count: full` (or no `count`) nothing above changes.*

With `count: prorate` an assignment no longer counts fully in every bucket it touches. Its **dated span** is the days from `from` to `to`,
both included (after the first and last day are checked, section "Checks"); `n` is the number of days of the whole dated span. For each bucket
the assignment touches, `k` is the number of days of the span **that are kept after clipping to the range and fall in that bucket**. The
assignment counts in that bucket as

> contribution = round(amount × k / n)

in hundredths, rounded half up, **each contribution rounded on its own**, and the load of a bucket is the sum of the contributions of its
assignments. So the contributions of one assignment can add up to a hundredth less or more than its amount (three equal thirds of 10 are
3.33, 3.33, 3.33 = 9.99). An assignment clipped by the range keeps only the share of the days that remain: the days cut off count in no bucket.
The share is of the *whole* dated span, never of the clipped one.

**Worked example.** One resource, capacity 40 hours, weeks; *Audit* from Thursday 2026-03-05 to Tuesday 2026-03-10, amount 20. The span has
6 days: Thursday to Sunday (4 days) are in the week of 03-02, Monday and Tuesday (2 days) in the week of 03-09.
`full`: 20 in each week. `prorate`: 20 × 4/6 = 13.33 and 20 × 2/6 = 6.67 (13.33 + 6.67 = 20).

**Interpretation, decided by the owner on 2026-12-29.** The owner's wording was "by the share of its dated span that falls in that bucket". That is
implemented literally, which means that under `prorate` the amount behaves as a total spread over the span, not as "units per bucket": a
4-week assignment of 20 gives 5 in each week, and a one-day assignment on a Friday still gives its whole amount in its week. The other reading
is the share of the *bucket* that the assignment covers (amount per bucket, scaled by the covered days over the days of the bucket): the same
Monday to Friday assignment of 40 in one week would give 40 × 5/7 = 28.57 without a calendar. If the owner means that one, only the
definition of the share changes; the drawing, the options and the rounding stay.

## Calendars (`calendar: business`)

*Added 2026-12-29. Off by default: with `calendar: none` (or no `calendar`) every calendar day is a day, `days_off` and `weekdays` are
**ignored** (they are not checked) and the note `days_off and weekdays are ignored: set calendar to business` (code `DDN-LOAD-RANGE`, a
warning) says so; this is not an error.*

With `calendar: business` each resource has its own calendar. A day is a **day of its week** when its weekday is among the resource's `weekdays`
(default 1 to 5, Monday to Friday), and a **working day** when it is also not in its `days_off`. A day off that falls on a weekday that is not a
working weekday changes nothing.

For a bucket b of a resource (the **whole bucket**, even when the range starts or ends inside it): `D(b)` is the number of days of its week in
b and `W(b)` the number of its working days in b (so `W(b) ≤ D(b)`).

- **Capacity of a bucket** = round(capacity × W(b) / D(b)) in hundredths, half up; 0 when `D(b)` is 0. So a week with 5 days of its week and
  one day off, for a capacity of 40, is 40 × 4/5 = 32; a day bucket on a working day is the whole capacity and on a day off 0; a month of 22
  days of its week with one day off is 40 × 21/22 = 38.18. `capacity missing` stays: no capacity, no bucket capacity.
- **What counts.** On a calendar an assignment counts only on its working days: it **touches** a bucket only when at least one working day of
  the resource of its kept span falls in it. With `count: full` an assignment that touches a bucket counts its whole amount there; with
  `count: prorate` the share is of working days: `n` is the working days of the whole dated span, `k` the working days of the kept span in the
  bucket. An assignment whose dated span has no working day **counts nowhere** (the warning `DDN-LOAD-RANGE`: `<title>: no working day, so it
  counts nowhere`; it is still drawn as a bar).
- **Over capacity** is unchanged in kind: the load of the bucket greater than the capacity **of that bucket**, both as the rounded hundredths
  that are shown. `DDN-LOAD-OVER` names the capacity of the bucket.
- **Nothing is moved.** An assignment of 40 in a week with a day off is simply over the reduced capacity of 32: the marking tells the owner;
  nothing is levelled, shortened or suggested.

**Worked examples** (capacity 40 hours, weeks, `calendar: business`). *Audit* from Thursday 2026-03-05 to Tuesday 2026-03-10, amount 20:
`full` 20 and 20; `prorate` counts working days only, Thursday and Friday (2) in the first week, Monday and Tuesday (2) in the second, of 4:
20 × 2/4 = 10 and 10. With `days_off 2026-03-04` (a Wednesday) the capacity of the week of 03-02 is 40 × 4/5 = 32, and of the week
of 03-09 40; a load of 40 in the first week is over 32.

**Invalid values.** A `calendar` that is not `none` or `business`, a `count` that is not `full` or `prorate`: `DDN-LOAD-DATES` (error); the
default is used. With a calendar, a `days_off` that is not a list of real dates and ranges (a range must end after it starts), or `weekdays`
that are not distinct whole numbers 1 to 7: `DDN-LOAD-DATES` (error); that resource's list is then ignored (its default is used).

Open: owner decision, **a bucket with no working day** (a Saturday as a day bucket; a week all of whose days are off) has capacity 0 and no
load; it is drawn tinted (see the chapter), not hatched, so that every program draws it with a single fill. **Open: owner decision**, an
assignment counts in a bucket by its **working** days also with `count: full`, so that weekends and holidays are not marked as over capacity
(the literal "touches" would book them against a capacity of 0).

## What is drawn

- A header of the buckets: the year where it changes, and a date label for each bucket (the first day of the
  bucket for days and weeks, the month number for months).
- For each resource, in the order written: its title and `capacity N unit` at the left; its assignments as bars
  across the buckets they touch, **stacked in lanes** (first fit, in the order written) so that two assignments that
  share a bucket are never drawn over each other; and below the bars a **load strip**, the load of each bucket.
- In the strip a load over capacity is a number in a **red-outlined pill**; a load within capacity is a plain
  number; a load of zero is muted.
- A key below the picture explains the red pill. (With a calendar: a tinted bucket in a strip is one with no working day for that resource, a
  smaller `/capacity` under the load where the capacity of the bucket is less than the resource's; see the chapter, section 12.)
- Below the key, in the order written, are listed the assignments that are not drawn, each with the reason: no
  resource, dates or amount to check, outside the range.

The drawing arithmetic is in `standard/presentation/rendering-resource-load.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `DDN-LOAD-OVER` | warning | a resource's load in a bucket is over its capacity; the message names the resource and the bucket (the first day of it) |
| `DDN-LOAD-DATES` | error (see below) | a date (an assignment's `from` or `to`, or `range_start` or `range_end`) is not a real `YYYY-MM-DD` day; `to` is before `from`; the range ends before it starts; a resource's `capacity` or an assignment's `amount` is not a number of 0 or more; `bucket` is not `day`, `week` or `month`; more than 60 buckets are needed; an assignment is written under two resources; and, in the cases that are only missing: a resource has no `capacity`, an assignment has no `from`, `to` or `amount`, or an assignment is under no resource |
| `DDN-LOAD-RANGE` | warning | an assignment is partly or wholly outside the stated range and is clipped, or not drawn; (2026-12-29) `days_off` or `weekdays` written without `calendar: business` (ignored); an assignment with no working day on a calendar (counts nowhere) |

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
- **Calendars and holidays.** Every calendar day is a day; a bucket's capacity is what the author wrote. *(Annotation, 2026-12-29: true by default; the optional per-resource calendar is in "Calendars". Public holidays are not a list the standard keeps: they are written as `days_off` of each resource.)*
- **Pro-rata of partly covered buckets.** See the rule above. *(Annotation, 2026-12-29: true by default; the option `count: prorate` is in "Counting by share".)*
- **Costs.**

Gallery example: `website/examples/basics/152-resource-load.ddn`.
