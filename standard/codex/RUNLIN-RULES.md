# Run lineage record (`runlin.record@1`)

Catalogue entry C091, "Job and run lineage". C091 already existed; this profile is the first to draw it, and no catalogue entry was added or renumbered. `runlin.record@1` draws **one run lineage record**: the **jobs** an author lists, the **runs** of those jobs, the **datasets** each run read and wrote, and the **run events**, as the author wrote them. It records **what the author wrote**. Nothing in SBN schedules, runs or captures anything, nothing reads a real system, nothing checks that a run really read or wrote what is listed, and nothing claims that the record is complete.

`lineage.dataset@1` (C090, [LINEAGE-RULES.md](LINEAGE-RULES.md)) is the other lineage type: it draws which dataset was derived from which. This type draws the jobs and their runs. The words are kept the same: a **dataset** is a collection of records treated as one set of data, and a dataset is matched to a text by its title (or its id). The two profiles are separate; neither changes the other.

## What this version covers, and what it does not

The catalogue entry includes "Job definitions, run identities, dataset inputs/outputs and run events; an OpenLineage 1.54.0 adapter limited to the event/identity and facet scope in the technical decisions" and excludes "A job scheduler, all OpenLineage facets or complete runtime lineage capture". This version covers the **job definitions, the run identities, the dataset inputs and outputs and the run events**, as a picture of a written record. **The catalogue's OpenLineage adapter is out of scope for version 1:** there is no OpenLineage import or export and there are no facets. The vocabulary here (job, run, dataset, and the event types `start`, `complete`, `fail`, `abort`) only follows the same ideas; it is not the OpenLineage message format.

**Not in version 1:** OpenLineage import or export and facets, column-level lineage, schedules, parent runs, run durations or timing arithmetic (the start, the end and the time are text as written and are never read as dates), data quality results, capture from real systems, and any claim that the record is complete. There is no success rate and no count of failures beyond the caption.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The record**: the header band, the job sections, the section Runs without a job, the row Datasets not used, the events table and the caption |
| `object` element (`x_runlin.kind job`) | A **job**: a strip numbered J1, J2, J3 in the order written, followed by one row for each of its runs. Its title is the job as written |
| `object` element (`x_runlin.kind dataset`) | A **dataset**: a box numbered D1, D2, D3 in the order written, drawn once for each use by a run (or once under Datasets not used). Its title is the dataset as written |
| `object` element (`x_runlin.kind run`) | A **run**: a row of its job, numbered R1, R2, R3 in the order written: the input boxes, the run box, the output boxes, joined by arrows. Its title is the run label as written (for example a run id) |
| `object` element (`x_runlin.kind event`) | An **event**: a row of the events table, numbered E1, E2, E3 in the order written. Its title is what happened as written |
| `object` element with no kind or an unknown kind | Listed under a last heading, **Kind missing or unknown**; not counted |
| `note` | A note of the drawing. It stands to the right. It is not a job, run, dataset or event |

No role was added and the profile has no relation. A missing kind is a warning while the file is a draft and an error at review; an unknown kind is always an error.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `runlin_record`, `runlin_namespace` and `runlin_note` are prefixed; no existing option has any of the three names.

| Option | Type | Meaning |
|---|---|---|
| `runlin_record` | text | The name of the record as written, for example `Nightly sales pipeline`. Drawn in the header band. Required |
| `runlin_namespace` | text | Optional. Where the job names live (a system or a folder), as written. Drawn in the band under the word Namespace; never read or checked |
| `runlin_note` | text | Optional. A note as written, drawn in the band |

On an element (`metadata.x_runlin`), all optional text: `kind` (`dataset`, `job`, `run` or `event`), `id` and `note` (on any kind, as written), and by kind:

| Kind | Fields |
|---|---|
| `run` | `job` (text matched to a job title or id), `state` (`running`, `completed`, `failed`, `aborted` or `unknown`; missing means `unknown`), `started` and `ended` (text as written), `inputs` and `outputs` (semicolon lists matched to dataset titles or ids) |
| `event` | `run` (text matched to a run title or id), `type` (`start`, `running`, `complete`, `fail`, `abort` or `other`; missing means `other`), `time` (text as written) |

## Lists and matches

