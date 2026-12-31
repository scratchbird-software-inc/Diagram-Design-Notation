# Incident timeline (`incident.timeline@1`)

Catalogue entry C109, "Incident response". `incident.timeline@1` draws a one-page record of an incident **as the people
involved wrote it**: what was happening, when, what was tried and what is still open. It records. It executes nothing,
pages nobody and asserts no cause: every entry is something somebody wrote, and the picture only puts the entries in
time order and counts them.

## What this version covers, and what it does not

The catalogue entry covers incident records, timeline, impact, hypotheses, actions, runbook links and supplied status
updates. This version covers one incident in one view, with those parts. Coordination shared between teams (the
"closed shared response coordination" of the entry) is outside this version and is not drawn.

## The incident and its entries

| Item | Drawn as |
|---|---|
| The view | **The incident.** Its header shows the severity, the status, the impact and, when given, the lead (view options below) |
| `object` element | An **entry**: one row of the timeline |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added: an entry is an `object`, the standard's plain "something you want to name", and its meaning comes
from `x_incident.kind`.

## Settings

View options (`projection.options`), all text, none judged:

| Option | Meaning |
|---|---|
| `severity` | The severity as written, for example `sev1` to `sev4` |
| `status` | `open`, `mitigated` or `resolved` is the usual set; other words are shown as written |
| `impact` | A short text on who or what was affected |
| `lead` | The person leading the response, optional |

On an entry (`metadata.x_incident`):

| Field | Meaning |
|---|---|
| `time` | **Required.** A date and time, ISO 8601: `YYYY-MM-DDTHH:MM`, with optional seconds (and a fraction) and an optional offset, `Z` or `+HH:MM` / `-HH:MM`. A space may stand for the `T`. A date with no time of day is not enough |
| `kind` | `detected`, `update`, `hypothesis`, `action`, `mitigated` or `resolved` |
| `who` | Text, optional: who wrote or did it |
| `state` | For a hypothesis: `open`, `confirmed` or `rejected`. For an action: `open` or `done`. Other kinds have no state |
| `runbook` | Text, optional: the name or address of a runbook. It is **shown as text only**; it is never followed or fetched |

## Time

The time is shown **exactly as written**: nothing is converted to another zone, and nothing is added. For the order and for
the minute counts the time is read with its own offset when it has one; a time with **no offset is read as if it were UTC**
(for that arithmetic only). Two entries that differ only in the way the zone is written are therefore the author's
business. Reading a time never uses the machine's time zone, so the picture is the same on every machine.

## What is drawn

- A **header** (only when at least one of the four options is set): the severity and the status as pills, the lead as
  text, and the impact on a line of its own.
- A **summary strip**, derived from the entries and nothing else: the number of entries; the whole minutes from
  `detected` to `mitigated` and to `resolved` (rounded **down**), `n/a` when either entry is missing or earlier than
  `detected`; the number of open actions and the number of open hypotheses. When there are several `detected`,
  `mitigated` or `resolved` entries, the first of each by time is used.
- The **entries** one under another in **time order**; entries at the same time stay in the order written. An entry whose
  time cannot be read is drawn after the others, in the order written, with an empty red dot on the rail. Each row has the time, a
  kind badge, the title, the state as a word with a marker (open is an empty circle, done or confirmed a filled one,
  rejected a crossed circle with the title struck through), who, and the runbook as a small line. Colour is never the
  only sign: the badge and the state say the word.

The drawing arithmetic is in `standard/presentation/rendering-incident.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-INCIDENT-TIME` | error; for a time that is only missing, an error in a review and a warning while drafting | an entry has no time (missing), or its time cannot be read (always an error) |
| `SBN-INCIDENT-ORDER` | warning | a `mitigated` or `resolved` entry is earlier than the first `detected` entry |
| `SBN-INCIDENT-KIND` | error in a review, warning while drafting | an entry has no kind, or a kind that is not one of the six |
| `SBN-INCIDENT-STATE` | warning | a hypothesis or an action has no state, or a state its kind does not have |
| `SBN-INCIDENT-NOBEGIN` | warning | the view has entries and none of them is `detected` (an empty view has no warning) |

**Drafts.** A time or a kind that is missing, and a kind that is unknown, is an **error when the file is checked as finished** (review
level) and a **warning while it is a draft**, so that a new entry, not yet filled in, can still be edited (the convention of
`flow.metrics@1`, `resource.load@1` and `lineage.dataset@1`). A time that is written but cannot be read is always an error. The picture
is the same either way: an entry with no kind or an unknown kind has a dashed grey badge saying `no kind` or `unknown`.

## Not included in this version

- **Postmortem and causal claims** (C110): contributing factors, blame, root cause. A hypothesis is a hypothesis; a
  `confirmed` hypothesis is what the author says it is, not a finding of this standard.
- **Problem records** (C111), **service requests** (C112) and **live monitoring feeds** (C113).
- **Paging**, escalation and any automatic remediation. Nothing here acts.
- **Links that are followed.** A runbook is text.
- **Time-zone conversion**, and any **service-level judgement** (no entry or span is called late or within target).

Gallery example: `website/examples/basics/154-incident-timeline.sbnd`.
