# DMAIC project (`dmaic.project@1`)

Catalogue entry C060, "DMAIC". `dmaic.project@1` draws **one improvement project on one page**: Define, Measure, Analyze, Improve and
Control, as a row of five chevrons with what the team wrote under each, and a review gate between neighbouring phases. Everything shown
is something the author wrote. The drawing works nothing out: no statistic, no difference, no verdict. It records a project and certifies
nothing.

## What this version covers, and what it does not

The catalogue entry covers DMAIC project records, phase artifacts, measures, analyses and review evidence. This version covers
**one project, written once, as a record**. It is not a statistics package and does not decide whether a project is complete.

## The phases and their entries

| Item | Drawn as |
|---|---|
| The view | **The picture** |
| `container` element with `x_dmaic.phase` | One of the **five phases**: a chevron with the phase name, over a column |
| `object` element written indented under a phase | An **entry** in that phase |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. As in `kanban.board@1`, `sipoc.table@1` and `pdca.cycle@1`, **an element indented under a container is in that
container** (the profile's `nested_children`: `container` to `object`), and the entries stack in the order written.

The five phases are always drawn left to right in this order, whatever order the containers are written in: **Define, Measure,
Analyze, Improve, Control**. A phase container's own title is not drawn. The phase name is fixed.

## Settings

On a phase container (`metadata.x_dmaic`):

| Field | Type | Meaning |
|---|---|---|
| `phase` | text | `define`, `measure`, `analyze`, `improve` or `control` |
| `gate` | `open` or `passed` | The review at the **end** of the phase. `open` is the default |
| `gate_note` | text | Who reviewed and when, as the team wrote it. Drawn under the gate marker |

The gate of a phase is drawn in the gap **between that phase and the next**. Control has no phase after it: its `gate` and `gate_note` are
not read.

On an entry (`metadata.x_dmaic`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `note` | text | A short text drawn in small type under the entry's title |
| `kind` | `artifact`, `measure`, `analysis`, `action` or `evidence` | Drawn as a small word badge above the title |
| `baseline` | number | Measure entries only: the value before the change |
| `target` | number | Measure entries only: the value the team aims for |
| `unit` | text | Measure entries only: the unit, written after the numbers |

`baseline`, `target` and `unit` are read only on an entry of kind `measure`; on any other entry they are ignored (not drawn, not checked).

## What is drawn

- Five **chevrons** with the phase names, left to right, each over a column that holds its entries. A phase with no entries shows a
  dashed box saying `None written`.
- A **gate marker** in each of the four gaps: a filled green circle with a tick when the gate is `passed`, an outlined empty circle when
  it is `open`. The word `passed` or `open` stands under it, then the gate note, if any.
- On an entry, its kind as a small badge. An entry of kind `evidence` also has a small **evidence mark** (a magnifier) after the badge.
- On a measure entry the numbers **as written** with the unit: `12.5 -> 8 min` when it has both, `Baseline 12.5 min` or `Target 8 min`
  when it has one. No arithmetic, no mark of met or not met.
- An entry in no phase is listed under the picture, marked `(no phase)`. A container that cannot be a phase is listed there too, with the
  reason in brackets.

The drawing arithmetic is in `standard/presentation/rendering-dmaic.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-DMAIC-PHASE` | error; for a phase name that is only missing, an error in a review and a warning while drafting | a container has no `x_dmaic.phase` (missing), or a name that is not one of the five (error), or two containers name the same phase (error; their entries are drawn together in that phase), or an entry is in two phases (error), or an entry is in no container (missing) |
| `SBN-DMAIC-EMPTY` | warning | a phase has no entries, or no container names it |
| `SBN-DMAIC-ORDER` | warning | a phase has a passed gate while an earlier phase has an open gate (a phase with no container has an open gate) |
| `SBN-DMAIC-NUMBER` | error | a measure entry's `baseline` or `target` is written but is not a number (a text such as `"12"` is not a number) |
| `SBN-DMAIC-EVIDENCE` | warning | a phase has a passed gate but no entry of kind `evidence` or `artifact`: a review needs something to review |

A `gate` other than `open` or `passed`, and a `kind` other than the five words, are errors of the file's schema.

**Drafts.** A phase name or a phase placing that is missing is an **error when the file is checked as finished** (review level) and a
**warning while it is a draft**, so that a new container or entry, not yet filled in, can still be edited (the convention of
`flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1`, `sipoc.table@1` and `pdca.cycle@1`). The picture is the
same either way.

## Not included in this version

- **Statistical tests, capability indices and sigma levels.** Numbers are shown, not analysed.
- **Certification.** A passed gate is what the team wrote; the drawing certifies nothing.
- **Several projects on one page.** One view is one project.
- **Tollgate scheduling.** There are no dates to compute from; the gate note is text.

Gallery example: `website/examples/basics/157-dmaic-project.sbnd`.
