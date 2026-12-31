# Opportunity solution tree (`ost.tree@1`)

Catalogue entry C024, "Opportunity solution trees". `ost.tree@1` draws **one opportunity solution tree**: one desired outcome at the top;
under it the opportunities (needs, pain points or desires the author has identified); under each opportunity the candidate solutions;
under each solution the assumptions that must hold; and under each assumption the tests the author plans or has run. It records **what the
author wrote and where each opportunity came from**. It never treats an opportunity as a validated customer fact merely because it is
drawn, and it never reports a test result as proof.

## What this version covers, and what it does not

The catalogue entry covers "opportunity trees linking outcomes, opportunities, solutions, assumptions and tests". It excludes "AI-discovered
opportunities presented as validated customer facts", and so does this version: an opportunity says in its own words where it came from
(`source`), and the author may mark it `customer` (observed from customers directly) or `inferred` (inferred or machine suggested). The
drawing shows the mark the author wrote. It does not check the claim, and an opportunity with no mark is drawn with no mark.

## The nodes and the links

| Item | Drawn as |
|---|---|
| The view | **The picture**: the tree, top to bottom |
| `object` element with `x_ost.kind` | A **node** of the tree |
| `assoc` connector between two nodes | A **link**: a line from the parent to the child |
| `note` | A note. It stands to the right of the picture. It is not a node |

No role was added. The relation is `assoc` ("associated with"), as in the five whys, PDPC and OKR trees, because it is a plain line that
points nowhere: the tree shows what hangs under what and claims no cause. **A link is written from the parent to the child.** The allowed
pairs are:

| Parent | Child |
|---|---|
| outcome | opportunity |
| opportunity | opportunity (a sub-opportunity), solution |
| solution | assumption |
| assumption | test |

Each node hangs under exactly one parent. There is exactly one outcome, and it has no parent. Several tests under one assumption, several
solutions under one opportunity and so on are normal. The children of a node stand left to right **in the order their links are written**.

## Settings

There are no view options. On a node (`metadata.x_ost`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `outcome`, `opportunity`, `solution`, `assumption` or `test` | What the node is. A node with no kind, or an unknown kind, is drawn plain with no kind name |
| `owner` | text | The owner as written. Drawn as `Owner: ...` |
| `note` | text | A short text drawn in small type |
| `source` | text | Where the opportunity came from, as written: `interview 4`, `support tickets`, `AI summary of reviews`. Drawn as `Source: ...` |
| `evidence` | `customer` or `inferred` | Read on an opportunity: `customer` means the author states it was observed from customers directly; `inferred` means the author states it is inferred or machine suggested. Any other word is a warning and is written out as `Evidence: ...`. No word, no mark |
| `status` | `planned`, `running` or `done` | Read on a test. Drawn as `Status: ...` |
| `result` | text | Read on a test: what happened, as written. Drawn as `Result: ...`, **never judged** |

Every authored text is drawn (titles, owners, notes, sources, evidence words, statuses and results, on any kind of node); a card grows to
hold it.

## What is drawn

- The **outcome** at the top: a thick blue outline.
- The **opportunities**: violet outlines. One marked `customer` has a **solid** outline and a small `customer` tag; one marked `inferred`
  has a **dashed** outline and a small `inferred` tag. One with no mark has a solid outline and no tag.
- The **solutions** (teal), **assumptions** (amber) and **tests** (green), each with its kind name on the first line.
- A **test** shows its `Status:` and `Result:` lines.
- A **caption** under the tree: `o opportunities, s solutions, a assumptions, t tests (d done)`, where d is the number of tests whose status
  is `done` (`1 opportunity`, `1 solution`, `1 assumption`, `1 test` when the number is 1).

There is **no score, no ranking, no prioritisation, no count of evidence and no pass or fail**. The only derived values are the counts of the caption.

A node that hangs under nothing is drawn as a tree of its own in the top row, beside the outcome's tree (the trees stand left to right in the order their first nodes are written); a link the rules do not allow
(a wrong kind of parent, a second parent, or a link that closes a circle) is drawn as a dashed red line. The drawing arithmetic is in
`standard/presentation/rendering-opportunity-tree.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-OST-KIND` | error; for a missing kind, a warning while drafting and an error in a review | `kind` is not one of the five (error), or is missing |
| `SBN-OST-OUTCOME` | warning while drafting, an error in a review | the tree does not have exactly one outcome |
| `SBN-OST-PARENT` | error | a node has the wrong kind of parent (see the table above; an outcome under anything), or two or more different parents |
| `SBN-OST-CYCLE` | error | the links go round in a circle |
| `SBN-OST-EVIDENCE` | warning | an `evidence` word other than `customer` or `inferred`, or `evidence` on a node that is not an opportunity |
| `SBN-OST-SOURCE` | warning | an opportunity with `evidence: customer` and no `source`: "claimed customer evidence without a recorded source" |
| `SBN-OST-STATUS` | warning | a `status` on a node that is not a test, or a status other than `planned`, `running` or `done` |
| `SBN-OST-UNTESTED` | warning | an assumption with no test under it |
| `SBN-OST-ORPHAN` | warning | a node with no parent that is not the outcome |

There is **deliberately no check about how many opportunities or solutions there are, and no rule that results must pass**.

**Drafts.** A missing kind and a missing or repeated outcome are **errors when the file is checked as finished** (review level) and
**warnings while it is a draft** (the convention of `flow.metrics@1`, `whys.tree@1`, `pdpc.chart@1`, `okr.tree@1` and the other process types).
The picture is the same either way.

## Not included in this version

- **Scoring or ranking** opportunities.
- **Test judgement.** A result is text; nothing says it passed or failed.
- **Confidence ratings.**
- **Several outcomes on one page.** One view is one tree.
- **Links between branches.** Each node has one parent.

Gallery example: `website/examples/basics/174-opportunity-tree.sbnd`.