A list is split at every semicolon; each item is trimmed and empty items are dropped. A text is **matched** to a job, a run or a dataset when it equals the **title or the id** of an element of that kind, ignoring capital letters and spaces at both ends (inner spaces count); with two equal titles the **first** in the order written wins. `started`, `ended` and `time` are never read as dates or times and are never compared.

## What is drawn

For each job in the order written: the job strip (J1, the title, the id and the note), then one row for each run whose job matches it, in the order written; a job with no runs shows the words **no runs written**. A row has three columns joined by arrows. On the left: **one dataset box for each matched input**, in the order written. In the middle: the **run box** (R1, the run label, the id, a chip with the state, then `started:` and `ended:` as written, and the note). On the right: **one dataset box for each matched output**. A dataset used by several runs is drawn **once for each use** (a copy per use), so that no line crosses another. An **input or output that matches no dataset** is a warning; it is drawn as the text as written in a box with a **dashed outline** (no number), with its arrow like any other.

An arrow is a **straight line with a filled arrowhead**; the head is a filled triangle so that it is read on every theme, also where lines are recoloured. Arrows run from an input box to the run box, and from the run box to an output box. A run that names no job, or whose job matches none, stands under the heading **Runs without a job** after the job sections, with the job text as written in its run box. Datasets named by no run stand under the heading **Datasets not used**. The events stand in the table **Events** (columns No., Run, Type, Time, Event); the Run column shows the number and label of the matched run, or the text as written when nothing matches. State and type are chips: a white chip with a coloured outline and dot holding the word; the colour is only a second sign. `running` and `start` blue, `completed` and `complete` green, `failed` and `fail` red, `aborted` and `abort` amber, `unknown` and `other` grey; an unknown word has a grey chip with the word as written.

## The only derived values

The **matches**, the **numbers** J1, R1, D1 and E1 (the place in the order written within the kind, from 1, counting every element of that kind) and the **caption** `j jobs, r runs, d datasets, e events`, followed by a colon and one count for each run state in the order `running`, `completed`, `failed`, `aborted`, `unknown`, written as the word and the count (`completed 3`), zero counts left out (no colon when no run has a known state). `1 job`, `1 run`, `1 dataset` and `1 event` stand for one. A run with no state is counted as `unknown`; a run with a state that is not one of the five words is counted in r only. Elements with a missing or unknown kind are counted nowhere. There is no success rate, no duration arithmetic and no completeness claim.

## Diagnostics

| Code | When |
|---|---|
| `SBN-RUNLIN-RECORD` | No `runlin_record`: a warning while drafting, an error in a review |
| `SBN-RUNLIN-KIND` | A kind that is not `dataset`, `job`, `run` or `event`: an error. A missing kind: a warning while drafting, an error in a review |
| `SBN-RUNLIN-STATE` | A run state that is not one of the five words (also `Completed` with a capital): an error |
| `SBN-RUNLIN-TYPE` | An event type that is not one of the six words: an error |
| `SBN-RUNLIN-JOB` | A run that names no job, or whose job matches no job: a warning |
| `SBN-RUNLIN-DATASET` | An input or output that matches no dataset: a warning |
| `SBN-RUNLIN-RUN` | An event that names no run, or whose run matches no run: a warning |
| `SBN-RUNLIN-EVENTSTATE` | A run whose state is `completed` but that has a `fail` or `abort` event, or whose state is `failed` but that has a `complete` event ("state and events disagree"; once for each run): a warning |
| `SBN-RUNLIN-UNUSED` | A dataset named by no run: a warning |
| `SBN-RUNLIN-NOIO` | A run with no inputs and no outputs: a warning |
| `SBN-RUNLIN-DUPLICATE` | Two jobs, two datasets or two runs with the same title (ignoring capital letters and spaces at both ends): a warning |
| `SBN-RUNLIN-EMPTY` | No job: a warning |

There is deliberately **no diagnostic about how many runs there are, about failures or about timing**. The warnings are never errors, also in a review.

## Drawn labels

The headings (`Namespace`, `Runs without a job`, `Datasets not used`, `Events`, `Kind missing or unknown`), the column headings, the numbers, `started:`, `ended:`, `job:`, the words `no runs written` and `no run written` and the caption words are drawn in English and cannot yet be translated (the same open point as the earlier types).

Gallery example: `website/examples/basics/204-run-lineage.sbnd`.
