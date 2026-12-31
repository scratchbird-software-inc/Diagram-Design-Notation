# Impact map (`impact.map@1`)

Catalogue entry C025, "Impact mapping". `impact.map@1` draws **one impact map**: one goal at the centre-top; under it the actors who can
help or hinder it (**who**); under each actor the impacts, meaning the changes in behaviour the author intends in that actor (**how**); and
under each impact the deliverables the author plans to build to support that change (**what**). It records **the author's intent**. A
deliverable is never counted as a realised impact, and nothing is scored.

## What this version covers, and what it does not

The catalogue entry covers "impact maps connecting goals, actors, intended behaviour changes and deliverables". It excludes "a deliverable
automatically counted as realised impact", and so does this version. A deliverable may carry a status word and an evidence text, both in the
author's own words and both drawn as written. The drawing does not check them, does not judge whether the intended change happened, and
puts no "realised" mark anywhere. A deliverable with status `shipped` and no evidence text is a warning that says exactly that, and it does not
claim that the impact was or was not realised.

## The nodes and the links

| Item | Drawn as |
|---|---|
| The view | **The picture**: the map, top to bottom, with the words Goal, Who, How and What in the left margin |
| `object` element with `x_impact.kind` | A **node** of the map |
| `assoc` connector between two nodes | A **link**: a line from the parent to the child |
| `note` | A note. It stands to the right of the picture. It is not a node |

No role was added. The relation is `assoc` ("associated with"), as in the opportunity solution tree, because it is a plain line that points
nowhere: the map shows what hangs under what and claims no cause. **A link is written from the parent to the child.** The allowed pairs are:

| Parent | Child |
|---|---|
| goal | actor |
| actor | impact |
| impact | deliverable |

Each node hangs under exactly one parent. There is exactly one goal, and it has no parent. Several actors under the goal, several impacts
under one actor and so on are normal. The children of a node stand left to right **in the order their links are written**.

## Settings

There are no view options. On a node (`metadata.x_impact`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `goal`, `actor`, `impact` or `deliverable` | What the node is. A node with no kind, or an unknown kind, is drawn plain with no kind name |
| `owner` | text | The owner as written. Drawn as `Owner: ...` |
| `note` | text | A short text drawn in small type |
| `measure` | text | Read on the goal: how the author will know, as written. Drawn as `Measure: ...` |
| `status` | `idea`, `planned`, `building` or `shipped` | Read on a deliverable: the author's word, drawn as written as `Status: ...`. Any other word is a warning and is still drawn |
| `evidence` | text | Read on a deliverable: what was observed about the intended change, as written, for example `A/B test 12`. Drawn as `Evidence: ...`, **never judged** |

Every authored text is drawn (titles, owners, notes, measures, statuses and evidence, on any kind of node); a card grows to hold it.

## What is drawn

- The **goal** at the top: a thick blue outline.
- The **actors** (violet), **impacts** (teal) and **deliverables** (amber), each with its kind name on the first line.
- A **deliverable** shows its `Status:` line and, if given, its `Evidence:` line underneath.
- The margin words **Goal**, **Who**, **How** and **What**, level with the top of the rows they name. They are drawn words and are not translated
  (the same open point as the other drawn labels).
- A **caption** under the map: `a actors, i impacts, d deliverables (s shipped)`, where s is the number of deliverables whose status is
  written exactly `shipped` (`1 actor`, `1 impact`, `1 deliverable` when the number is 1).

There is **no realised-impact count, no coverage percentage and no score**. The only derived values are the counts of the caption.

A node that hangs under nothing is drawn as a map of its own in the top row, beside the goal's map; a link the rules do not allow (a wrong
kind of parent, a second parent, or a link that closes a circle) is drawn as a dashed red line. The drawing arithmetic is in
`standard/presentation/rendering-impact-map.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-IMPACT-KIND` | error; for a missing kind, a warning while drafting and an error in a review | `kind` is not one of the four (error), or is missing |
| `SBN-IMPACT-GOAL` | warning while drafting, an error in a review | the map does not have exactly one goal |
| `SBN-IMPACT-PARENT` | error | a node has the wrong kind of parent (see the table above; a goal under anything), or two or more different parents |
| `SBN-IMPACT-CYCLE` | error | the links go round in a circle |
| `SBN-IMPACT-STATUS` | warning | a `status` on a node that is not a deliverable, or a word other than `idea`, `planned`, `building` or `shipped` |
| `SBN-IMPACT-MEASURE` | warning | a goal with no `measure` |
| `SBN-IMPACT-EVIDENCE` | warning | a deliverable whose status is `shipped` and that has no `evidence` text: "shipped, with no recorded evidence of the intended change" (this does not claim the impact was or was not realised) |
| `SBN-IMPACT-EMPTY` | warning | an actor with no impact under it, or an impact with no deliverable under it |
| `SBN-IMPACT-ORPHAN` | warning | a node with no parent that is not the goal |

There is **deliberately no check about how many actors, impacts or deliverables there are**. `evidence` or `measure` written on a node of
another kind is drawn but not checked.

**Drafts.** A missing kind and a missing or repeated goal are **errors when the file is checked as finished** (review level) and **warnings
while it is a draft** (the convention of `ost.tree@1`, `flow.metrics@1`, `okr.tree@1` and the other process types). The picture is the same
either way.

## Not included in this version

- **Any automatic claim that an impact was realised.**
- **Scoring or prioritisation**, and **estimates** or **dates**.
- **Several goals on one page.** One view is one map.
- **Links across branches.** Each node has one parent.

Gallery example: `website/examples/basics/175-impact-map.sbnd`.
