# Eight disciplines report (`eightd.report@1`)

Catalogue entry C061, "Eight disciplines". `eightd.report@1` draws **one corrective-action investigation on one page**: eight numbered
panels, D1 to D8, in two rows of four. Each panel has a status and what the team wrote under it. The drawing follows an investigation
from the team to prevention. It records the investigation and proves nothing about whether a fix works.

## What this version covers, and what it does not

The catalogue entry covers 8D investigations with team and context, containment, causes, corrections, validation and prevention
evidence. This version covers **one report, written once, as a record**. Filling in the panels does not show that a corrective action
is effective, and the drawing never says so.

## The disciplines and their entries

| Item | Drawn as |
|---|---|
| The view | **The picture** |
| `container` element with `x_eightd.discipline` | One of the **eight panels** |
| `object` element written indented under a discipline | An **entry** in that panel |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. As in `kanban.board@1`, `sipoc.table@1`, `pdca.cycle@1` and `dmaic.project@1`, **an element indented under a
container is in that container** (the profile's `nested_children`: `container` to `object`), and the entries stack in the order written.

The eight panels are always drawn in this order, whatever order the containers are written in: first row **D1, D2, D3, D4**, second row
**D5, D6, D7, D8**. A container's own title is not drawn. The name and the one-line description of each panel are fixed English text.

| Value | Panel | Description under the name |
|---|---|---|
| `d1` | D1 Team | Who is on the team |
| `d2` | D2 Problem | What went wrong |
| `d3` | D3 Containment | How customers stay protected |
| `d4` | D4 Causes | Why it happened |
| `d5` | D5 Corrective actions | What will fix the causes |
| `d6` | D6 Fix and validate | Proof that the fix works |
| `d7` | D7 Prevention | How it will not come back |
| `d8` | D8 Closure | Review and close |

## Settings

On a discipline container (`metadata.x_eightd`):

| Field | Type | Meaning |
|---|---|---|
| `discipline` | text | `d1` to `d8` |
| `status` | `open`, `active` or `done` | `open` is the default. Drawn as an outlined circle, a half-filled circle or a filled circle with a tick |

On an entry (`metadata.x_eightd`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `note` | text | A short text drawn in small type under the entry's title |
| `kind` | `member`, `fact`, `containment`, `cause`, `action`, `validation` or `prevention` | Drawn as a small word badge above the title |
| `owner` | text | Drawn as written, after the word Owner |
| `verified` | `yes` or `no` | Cause entries only. Drawn as a mark with the words `verified` or `not verified`. `no` is the default |

`verified` is read only on an entry of kind `cause`; on any other entry it is ignored (not drawn, not checked).

## What is drawn

- A **summary strip** over the panels: `n of 8 disciplines done`, where `n` is the number of panels whose status is `done`.
- Eight **panels**, each with a number badge (D1 to D8), the discipline name, a status marker at the right, the one-line description and
  the entries stacked below. A panel with no entries shows a dashed box saying `None written`. A panel no container names is drawn
  empty with status open.
- In D4, when it holds at least one cause, the line `k of m causes verified`: `m` counts the entries of kind `cause` in D4 and `k` those
  marked `verified yes`. These two counts and the strip are the only values the drawing works out.
- An entry in no discipline is listed under the picture, marked `(no discipline)`. A container that cannot be a panel is listed there
  too, with the reason in brackets.

The drawing arithmetic is in `standard/presentation/rendering-eight-disciplines.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-8D-DISCIPLINE` | error; for a name that is only missing, an error in a review and a warning while drafting | a container has no `x_eightd.discipline` (missing), or a value that is not `d1` to `d8` (error), or two containers name the same discipline (error; their entries are drawn together in that panel), or an entry is in two disciplines (error), or an entry is in no container (missing) |
| `SBN-8D-EMPTY` | warning | a discipline whose status is `active` or `done` has no entries |
| `SBN-8D-ORDER` | warning | a discipline is `done` while an earlier one is not (a discipline with no container is not done) |
| `SBN-8D-CAUSE` | warning | D5 has an entry of kind `action` but D4 has no cause marked `verified yes`: the actions rest on no verified cause |
| `SBN-8D-VALIDATION` | warning | D6 is `done` but has no entry of kind `validation`: completing the form does not prove the fix worked |
| `SBN-8D-MEMBER` | warning | D1 has a container but no entry of kind `member` |

A `status` other than the three words, a `kind` other than the seven words and a `verified` other than `yes` or `no` are errors of the
file's schema.

**Drafts.** A discipline name or placing that is missing is an **error when the file is checked as finished** (review level) and a
**warning while it is a draft** (the convention of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1`,
`sipoc.table@1`, `pdca.cycle@1` and `dmaic.project@1`). The picture is the same either way.

## Not included in this version

- **A D0 emergency-response step.** The report starts at D1.
- **Effectiveness statistics.** Nothing measures whether the fix worked; D6 holds what the team wrote.
- **A sign-off workflow.** A `done` status is what the team wrote; nobody approves it.
- **Cost.**
- **Several reports on one page.** One view is one report.
- **Automatic root-cause discovery.** A cause is verified because the author says so.

Gallery example: `website/examples/basics/158-eightd-report.sbnd`.
