# Brainstorm record (`brain.record@1`)

Catalogue entry C030, "Brainstorming". `brain.record@1` draws **one brainstorm record**: the **prompt** (the question the group was asked) in a header band, and the **ideas**
that were captured, as note cards in the order they were written, optionally in **rounds**. A card may show who contributed the idea, a note and a **status** (`kept`, `parked` or the
author's own word). It records **what was written**. It never ranks, groups, scores or judges an idea.

## What this version covers, and what it does not

The catalogue entry describes a live whiteboard: sessions, contributions and session controls. SBN is a notation, so **this profile records the output of a brainstorm as a
static diagram**. It does not run or control a session, and it never claims that a single author's board is a multi-person brainstorm: a record with one contributor, or none, is
only a list of what that author wrote. The catalogue entry covers "local brainstorming capture and organisation" and excludes "claiming a single-user board supplies
multi-user brainstorming", and so does this version. *Interpretation note for the owner to confirm:* the live-session parts of the entry ("closed shared contributions and session
controls") are read as outside a notation; the record keeps the contributions, not the session.

Grouping ideas into themes is a different profile (affinity), and voting is another (multivoting). Neither is done here.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: the header band, then the blocks one below the other |
| view option `prompt` | The **header band**: the word `Prompt` and the question as written, wrapped |
| `container` element (optionally `x_brain.kind round`) | A **round**: a block with the container's title as its heading. The ideas written inside it belong to it |
| `object` element (optionally `x_brain.kind idea`) | An **idea**: a card |
| `note` | A note. It stands to the right of the picture. It is not an idea |

No role was added: `container` already means "a group that holds things" and `object` "a plain box". There are no relations.

## Settings

The view option `prompt` (text, optional) is the question the group was asked, drawn as written. It is never computed. On a round (`metadata.x_brain`), `kind` is optional (`round`).
On an idea (`metadata.x_brain`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `idea` | What the element is. A missing kind is accepted: an object is an idea and a container is a round. Any other word is an error and the element is still drawn |
| `contributor` | text | Who contributed it, as written. Drawn small, as `From: ...`. The word `anonymous` is drawn as written and is **not a guarantee of anonymity** |
| `round` | text | A round label, as written and never parsed. Used for a heading **only** when the idea is outside every container (see below) |
| `note` | text | A short text drawn in small type |
| `status` | `kept`, `parked` or the author's word | Drawn as written at the top of the card. Any word other than `kept` or `parked` is a warning and is still drawn. `parked` also gives the card a dashed outline |

The idea itself is the title of the element. Every authored text is drawn (prompt, round names, ideas, contributors, notes and statuses): a card grows to hold it.

## Rounds: one mechanism

**Rounds are written as containers.** An idea written inside a `container` is a member of that round and is drawn under its heading, in the order written. **An idea's own `round` text is
ignored when the idea is inside a container.** An idea outside every container goes in an **unlabelled first block**, unless it has `round` text: ideas outside every container with
the same `round` text (trimmed, compared as written) stand together under a heading made of that text, in the order of their first appearance. The blocks are drawn in this order:
the unlabelled block (when it holds an idea), the blocks made from `round` text, then the container rounds in the order written. The ideas of a block are cards in a grid left to
right, **at most four in a row**, wrapping to the next row.

A round inside a round, an idea inside an idea and a round inside an idea are errors (`SBN-BRAIN-NEST`); the inner element is still drawn, as if it stood beside the outer one (an
inner round as a round of its own after the others; an inner idea right after its holder in the same block). The compact source form cannot write an element inside an object, so an
idea inside an idea can only come from the long form (a `members` list on an object) or from an editor.

## What is drawn

- The **header band** (blue outline) with the prompt, when there is one.
- Each **block** with its heading (the round's name, as written) and its cards. A round with no idea is drawn as its heading alone.
- Each **card**: the status word as written (when there is one), the idea, then the contributor and the note in small type. A **parked** idea has a dashed outline and a grey fill; any other idea has an
  amber outline.
- A **caption** under the record: `n ideas in r rounds (p parked)` (`1 idea`, `1 round` when the number is 1). `n` counts the ideas drawn, `r` the blocks that have a heading (the
  container rounds and the blocks made from `round` text) and `p` the ideas whose status is exactly `parked`.

There is **no count per contributor, no duplicate count, no ranking and no theme**. The only derived value is the caption. The drawing arithmetic is in
`standard/presentation/rendering-brainstorm.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-BRAIN-PROMPT` | warning while drafting, error in a review | the view has no `prompt` |
| `SBN-BRAIN-KIND` | error | an object `kind` other than `idea`, or a container `kind` other than `round` |
| `SBN-BRAIN-STATUS` | warning | a `status` word other than `kept` or `parked` |
| `SBN-BRAIN-EMPTY` | warning | the record has no idea; a round has no idea |
| `SBN-BRAIN-DUPLICATE` | warning | an idea whose text is the same as an earlier idea after trimming and ignoring capitals (the later one is marked) |
| `SBN-BRAIN-NEST` | error | a round inside a round or inside an idea; an idea inside an idea |

There is **deliberately no check on the number of ideas or of contributors**, and none that says an idea is good, bad, a repeat in meaning or off topic.

**Drafts.** A missing prompt is an **error when the file is checked as finished** (review level) and a **warning while it is a draft** (the convention of the other process types).
The picture is the same either way, except that a missing prompt draws no header band.

## Not included in this version

- **Running or controlling a live session**, and **timers**.
- **Voting** and **ranking**.
- **Grouping** and **themes** (a separate profile).
- **Anonymity guarantees**: `anonymous` is only a word.
- **Attendance** and **per-contributor statistics**.

Gallery example: `website/examples/basics/177-brainstorm-record.sbnd`.
