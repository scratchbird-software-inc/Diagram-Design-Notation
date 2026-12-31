# Definition of Done sheet (`dod.sheet@1`)

Catalogue entry C045, "Definition of Done and increment evidence". `dod.sheet@1` draws **a Definition of Done and the evidence recorded
for one increment, as the author wrote it down**: a versioned list of done criteria, the items that make up the increment, and the evidence
recorded against each criterion. It **records**. It never treats a checked box as independently verified product quality, and it never
decides that the increment is done.

## What this version covers, and what it does not

C045 covers "versioned Definition of Done, increment scope and evidence of criterion checks" and excludes "treating checked boxes as
independently verified product quality". This version keeps to the exclusion: a tick is the author's own claim, drawn as a tick and
nothing more. No colour, count or caption says that anything passed, that anything is verified, or that the increment is done. There is
no percentage, no pass or fail and no done flag.

## The items

| Item | Drawn as |
|---|---|
| The view | **The picture**, with its options `version` and `increment` in the header band |
| `object` element | An **entry**: one card in a column, chosen by its `kind` |
| `assoc` connector | A **link**: a plain line between two cards (the pairs allowed are below) |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. The link uses `assoc`, as `daily.board@1`, `review.sheet@1` and `retro.board@1` do: it is a plain line that points
nowhere, so the sheet claims no cause and no flow.

**Allowed links**, written from the first kind to the second:

| From | To | Meaning |
|---|---|---|
| `evidence` | `criterion` | what the evidence supports |
| `scope` | `criterion` | this item is checked against this criterion |

Any other pair, in any direction, is `SBN-DOD-LINK`. In particular a link from a `criterion` to evidence or to a scope item is not
allowed: write the link from the evidence or the scope item.

## Settings

On the view (`projection.options`), text:

| Option | Meaning |
|---|---|
| `version` | The version of the Definition of Done, as written, for example `3.2`. Drawn in the header band after the words "Definition of Done". **Never computed** |
| `increment` | Optional. A label for the increment, as written, for example `Release 12`. Drawn at the right of the header band. **Never computed** |

On an entry (`metadata.x_dod`), all text and all optional except `kind`:

| Field | Meaning |
|---|---|
| `kind` | `scope`, `criterion` or `evidence`. Chooses the column. Missing is a draft warning and a review error; any other word is an error (`SBN-DOD-KIND`) |
| `note` | A short note, drawn in small type |
| `checked` | Read on a criterion: `yes` or `no`, the author's own claim. `yes` is drawn as a ticked box, `no` as an open box, absent as no mark |
| `source` | Read on an evidence item: where the evidence is, as written, for example a link or a test name. Drawn as `Source: ...`. It is **never followed or checked** |

The text of every field is trimmed; a field that is empty after trimming counts as absent. A field is only read on the kind that owns it:
a `source` on a criterion is not drawn.

## What is drawn

- The **header band**: "Definition of Done" followed by the version, if any, and the increment label, if any, at the right.
- **Three columns**, left to right: "Scope", "Criteria", "Evidence". Each shows its heading and `n entries` (`1 entry` for one). The
  columns are always drawn. An empty one says "No entries written" and is not a diagnostic.
- In each column, the **cards** in the order written. A criterion card with a `checked` shows a small box at the right of its title,
  ticked for `yes`; an evidence card shows `Source: ...`; every card can show its note.
- A **fourth column, "Unsorted"** (dashed), only when some entry has no valid kind. It stands after the three.
- **Links**: a plain line between the facing edges of the two cards. A link the rules do not allow is drawn dashed and red.
- A **caption** under the columns: `s scope items, c criteria (k checked), e evidence`, with `1 scope item` and `1 criterion` for one.
  `k` counts the criteria whose written `checked` is `yes`. Entries in "Unsorted" are not counted in the caption.

The only values the drawing works out are the number of entries in each column and the four numbers in the caption. There is no
percentage complete, no pass or fail and no done flag.

The drawing arithmetic is in `standard/presentation/rendering-dod.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-DOD-VERSION` | missing: error in a review, warning while drafting | the view has no `version` |
| `SBN-DOD-KIND` | missing: error in a review, warning while drafting; any other word: always an error | an entry has no `kind`, or a `kind` that is not `scope`, `criterion` or `evidence` |
| `SBN-DOD-CHECKED` | warning | a `checked` is written on an entry that is not a criterion, or is not `yes` or `no` |
| `SBN-DOD-LINK` | error | a link joins a pair of kinds that is not allowed (see above) |
| `SBN-DOD-EVIDENCE` | warning | a criterion whose written `checked` is `yes` has no evidence item linked to it: "checked without recorded evidence" |
| `SBN-DOD-CRITERIA` | warning | the sheet has no criterion at all |

A scope item linked to a criterion is **not** evidence: only a link from an `evidence` item clears `SBN-DOD-EVIDENCE`. A criterion marked
`no`, or with no `checked`, is not warned: the author has not claimed anything.

There is **deliberately no check that decides whether the increment is done**, and none on the number of criteria, scope items or
evidence items. A sheet with every criterion unchecked is an honest sheet.

**Drafts.** A missing version or kind is an **error when the file is checked as finished** (review level) and a **warning while it is a
draft** (the convention of `flow.metrics@1`, `whys.tree@1`, `backlog.list@1`, `daily.board@1`, `review.sheet@1` and `retro.board@1`). The
picture is the same either way.

## Not included in this version

- **Independent verification** of any criterion or any piece of evidence.
- **A done or release verdict.**
- **Percentages**, pass or fail.
- **Versioned differences** between Definition of Done versions.
- **Several increments on one page.** One view is one increment.
- **Enforcement** of any kind.

Gallery example: `website/examples/basics/168-dod.sbnd`.
