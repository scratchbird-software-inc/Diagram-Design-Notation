# Process discovery from events (`process.discovery@1`)

Catalogue entry C145, "Process discovery from events" (existing; `process.discovery@1` is now listed in its `profiles`, and no entry was added or renumbered). Decision GO, scope bounded proposal. Use: "Bounded process discovery from explicit event-log mappings". Included: "Event-log process discovery as directly-follows graphs, start/end frequencies and observed trace variants from ordered case events". Excluded: **a full inductive/process-tree miner, automatically correct BPMN or causal process discovery**. It keeps its element, relation, view, module and capability ids.

`process.discovery@1` draws **what an event log shows**: the activities, how often one activity directly followed another, how many cases began and ended at each activity, the distinct sequences of activities (the variants) and the cases. It records **what was observed and counts it**, and says so on the picture: **"Observed in this log; not a model of the process"**. It mines no process tree, makes no BPMN, looks for no cause and judges nothing: it does not know whether a path is good, slow, wrong or rare.

## What this version does not do

The catalogue wording names an *event-log mapping*. This version builds the diagram type: the log is **authored in DDN**, one `object` for each event. **Reading an event-log file (XES, CSV) is not part of this version**; it needs a reader and a converter change of its own and is recorded as an open item. Every number on the picture is computed from the events written in the view.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the sentence above, the heading and reading line of the graph, the graph, the tables Activities, Variants and Cases, the lists Notes and Not drawn |
| `object` with `kind` `event` | **One event** of the log. It is not drawn by itself: it is counted into its case, its activity and the arrows |
| `note` | A note of the drawing. It stands to the right |

No role was added. There is **no container and no relation** in this profile: a container or a relation in the view is an error and is not read. An object with no kind or another kind is not read. Events are taken **in the order written**.

## Settings

The view has **no options of its own**.
On an event (`metadata.x_pdiscovery`): `kind` (`event`), `case` (text or a number: which case the event belongs to), `activity` (text or a number: what happened), `at` (the **finish time**) and optionally `start` (the start time) and `note` (text, listed in the Notes). **The title of an event is not read and not drawn** (a line under the picture says how many events have one).

**Times.** A time is written `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`, optionally followed by `Z`. **Every time is read as UTC.** A zone offset (`+02:00`) is not accepted, and neither is a date that does not exist (the 30th of February) or a clock past 23:59:59. The reading is the shared module `profiles/src/eventlog.ts`, which the conformance and performance profiles use too. `start` is checked (it must read and must not be after `at`) and **is not used in this view**: a line under the picture says how many events carry one.
**Limits.** At most **500 events, 60 cases and 30 activities** are read, in the order written; an event past a limit is an error and is written under the picture.

## What is derived (the only things)

**The cases.** The events with one `case` (compared exactly after trimming white space) form a case. A case's events are **ordered by finish time, then by the order written**; its **trace** is its activities in that order. Cases are listed in the order of their first event written.
**The activities.** One for each distinct `activity` (compared exactly after trimming), **in the order of their first appearance** in the events written. For each: the number of events, the number of cases whose trace **starts** with it and the number whose trace **ends** with it.
**The shares.** The cases that began (ended) at an activity as a share of all the cases, in **whole percent, a half rounded up**, by whole-number arithmetic (`floor((200 n + d) / (2 d))`): 3 cases of 8 is 38%.
**The edges** (the directly-follows relation). For every ordered pair of activities (a, b) that stood **directly one after the other** in a case, the number of times it happened, across all cases. A case `A, B, A, B` gives A to B twice and B to A once. An activity that followed itself (`A, A`) is an edge from the activity to itself. Edges are kept in the order they were first seen.
**The variants.** A variant is a **distinct trace**. Variants are listed by the number of cases (most first), then by the position of their first case, and are called V1, V2 and so on; each has its number of cases and its share of all cases. A case with one event is a case with a trace of one activity.
**The caption** reads `c cases, e events, a activities, v variants` (`1 case`, `1 event`, `1 activity`, `1 variant`), counting what was read.

## The layout of the graph (where this file is narrower than the scope text)

The scope text asks for a directly-follows graph and leaves the arrangement open. This version does **not** use the general `layered` layout of the graph engine: that layout has many settings and is not written down in a way two programs could repeat. The graph has **its own fixed arrangement**, written in full in `standard/presentation/rendering-process-discovery.md` (section 4): rows from top to bottom, found by a **depth-first walk** (from the activities that began a case, in the order of the activities) that marks the edges that go back, then **the longest path** over the others. An arrow that goes back to the activity itself or to one above it is **dashed**. Nothing is minimised (crossings, length); the same log always gives the same picture.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-PDISCOVERY-KIND` | error | an object kind that is not `event` |
| `DDN-PDISCOVERY-KIND` | draft warning, review error | an object with no kind (it is not read) |
| `DDN-PDISCOVERY-EVENT` | draft warning, review error | an event with no `case`, no `activity` or no `at` (it is not read) |
| `DDN-PDISCOVERY-EVENT` | error | an `at` or a `start` that does not read as a time; a `start` after the `at` (the event is not read) |
| `DDN-PDISCOVERY-LIMIT` | error | an event past 500 events, 60 cases or 30 activities (it is not read) |
| `DDN-PDISCOVERY-OUTSIDE` | error | a container or a relation in the view (it is not read) |
| `DDN-PDISCOVERY-SIMILAR` | warning | two cases, or two activities, that differ only in capital letters or spacing: they are counted as two |
| `DDN-PDISCOVERY-TIE` | warning | events of one case with different activities and the same finish time: the order written is used |
| `DDN-PDISCOVERY-DUPLICATE` | warning | an event with the same case, activity and finish time as an earlier one: both are counted |
| `DDN-PDISCOVERY-EMPTY` | warning | no event is read |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about a path, a delay, a deviation, a rare variant or the quality of the log.

## Not in version 1

Reading or writing an event-log file (XES, CSV, a database); process-tree, Petri-net or BPMN output of any kind; filtering the log (by case, time, activity or frequency); a threshold that hides rare edges; any measure of time (durations, waiting, bottlenecks: see `process.performance@1`); replay against a model (see `process.conformance@1`); an attribute of a case or of an event other than those listed; several logs in one view; events with a time zone; a variant drawn as a path through the graph.

The picture and its arithmetic are in `standard/presentation/rendering-process-discovery.md`.
