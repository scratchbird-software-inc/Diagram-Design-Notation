# Process conformance (`process.conformance@1`)

Catalogue entry C146, "Process conformance analysis" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **trace conformance against an explicitly authored deterministic finite-state process model, reporting the first invalid event and an incomplete final state**; excluded: **optimal alignments, Petri-net or BPMN token semantics, concurrency inference or regulatory compliance**. Kind `process`, `bounded-proposal`; it keeps its element and relation lists as the catalogue gives them.

`process.conformance@1` draws **an event log** (events with a case, an activity and a finish time) **replayed against a model the author wrote in the same view**: states, and steps from a state to a state with an activity. The model is drawn as a small state diagram, and a table gives the result of each case. It records **what the author wrote** and replays it, one event after the other. It **aligns nothing, repairs nothing, infers no model, scores nothing, ranks nothing and never uses the word compliance**: a case "conforms" to the model the author wrote, no more.

The log is read by the shared module `profiles/src/eventlog.ts` (times, cases, order, limits); the model and the replay are in `profiles/src/pconformance.ts`.

## The elements

| Item | Drawn as |
|---|---|
| The title of the view | The heading `Process: <title>` |
| `object` with `kind` `state` | A **state**: a box of the state diagram, named by its title |
| `assoc` connector from a state to a state | A **step**: an arrow with its `activity` |
| `object` with `kind` `event` | An **event** of the log: it is not drawn on its own; it is a line of its case in the table |
| `note` | A note of the drawing. It stands to the right |

Every element is an `object`; no role was added and nothing is nested (an element inside an element is an error).

## Settings

The view has **no options of its own**.
On an **event** (`metadata.x_pconformance`): `kind event`, `case` (text: the case it belongs to), `activity` (text) and `at` (the finish time). Optionally `start` (a start time, read by the shared log module and not drawn) and `note`. Times are `YYYY-MM-DD`, `YYYY-MM-DDTHH:MM` or `YYYY-MM-DDTHH:MM:SS`, each optionally followed by `Z`, always read as UTC. **The title of an event is not used**; a title written on an event is a warning and is listed.
On a **state**: `kind state`; the title is its name (one for each state, ignoring capital letters and extra spaces); `initial yes` on the **one** initial state; `final yes` on each final state (at least one). Any other value of `initial` or `final` is an error (write `yes` or leave it out). Optionally `note`.
On a **step** (an `assoc` connector from a state to a state): `activity` (text, required), `kind step` (optional) and `note`.
A field that the kind does not use (a `case` on a state, an `initial` on an event) is a warning and is listed under the picture.

**The model is deterministic.** There may be **at most one step with a given activity from a given state**: a second one is an error, and it is not read. Activities are compared **exactly** after trimming white space at both ends: capital letters count (`Pay` is not `pay`).
Several steps between the same pair of states (with different activities) are drawn as **one arrow**; its label lists the activities in the order written, joined by a comma.

## The replay (the only derived values)

The events are grouped into cases by `case` and ordered by `at`, then by the order written (the shared module). Each case is replayed from the initial state:

1. The case is in the initial state.
2. For each event in order: if there is a step from the current state with the same activity, the case moves to the state that step goes to; if there is none, the replay **stops**: the result is **first invalid event**, with its position in the case (counting from 1), its activity and the state the case was in.
3. When every event matched: if the state the case ended in is a final state, the result is **conforms**; if not, the result is **incomplete**, and the state it ended in is named.

A case is **not replayed** when the model does not have exactly one initial state (none, or more than one): its result is `not replayed` and the detail says why.
The picture counts the cases with each result. **The caption** reads `s states, t steps, e events in c cases: conforms a, first invalid event b, incomplete c` (`1 state`, `1 step`, `1 event`, `1 case`; `, not replayed n` is added when a case was not replayed). `e` is the number of events read.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-PCONFORMANCE-TITLE` | draft warning, review error | the view has no title |
| `DDN-PCONFORMANCE-KIND` | error | a kind that is not `event` or `state` |
| `DDN-PCONFORMANCE-KIND` | draft warning, review error | an element with no kind (it is not drawn and is listed) |
| `DDN-PCONFORMANCE-KIND` | warning | a field that the kind does not use (it is listed) |
| `DDN-PCONFORMANCE-EVENT` | draft warning, review error | an event with no `case`, no `activity` or no `at` (it is not read and is listed) |
| `DDN-PCONFORMANCE-EVENT` | error | a time that cannot be read (including a date that does not exist), a `start` that cannot be read or is after `at`, and the limits: more than 500 events, 60 cases or 30 distinct activities (the event is not read and is listed) |
| `DDN-PCONFORMANCE-EVENT` | warning | the title of an event (not used; listed) |
| `DDN-PCONFORMANCE-STATE` | draft warning, review error | a state with no title (it is left out and listed) |
| `DDN-PCONFORMANCE-STATE` | error | two states with one title; an `initial` or a `final` that is not `yes`; more than 16 states (the state is left out and listed) |
| `DDN-PCONFORMANCE-MODEL` | draft warning, review error | events but no state; states but no initial state (no case is replayed); states but no final state |
| `DDN-PCONFORMANCE-MODEL` | error | more than one initial state (no case is replayed) |
| `DDN-PCONFORMANCE-STEP` | draft warning, review error | a step with no `activity` (it is not read and is listed) |
| `DDN-PCONFORMANCE-STEP` | error | a step that does not go from a state to a state (an end that is not a state read); a kind other than `step`; two steps from one state with one activity; more than 40 steps (each such step is not read and is listed) |
| `DDN-PCONFORMANCE-OUTSIDE` | error | an element inside an element |
| `DDN-PCONFORMANCE-EMPTY` | warning | nothing written |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about how many cases conform, how long a case took, how good a process is, or about a state that no step reaches: the picture shows what was written.

## Not in version 1

Optimal alignments or any repair of a trace; Petri-net, BPMN or other token semantics; concurrency, parallel branches or choice inference; silent (invisible) steps, guards, conditions and data; several initial states or a model that is not deterministic; **discovery of a model from the events** (that is a different profile); times, costs, waiting times or statistics in the replay (that is another profile); regulatory compliance, rules, severities and scores; reading or writing event-log files (XES, CSV) or process-model files (the log is authored in the view).

**Where this file is narrower than the scope text of wave 11:** the scope text says "a table of cases and the model drawn as a small state diagram". Here the diagram has a fixed arrangement (the rank of a state is its fewest steps from the initial state), no routing choices, and the arrow of a pair of states carries all its activities; the arrangement is in `standard/presentation/rendering-process-conformance.md`. The scope text allows the first invalid event to be reported with the state; this file also reports its position and activity. The scope text names no limit on the model; this file reads up to 16 states and 40 steps (the log is limited as in the shared module).

The picture and its arithmetic are in `standard/presentation/rendering-process-conformance.md`.
