# PDCA cycle (`pdca.cycle@1`)

Catalogue entry C059, "PDCA and PDSA". `pdca.cycle@1` draws **one turn of an improvement cycle on one page**: Plan, Do, Check
(or Study, for PDSA) and Act, as four stage boxes in a loop with arrows between them. Each stage lists what the team wrote.
Everything shown is something the author wrote. The one thing the drawing works out is a mark, met or not met, for a Check
entry that has both a target and an observed number. Nothing is run, no statistics are computed and no advice is given.

## What this version covers, and what it does not

The catalogue entry covers PDCA and PDSA cycles that link plan, intervention, observations, study or check, and next action.
This version covers **one turn of one cycle**. It does not prove that the change caused the result, and it does not force a
single pass: the return arrow only says that the next turn starts from the Act stage.

## The stages and their entries

| Item | Drawn as |
|---|---|
| The view | **The picture.** Its option `variant` chooses the title of the third stage |
| `container` element with `x_pdca.stage` | One of the **four stages** |
| `object` element written indented under a stage | An **entry** in that stage |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. As in `kanban.board@1` and `sipoc.table@1`, **an element indented under a container is in that container**
(the profile's `nested_children`: `container` to `object`), and the entries stack in the order written.

The four stages are always drawn as a loop, whatever order the containers are written in:

| `x_pdca.stage` | Number and title | Place | What its entries are |
|---|---|---|---|
| `plan` | 1 Plan | top left | what the team intends: a question, a prediction |
| `do` | 2 Do | top right | what was actually done |
| `check` | 3 Check (3 Study in PDSA) | bottom right | what was seen: observations, with an optional measure, target and observed number |
| `act` | 4 Act | bottom left | the next action: adopt, adapt or abandon, written as text, with an optional decision word |

A stage container's own title is not drawn. The stage title is fixed.

## Settings

View option (`projection.options`), optional:

| Option | Meaning |
|---|---|
| `variant` | `pdca` (the default): the third stage is titled **Check**. `pdsa`: the third stage is titled **Study**. Only the title changes; the stage value in the file is still `check` |

On a stage container (`metadata.x_pdca`): `stage`, one of `plan`, `do`, `check`, `act` (text).

On an entry (`metadata.x_pdca`), all optional:

| Field | Type | Read in | Meaning |
|---|---|---|---|
| `note` | text | any stage | A short text drawn in small type under the entry's title |
| `measure` | text | Check | What was measured, in words |
| `target` | number | Check | The number the team aimed for |
| `observed` | number | Check | The number the team saw |
| `direction` | `higher` or `lower` | Check | Which way is better. `higher` is the default |
| `decision` | text | Act | `adopt`, `adapt` or `abandon` |

A field is read only in the stage named in the table; in another stage it is ignored (not drawn, not checked).

## What is drawn

- Four **stage boxes** with a number badge and the stage title, in a two-by-two loop: Plan top left, Do top right, Check (Study)
  bottom right, Act bottom left.
- Four **arrows**, clockwise: Plan to Do, Do to Check (Study), Check (Study) to Act and Act back to Plan. The last one is
  dashed and labelled **next cycle**. It is the same arrow that closes the loop: it does not start a second cycle.
- A stage with no entries shows a dashed box saying `None written`.
- On a Check entry, the `measure` as a small line, then the numbers as written (`Target 8, observed 6.5`, with `(lower is
  better)` when the direction is `lower`). When it has **both** numbers, a small mark **met** or **not met** stands before them.
  With `direction` `higher` (or none) it is **met** when `observed` is greater than or equal to `target`. With `lower` it is
  **met** when `observed` is less than or equal to `target`. Otherwise it is **not met**. This is the only thing the drawing works out.
- On an Act entry, its `decision` as a small pill.
- An entry in no stage is listed under the picture, marked `(no stage)`. A container that cannot be a stage is listed there
  too, with the reason in brackets.

The drawing arithmetic is in `standard/presentation/rendering-pdca.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-PDCA-STAGE` | error; for a stage name that is only missing, an error in a review and a warning while drafting | a container has no `x_pdca.stage` (missing), or a name that is not one of the four (error), or two containers name the same stage (error; their entries are drawn together in that stage), or an entry is in two stages (error), or an entry is in no container (missing) |
| `SBN-PDCA-EMPTY` | warning | a stage has no entries, or no container names it |
| `SBN-PDCA-MEASURE` | warning | a Check entry has a `target` but no `observed`, or the other way round. The mark met or not met needs both |
| `SBN-PDCA-NUMBER` | error | a Check entry's `target` or `observed` is written but is not a number (a text such as `"80"` or `"about half"` is not a number) |
| `SBN-PDCA-DECISION` | warning | an Act entry has a `decision` that is not `adopt`, `adapt` or `abandon` (the word is drawn as written) |

A `direction` other than `higher` or `lower`, and a `variant` other than `pdca` or `pdsa`, are errors of the file's schema.

**Drafts.** A stage name or a stage placing that is missing is an **error when the file is checked as finished** (review level)
and a **warning while it is a draft**, so that a new container or entry, not yet filled in, can still be edited (the convention
of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1` and `sipoc.table@1`). The picture is the same
either way.

## Not included in this version

- **Several cycles on one page.** One view is one turn. The return arrow only points to the next turn.
- **Statistical significance.** The mark compares two numbers; it says nothing about chance.
- **Run charts and control charts.** They are a different catalogue entry.
- **Automatic adopt, adapt or abandon advice.** The decision is written by the team.
- **DMAIC and 8D.** They are separate catalogue entries; this profile is not generalised to cover them.

Gallery example: `website/examples/basics/156-pdca-cycle.sbnd`.
