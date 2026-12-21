# Request management (`req.board@1`)

Catalogue entry C112, "Request management". `req.board@1` draws **one service request record**: for each request, **who asked**, **who owns it**, the **information that is required**, which of that information has been **provided**, how far the request has **progressed** along the stages the author names, and the **evidence** that it was fulfilled. It records **what the author wrote**. It never provisions or fulfils anything, never defines a service catalogue, never decides that a request is complete, and never measures a service level.

## What this version covers, and what it does not

The catalogue entry includes "Service-request records, required information, configurable progress, owners and fulfilment evidence" and excludes "A universal service catalogue or automated provisioning engine". DDN is a notation, so **this profile writes down requests; it decides nothing**. The identifiers, requests, names, information items and evidence are **text the author writes, drawn as written**.

**Not in version 1:** a service catalogue, request forms or templates, approvals, automated provisioning or fulfilment, service-level timers, due dates and ageing, queues or assignment rules, linking requests to changes or incidents.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The record**: the header band, the table, the caption |
| `object` element (`x_req.kind request`, or no kind) | A **request**: one row of the table, in the order written |
| `note` | A note of the drawing. It stands to the right. It is not a request |

No role was added and the profile has no relation.

## Settings

The view options (all text), written under `projection.options` of the view. **Option names:** `req_board`, `req_stages` and `req_note` are all prefixed, because `board` and `stages` are words other profiles use for other things (`scale` is used by the schedule profiles). No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `req_board` | text | The name of the record as written, for example `IT requests, week 12`. Drawn in the header band. Required |
| `req_stages` | text | The author's ordered stage names from first to last, separated by semicolons, for example `received; information needed; in progress; fulfilled`. At least two different names. The **last name is the fulfilled stage**. Required |
| `req_note` | text | Optional. A note as written, drawn in the band under the ladder |

On a request (`metadata.x_req`), all optional, all text as written except where a rule is named: `kind` (`request`; a missing kind is accepted, any other word is an error), `id`, `requester`, `owner`, `needs` (a list separated by semicolons: the required information items), `provided` (a list in the same form: the items that have been provided), `stage` (one of the names in `req_stages`), `evidence` (the fulfilment evidence) and `note`. The title of the element is the request as written.

## The lists and the matches

`req_stages`, `needs` and `provided` are split at **every semicolon**, each item trimmed, empty items dropped. Two texts are the same when they are equal **ignoring capital letters and spaces at both ends** (inner spaces count). A `needs` item is **provided** when some `provided` item is the same as it; a `provided` item that is the same as no `needs` item is **not in needs**. A `stage` matches a stage name by the same comparison (the first one when `req_stages` repeats a name, which is an error); the stage name drawn in a cell is the name as written in `req_stages`, and a stage that is not one of the stages is drawn as written. The **fulfilled** stage is the last name of `req_stages`: a request is at the fulfilled stage when its `stage` is the same as the last name by the comparison above (this is by text, so when the last name repeats an earlier one the request counts as fulfilled and is drawn at the earlier position).

## The table

The columns are **No.**, **Request** (the id, the request as written, the note), **Requester**, **Owner**, **Information**, **Progress** and **Evidence**. The Information cell draws every `needs` item on its own line with a small box before it: **filled with a tick** when the item is provided, an **empty outlined box** when it is not. After the needs items, each `provided` item that matches no needs item is drawn on its own line with a filled ticked box and the words `(not in needs)` after it. Under the lines, a tally `p of n` in small type. A long item wraps under its first word, the box stays on the first line. The Progress cell holds the stage name and the **strip**: one small box for each stage, left to right, filled up to and including the stage (with a dark ink, or the accent of the theme under a dark theme) and empty (an outline) after it; a missing or unrecognised stage gets empty boxes.

## The only derived values

The row **numbers** (1, 2, 3 in the order written), the **tally** `p of n` of each request (n is the number of `needs` items, p is the number of them that are provided; left out when n is 0) and the **caption** `n requests: received 1, information needed 2, in progress 2, fulfilled 1`: after the colon one count for each stage in the order of `req_stages`, written as the stage name and the count. Zero counts are left out; `1 request`; a request with a missing or unknown stage is counted only in n; with no stage counted the part after the colon is left out. There is no percentage, completion claim, service level, age or due date.

## Diagnostics

| Code | When |
|---|---|
| `DDN-REQ-BOARD` | No `req_board`: a warning while drafting, an error in a review |
| `DDN-REQ-STAGES` | Fewer than two different names or a repeated name: an error. Missing: a warning while drafting, an error in a review |
| `DDN-REQ-STAGE` | A `stage` that is not one of the stages: an error (checked when the stages are written). A missing stage: a warning |
| `DDN-REQ-KIND` | An unknown `x_req.kind`: an error. A missing kind is accepted |
| `DDN-REQ-PROVIDED` | A `provided` item that matches no `needs` item: a warning |
| `DDN-REQ-FULFILLED` | A request at the last stage with `needs` items that are not all provided (fulfilled with information outstanding): a warning. A request at the last stage with no evidence (fulfilled without evidence): a warning |
| `DDN-REQ-OWNER` | A request with no owner: a warning |
| `DDN-REQ-DUPLICATE` | Two requests with the same id text (compared as above): a warning |
| `DDN-REQ-EMPTY` | No request: a warning |

There is deliberately **no diagnostic about the number of requests, about age or due dates, or about service levels**.

## Drawn labels

The column headings, the tally, the words `(not in needs)` and the caption's "request" word are drawn in English and cannot yet be translated (the same open point as the earlier types).
