# Affinity grouping record (`affinity.record@1`)

Catalogue entry C031, "Affinity grouping". `affinity.record@1` draws **one affinity grouping record**: notes (ideas, observations) arranged into the **named groups the author
formed**. Every note keeps its **original number**, so the original placement is never lost; a note may be **annotated into other groups** with small tags; and a note may carry a
**discussion pin** with the author's reason. It records **the grouping the author made**. It never says that the groups are agreed, never counts a pin as a vote and never ranks.

## What this version covers, and what it does not

The catalogue entry describes a live affinity board: people moving notes into groups during a session. SBN is a notation, so **this profile records the result as a static
diagram**. It does not run or control a session and it does not move notes. The catalogue entry says that affinity grouping and native discussion pins are **distinct modes**,
that a note may have **more than one group annotation** and that arrangements are **explicit and count-based**; it excludes "treating pins as ballots, equating affinity with
consensus or losing original placements", and so does this version. *Interpretation note for the owner to confirm:* the live parts of the entry (a board being worked on, moving
notes, drag and drop) are read as outside a notation; the record keeps the grouping, the numbers and the pins, not the session. (The brainstorm record, `brain.record@1`, is read in
the same way.)

Voting is a different profile (multivoting). A pin here is a mark for discussion with the author's reason; it is **never a ballot**, is never added up per note and is not used
to order anything. The only count of pins is the number in the caption.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: group blocks in a grid, the caption below |
| `container` element (optionally `x_affinity.kind group`) | A **group**: a block with the container's title as its heading. The notes written inside it belong to it |
| `object` element (optionally `x_affinity.kind note`) | A **note**: a card stacked in its group's block |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not an affinity note |

No role was added: `container` already means "a group that holds things" and `object` "a plain box". There are no relations and no view option.

## Settings

On a group (`metadata.x_affinity`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `group` | What the element is. A missing kind is accepted. Any other word is an error and the element is still drawn |
| `note` | text | A short remark about the group, drawn in small type under its count line |

On a note (`metadata.x_affinity`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `note` | What the element is. A missing kind is accepted. Any other word is an error and the element is still drawn |
| `also` | text | The names of **other groups** the note is also annotated with, separated by commas. Each name is matched against the group titles ignoring capitals and spaces at the ends. Drawn as one small tag for each name, as written |
| `pin` | text | The author's reason for a discussion pin, drawn as a pin mark and `Pin:` and the reason. **Never a vote** |
| `contributor` | text | Who wrote the note, as written. Drawn small, as `From: ...` |

The note itself is the title of the element; the group name is the title of the container. Every authored text is drawn: a card or a block grows to hold it.

## Groups: one mechanism

**Groups are written as containers.** A note written inside a `container` is a member of that group and is drawn in its block, in the order written. A note outside every container
is drawn in a **dashed Ungrouped block**, which comes last and is **not a group** (it is not counted as one).

**The original number.** Every note has a number: its position, counting from 1, among **all the notes of the view in the order written**, whichever block it is drawn in. It is
drawn as `#n` at the top of the card. A note written first and left outside every group is `#1` even though its block comes last. The drawing never renumbers: the number
depends only on the order in which the notes are written.

**Also.** A note stays in its own group and keeps its own number; `also` adds tags, not copies. The group a name matches shows the note in its count line as `(+m also)`, where `m` is
the number of notes elsewhere that name this group (a name written twice counts once; a note that names its own group is an error and is not counted). If two groups have the same
title, a name matches the first of them.

A group inside a group, a group inside a note and a note inside a note are errors (`SBN-AFFINITY-NEST`); the inner element is still drawn, as if it stood beside the outer one (an
inner group as a group of its own after the others; an inner note right after its holder in the same block). The compact source form cannot write an element inside an object, so a
note inside a note can only come from the long form (a `members` list on an object) or from an editor.

## What is drawn

- The **group blocks** in the order written, in a grid left to right, **at most four in a row**, wrapping to the next row; the blocks of a row are as tall as the tallest. Then the
  Ungrouped block, when a note is outside every group, in the next place of the grid.
- Each block: the **heading** (the group's name, as written), the **count line** `n notes` (`1 note` when 1; `n notes (+m also)` when `m` is more than 0), the group's remark in small type, and the
  **cards** stacked under it in the order written.
- Each **card**: `#n`, a **pin mark** at the top right when the note has a pin, the note, then `From: ...` for the contributor, `Pin: ...` with the reason and one tag `also: ...` for each group name.
- A **caption** under the picture: `g groups, n notes, p pins` (`1 group`, `1 note`, `1 pin` when the number is 1). `g` counts the groups (not the Ungrouped block), `n` all the notes drawn, also those
  in the Ungrouped block, and `p` the notes that have a pin.

There is **no percentage, no ranking, no score and no claim of consensus**. The only derived values are the count line of a block, its `+m also` and the caption. The drawing
arithmetic is in `standard/presentation/rendering-affinity.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-AFFINITY-KIND` | error | a container `kind` other than `group`, or an object `kind` other than `note` |
| `SBN-AFFINITY-ALSO` | warning, or error | an `also` name that matches no group title is a warning; an `also` that names the note's own group is an error |
| `SBN-AFFINITY-NEST` | error | a group inside a group or inside a note; a note inside a note |
| `SBN-AFFINITY-DUPLICATE` | warning | two groups with the same title ignoring capitals and spaces at the ends (the later one is marked); two notes with the same text in one group (the later one is marked) |
| `SBN-AFFINITY-EMPTY` | warning | a group has no note; the view has no note |
| `SBN-AFFINITY-UNGROUPED` | warning while drafting, error in a review | a note is outside every group |

There is **deliberately no check on the number or size of the groups** and none on pins.

**Drafts.** A note outside every group is an **error when the file is checked as finished** (review level) and a **warning while it is a draft** (the convention of the other process
types). The picture is the same either way.

## Not included in this version

- **Live sessions** and **moving notes**.
- **Voting**: a pin is never a ballot (use the multivoting profile for votes).
- **Consensus claims** and **rankings**.
- **Automatic clustering**: the groups are the author's.

Gallery example: `website/examples/basics/178-affinity-record.sbnd`.
