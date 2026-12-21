# Postmortem record (`pm.record@1`)

Catalogue entry C110, "Postmortems". `pm.record@1` draws **one postmortem record**: what happened (a **timeline** of events), what it affected (the **impact**), the conditions the author lists as **contributing factors** with the **evidence** for each, and the **follow-up actions**, each with the factors it addresses. It records **what the author wrote**.

## What this version covers, and what it does not

The catalogue entry includes "Postmortem timeline, contributing factors, impact, evidence and follow-up actions" and excludes "AI-invented causation or automatically assigning blame". DDN is a notation, so **this profile writes down a postmortem; it decides nothing**. The title, incident, summary, impact, times, events, sources, factors, categories, evidence, owners, due dates and notes are **text the author writes, drawn as written**. The fixed vocabulary has **no cause, fault or blame field**: the profile never infers a cause, never names a root cause, never assigns blame to a person or a team, and never says that a follow-up action will prevent a recurrence. A factor is only "a condition the author lists", and the link from an action to a factor only says what the author wrote.

**Not in version 1:** causal diagrams or a five-whys chain (the whys tree and fishbone profiles cover them), severity or priority scoring, an incident timeline of machine events (the incident timeline profile covers it), recurrence claims, person-level attribution, linking to tickets, running the follow-up.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The record**: the header band, the three sections and the caption |
| `object` element with `x_pm.kind event` | An **event**: one row of the Timeline, in the order written |
| `object` element with `x_pm.kind factor` | A **factor**: one card of Contributing factors, numbered F1, F2, ... in the order written |
| `object` element with `x_pm.kind action` | An **action**: one row of the table of Follow-up actions, numbered A1, A2, ... in the order written |
| `object` element with no kind or another kind | Listed under a last heading, **Kind missing or unknown** (an unknown kind is an error; a missing kind is a warning while drafting and an error in a review) |
| `note` | A note of the drawing. It stands to the right. It is not an entry |

No role was added and the profile has no relation. Entries of one kind keep the order in which they are written; the three kinds are grouped into their own sections wherever they stand in the file.

## Settings

The view options (all text), written under `projection.options` of the view. **Option names:** all five are prefixed with `pm_`, because `title`, `summary`, `note` and similar words are used elsewhere. No existing option has any of these names (`scale` belongs to the Gantt chart and is not used).

| Option | Type | Meaning |
|---|---|---|
| `pm_title` | text | The title of the postmortem as written. Drawn in the header band. Required |
| `pm_incident` | text | The incident name or reference and its period, as written. Never parsed or checked |
| `pm_summary` | text | A summary of what happened, as written. Drawn under the small heading Summary |
| `pm_impact` | text | Who or what was affected, and how, as the author states it. Drawn under the small heading Impact |
| `pm_note` | text | Optional. A note as written, drawn at the end of the band |

On an entry (`metadata.x_pm`), all optional, all text as written except where a fixed word is named:

| Field | On | Meaning |
|---|---|---|
| `kind` | all | `event`, `factor` or `action`. Any other word is an error; a missing kind is a warning while drafting and an error in a review |
| `time` | event | When it happened, as written (never parsed; may be a clock time, a date, "day 2"). Drawn in the left column |
| `source` | event | Where the observation comes from, as written. Drawn under the event after the word `Source:` |
| `category` | factor | A label as written (optional). Drawn above the factor in small bold type |
| `evidence` | factor, action | The evidence for the factor, or the follow-up evidence of the action, as written |
| `owner` | action | Who owns the action, as written |
| `due` | action | When it is due, as written. Never parsed |
| `status` | action | One of the fixed lowercase words `open`, `in progress`, `done`, `dropped`. Missing is allowed (the chip is left out); any other word, including `Done`, is an error |
| `addresses` | action | A list of factor titles separated by semicolons |
| `note` | all | An optional note, drawn in small type |

The **title** of the element is what happened (event), the contributing factor as the author states it (factor) or the follow-up action (action).

## The addresses

`addresses` is split at **every semicolon**, each item trimmed, empty items dropped. An item **matches** the factor with the same title, **ignoring capital letters and spaces at both ends**; when two factors have the same title the **first** one is matched. The Addresses cell of an action holds the **numbers of the matched factors**, in rising order, each once, written `F1, F3`. An item that matches no factor is an error and is **never drawn** in the cell (the text stays in the source); an action that matches nothing has an empty cell.

## The layout

- **Header band**: the title (largest, bold), the incident (bold), the summary and the impact (each under its small heading), the note. A part that is not written is left out.
- **Timeline**: one row for each event: the time in a left column, a **vertical rule with a dot** for each event, the event text and, in smaller type, the source and the note. The rule runs from the first dot to the last (none for a single event).
- **Contributing factors**: one card for each factor: the number F1, F2, ..., the category (small bold type), the factor text, the evidence line (after the word `Evidence:`) and the note.
- **Follow-up actions**: a table with the columns **No.** (A1, A2, ...), **Action**, **Owner**, **Due**, **Addresses**, **Status** and **Evidence**. The Status cell is a **white chip with a coloured outline and a dot** for each word (so that it is read on a light and on a dark surface; a grey chip for an unknown word, drawn as written).
- A section with **no entries** is drawn with its heading and the words `none written`.
- Every row and card grows to hold every word. **Nothing is cut and no text is hidden.**

## The only derived values

The factor numbers (F1, F2, ... in the order written), the action numbers (A1, A2, ...), the Addresses cells and the **caption** `e events, f factors, a actions: o open, p in progress, d done, x dropped`. The three counts are always written (`1 event`); a status count of zero is left out; the part after the colon is left out when no action has a status word; an action with an unknown or missing status is counted only in the number of actions. There is no ranking of factors, no percentage, no "root cause" wording and no recurrence claim.

## Diagnostics

| Code | When |
|---|---|
| `DDN-PM-TITLE` | No `pm_title`: a warning while drafting, an error in a review |
| `DDN-PM-KIND` | An unknown kind: an error. A missing kind: a warning while drafting, an error in a review |
| `DDN-PM-STATUS` | An unknown status word: an error |
| `DDN-PM-ADDRESS` | An `addresses` item that matches no factor: an error |
| `DDN-PM-UNADDRESSED` | A factor that no action addresses (factor with no follow-up action): a warning. The warning is about the record only |
| `DDN-PM-ACTION` | An action that addresses no factor, and an action with no owner: a warning |
| `DDN-PM-DONE` | Status `done` with no evidence (done without follow-up evidence): a warning |
| `DDN-PM-EVIDENCE` | A factor with no evidence: a warning |
| `DDN-PM-TIME` | An event with no time: a warning |
| `DDN-PM-DUPLICATE` | Two factors with the same title, or two actions with the same title (compared as above): a warning |
| `DDN-PM-EMPTY` | No events, no factors and no actions: a warning |

There is deliberately **no diagnostic about the number of entries, about blame-related words in free text, or about whether the factors are complete.**

## Drawn labels

The section headings, the small headings Summary and Impact, the words `Source:`, `Evidence:` and `none written`, the column headings, the status words and the caption are drawn in English and cannot yet be translated (the same open point as the earlier types).
