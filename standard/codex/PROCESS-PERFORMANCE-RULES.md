# Process performance (`process.performance@1`)

Catalogue entry C147, "Process performance analysis" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **process performance metrics from declared event timing and case keys**; included: **observed path and variant counts, case elapsed times and measured activity durations where start and finish evidence exists**; excluded: **inferring service or queue times from completion-only events, and automatic bottleneck causation**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (VW08, VW19). No relation role is added: an event is an element. Where the wave 11 scope text goes beyond the catalogue wording, this file takes the narrower reading and says so below.
`process.performance@1` draws **the times of an event log as tables**: the variants with their elapsed times, the cases, the activities with the durations that were measured, and the events as written. It records **what the author wrote** and does arithmetic on the times. It **estimates nothing, infers no waiting or service time and names no bottleneck**; it does not know what a duration means.
It reads the events with the shared module `profiles/src/eventlog.ts` (the same reading as `process.discovery@1` and `process.conformance@1`); only the tables differ.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the two fixed lines, the four tables, the notes and anything not drawn |
| `object` with `kind` `event` | An **event**: one row of the Events table, and part of its case, its variant and its activity |
| `note` | A note of the drawing. It stands to the right |

No role was added; there are no containers and no relations. Events are written as objects in any order; **the order written matters only** for events of one case that have the same finish time. An object inside an object is an error.

## Settings

The view has **no options of its own**.
On an event (`metadata.x_pperformance`): `kind` (`event`), `case` (text: the key of the case it belongs to; two events with the same text are in the same case, compared exactly after the surrounding spaces are removed), `activity` (text, compared the same way), `at` (the **finish** time) and optionally `start` (the time the work began). An optional `note`, and the element's **title** when one is written (a label), are listed in the notes.
A time is written `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`, optionally followed by `Z`; it is always read as **UTC**. A date that does not exist (the 30th of February), an hour past 23, a time with an offset (`+01:00`) and any other text are not read.
Limits (the shared event log): **500 events, 60 cases and 30 activities**. An event past a limit is not read and is written under the picture.

## The derived values (the only ones)

**Elapsed time of a case.** The last finish of the case minus the earliest of its start times and finish times (a start earlier than every finish is where the case begins; an event with no start counts by its finish).
**Variant.** A distinct sequence of activities of a case, the events of a case taken in order of finish time and, for equal times, in the order written. Variants are numbered `V1`, `V2`, ... with **the most cases first** and, for equal counts, in the order of the first case written.
**Minimum, mean and maximum elapsed time** of a variant and of all cases: over the cases of the variant, the smallest value, the sum divided by the number of cases, and the largest.
**Measured duration of an event.** Its finish minus its start, for an event that has **both**. An event with no start has **no** duration: it is shown as `not measured`, never estimated, and nothing is inferred from the gap to the event before it.
**Activity durations.** For each activity: the number of its events, the number of its **measured** events and, over the measured events, the minimum, the mean and the maximum duration. An activity with no measured event shows `not measured` in all three.
**Written lengths.** A length of time is written with the fixed rule of the shared module (`formatDuration`): under one minute in whole seconds (`30 s`); otherwise rounded to whole minutes (a half rounds up) and written from the largest unit that fits, days, hours and minutes, without a zero unit (`2 d 3 h 5 min`, `45 min`, `1 d`). A mean is rounded as a length is: a mean of 80 s is written `1 min`, a mean of 30.5 s `31 s`. The written values are specified; the arithmetic is done with ordinary double-precision numbers on milliseconds.
**The caption** reads `e events, c cases, v variants` (`1 event`, `1 case`, `1 variant`): the events that are read, the cases and the variants.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-PPERF-KIND` | error | an element kind that is not `event` (the element is not read) |
| `SBN-PPERF-KIND` | draft warning, review error | an element with no kind (not read) |
| `SBN-PPERF-CASE` | draft warning, review error | an event with no case (not read) |
| `SBN-PPERF-ACTIVITY` | draft warning, review error | an event with no activity (not read) |
| `SBN-PPERF-TIME` | draft warning, review error | an event with no finish time `at` (not read; a start does not replace it) |
| `SBN-PPERF-TIME` | error | a finish time or a start time that cannot be read; a start after the finish (the event is not read) |
| `SBN-PPERF-OUTSIDE` | error | an object written inside an object (both are read) |
| `SBN-PPERF-TIE` | warning | two events of one case with the same finish time (the order written decides which comes first, and so the variant) |
| `SBN-PPERF-LIMIT` | warning | an event past 500 events, 60 cases or 30 activities (not read) |
| `SBN-PPERF-EMPTY` | warning | no element is written |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about how long a case, a variant or an activity takes, about a case that is slower than another, or about a bottleneck.

## Not in version 1

Inferring a waiting, queue or service time from events that record only a completion (the gap between two finishes is not a waiting time and is never drawn as one); estimating a missing start; naming a bottleneck or a slowest step; percentiles, medians or standard deviations (the three values are the minimum, the mean and the maximum); targets, service levels and any judgement of how long is too long; a time zone other than UTC; business calendars (a length is wall-clock time); several time stamps for one event beyond start and finish; reading or writing an event-log file (a CSV or an XES file); a duration bar or a chart of the times (version 1 is tables only); filtering or selecting cases.
**Where this file is narrower than the scope text of wave 11:** the scope text says "per case elapsed time (first start-or-finish to last finish), per variant count and min, mean and max elapsed, and per activity count, min, mean and max where start and at are both written". That is exactly what is drawn. The scope text leaves the unit of the written lengths open: here it is the fixed rule above. The scope text says nothing about a case with no events or an event with a start after its finish: here such an event is not read and is written under the picture.

The picture and its arithmetic are in `standard/presentation/rendering-process-performance.md`.
