# Product backlog (`backlog.list@1`)

Catalogue entries C040, "Product backlog", and C041, "Sprint planning and backlog". `backlog.list@1` draws **one backlog**: a product
goal at the top, then the items in priority order, each with its size, whether the author judges it ready, an owner, a refinement note
and a pointer to evidence. Items the author selected into a sprint are drawn together under that sprint's name, with an optional sprint
goal in the header. The drawing records what the team wrote. It never assigns people, never decides what fits in a sprint, and never
adds anything up.

## What this version covers, and what it does not

C040 covers "ordered product backlog, product goal, items, refinement notes and linked evidence" and excludes "automatically fulfilling
the Product Owner role or mandating a specific estimation scale". C041 covers "sprint goal, selected backlog items and an adaptable plan
with links to source backlog" and excludes "enforced sprint scope freeze or automatic assignment of team commitments". This version
keeps to both exclusions: a size is any text the author writes, nobody is assigned, and moving an item into or out of a sprint is only
a change to the item's `sprint` text. The "links to source backlog" are the `evidence` text and the one backlog the sprint groups are
drawn from.

## The items

| Item | Drawn as |
|---|---|
| The view | **The picture**, with its options `product_goal` and `sprint_goal` in the header band |
| `object` element | An **item**: one numbered row |
| `note` | A note. It stands to the right of the picture. It is not an item |

No role was added, and the profile has no relation roles. **The order the items are written is the priority order.** An item's **rank**
is its position in that order, counted from 1. Nothing re-orders the items except the grouping below.

## Settings

On the view (`projection.options`), both text:

| Option | Meaning |
|---|---|
| `product_goal` | The goal of the product, as written. Drawn in the header band. Missing is `SBN-BACKLOG-GOAL` |
| `sprint_goal` | The goal of the sprint, as written. Optional. Drawn in the header band under the product goal |

On an item (`metadata.x_backlog`), all optional and all text:

| Field | Meaning |
|---|---|
| `size` | The size, exactly as written: story points, T-shirt sizes or anything else. The profile mandates no scale and never adds sizes up |
| `ready` | `yes` or `no`: the author's own judgement, drawn as a tick (yes) or an open circle (no). Absent means no mark |
| `sprint` | The name of the sprint the item is selected into. Absent means the item is not selected |
| `owner` | Who the author names for the item, as written. It is never assigned automatically |
| `note` | A refinement note, drawn in small type under the title |
| `evidence` | A pointer to supporting evidence (a ticket, a survey, a conversation), as written |

A `ready` that is neither `yes` nor `no` draws no mark and is the warning `SBN-BACKLOG-VALUE`. The text of every field is trimmed; a
field that is empty after trimming counts as absent.

## What is drawn

- The **header band**: "Product goal" and the goal; when `sprint_goal` is written, "Sprint goal" and the goal. With no product goal the
  band is dashed and says "No product goal written".
- One **heading** for each **sprint**, in the order the sprint names first appear among the written items. It shows the name and
  `n items` (`1 item` for one). The items whose `sprint` is the same text are drawn under it.
- A last heading, **Backlog**, for the items that are not selected, when there are any.
- Under each heading, the **items** in the order written: the rank number, the title, the size in a small badge, the ready mark, and
  small type lines for the owner (`Owner: ...`), the note and the evidence (`Evidence: ...`).
- With no items at all, a dashed box says "No items written".

**Rank numbers are the written positions**, so they do not restart in a group. When the author writes the selected items first, the
numbers run on from one group to the next; an item that is written after an unselected one keeps its own number even though it is drawn
in a sprint group above it.

The only values the drawing works out are the rank and the number of items in each group. Nothing is summed: no total of sizes, no
capacity, no velocity, no forecast and no check on how much fits in a sprint.

The drawing arithmetic is in `standard/presentation/rendering-backlog.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-BACKLOG-GOAL` | error in a review, warning while drafting | no `product_goal` is written (missing) |
| `SBN-BACKLOG-EMPTY` | warning | the backlog has no items |
| `SBN-BACKLOG-READY` | warning | an item has a `sprint` and its `ready` is not `yes` (`no`, absent or any other word): an item that is not ready was selected |
| `SBN-BACKLOG-VALUE` | warning | `ready` is written and is neither `yes` nor `no` |
| `SBN-BACKLOG-DUPLICATE` | warning | an item has the same title as an earlier item (titles are compared exactly, after trimming) |

There is **deliberately no sprint capacity check and no scope freeze**: whether an item fits is the team's decision.

**Drafts.** A missing product goal is an **error when the file is checked as finished** (review level) and a **warning while it is a
draft** (the convention of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1`, `sipoc.table@1`,
`pdca.cycle@1`, `dmaic.project@1`, `eightd.report@1`, `whys.tree@1` and `pdpc.chart@1`). The picture is the same either way.

## Not included in this version

- **Sprint capacity or velocity arithmetic**, and any forecast.
- **A scope freeze.** Selecting an item into a sprint is not locked.
- **Automatic assignment.** `owner` is text the author writes.
- **An estimation scale.** `size` is free text.
- **Dependencies between items.**
- **Burn charts.**
- **Several products on one page.** One view is one backlog, with one product goal.

Gallery example: `website/examples/basics/164-backlog.sbnd`.
