# OKR tree (`okr.tree@1`)

Catalogue entry C014, "Objectives and key results". `okr.tree@1` draws **one OKR tree** for one review period: the objectives in a row,
under each objective its measurable key results, and under each key result the initiatives that serve it, with the owners the author
wrote. It shows what the author wrote and **one explicit, documented progress formula** for each key result. It never scores the
strategic merit of an objective, never rolls the key results up into an objective score, and uses no universal OKR scoring convention.

## What this version covers, and what it does not

The catalogue entry covers "objectives, measurable key results, initiatives, owners, review periods and explicit progress formulas".
It excludes "automatic strategic merit or a universal OKR scoring convention", and so does this version. The drawing says how far each
key result has moved by the formula below and nothing else: it does not say that an objective is on track, good, ambitious or achieved.

## The nodes and the links

| Item | Drawn as |
|---|---|
| The view | **The picture**, with the review period in a band above the objectives |
| `object` element with `x_okr.kind` | A **node** of the tree |
| `assoc` connector between two nodes | A **link**: a line from the parent to the child |
| `note` | A note. It stands to the right of the picture. It is not a node |

No role was added. The relation is `assoc` ("associated with") because it is a plain line that points nowhere: the tree shows what hangs
under what and claims no cause. **A link is written from the parent to the child**: from an objective to a key result, from a key result
to an initiative (`connect Result to Initiative as assoc`). **An initiative may also hang directly under an objective**, when the work is
not tied to one key result; it then stands in the stack of that objective in the order written. The **order of everything is the order
the elements are written**, not the order of the links.

## Settings

On the view (`projection.options`):

| Option | Type | Meaning |
|---|---|---|
| `period` | text | The review period as written, for example `2026 Q1`. It is drawn in a band above the objectives. It is **never parsed** and never turned into dates |

On a node (`metadata.x_okr`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `objective`, `result` or `initiative` | What the node is. A node with no kind, or a kind that is not one of the three, is drawn as a key result |
| `owner` | text | The owner as written (a name or initials). Drawn as `Owner: ...` |
| `note` | text | A short text drawn in small type |
| `start`, `current`, `target` | number | Read on a `result` only: the author's own numbers |
| `unit` | text | Read on a `result` only: the unit as written, drawn after the numbers |
| `status` | text | Read on an `initiative` only: free text as written, drawn as `Status: ...` |

## The one computed value: progress by the linear formula

Every key result with all of `start`, `current` and `target` written, each a finite number, and with `target` different from `start`, shows

    progress = (current - start) / (target - start)

drawn as a percentage under the key result, for example `Progress: 60%`. This is **progress by the linear formula**. The formula is the
same for every key result and there is no alternative formula in version 1.

- The ratio is multiplied by 100, taken to 12 significant digits (so that `14.499999999999998` is not shown as 14) and **rounded to the
  nearest whole number, a half rounding up** (towards the larger number): 12.5 is shown as 13 and -12.5 as -12.
- **Nothing is clamped.** A value below 0 (the number moved away from the target) or above 100 (past the target) is drawn as it comes: `-20%`, `150%`.
- It works when the target is below the start: reducing errors from 40 to 10, with 25 now, is (25 - 40) / (10 - 40) = 50%.
- A key result with a missing number, a number that is not a finite number, or a target equal to the start draws **no progress line**.

The only other derived value is the caption under the tree, `o objectives, r key results, i initiatives` (`1 objective`, `1 key result`,
`1 initiative` when the number is 1). There is **no objective score, no average, no traffic-light colour and no pass or fail**.

## What is drawn

- The **period band**, when `period` is set: a pale band across the top.
- The **objectives**: boxes with a thick blue outline in one row, left to right in the order written, with the owner under the title.
- The **key results**: white boxes stacked under their objective, indented, with the owner, the numbers line (for example
  `start 90, now 63, target 45 seconds`) and the progress line.
- The **initiatives**: boxes with a green outline stacked under their key result (or directly under their objective), indented further,
  with the owner and the status.
- A **caption** under the tree.

A key result or initiative that hangs under nothing right (no parent, or a parent of the wrong kind) is drawn in one more column at the
right of the objectives, so that it is never lost. A link the rules do not allow is drawn as a dashed red line.

The drawing arithmetic is in `standard/presentation/rendering-okr.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-OKR-KIND` | error; for a missing kind, a warning while drafting and an error in a review | `kind` is not `objective`, `result` or `initiative` (error), or is missing |
| `SBN-OKR-PARENT` | error | a node has the wrong kind of parent (a key result under anything but an objective, an initiative under anything but a key result or an objective, an objective under anything), or has two or more different parents |
| `SBN-OKR-CYCLE` | error | the links go round in a circle: a node can be reached again from itself |
| `SBN-OKR-NUMBER` | error | `start`, `current` or `target` on a key result is written but is not a finite number |
| `SBN-OKR-TARGET` | error | `target` equals `start`, so the formula would divide by zero |
| `SBN-OKR-MEASURE` | warning | a key result has no `target`: "key result is not measurable as written" |
| `SBN-OKR-OWNER` | warning | an objective has no `owner` |
| `SBN-OKR-ORPHAN` | warning | a key result or an initiative has no parent |
| `SBN-OKR-PERIOD` | warning while drafting, an error in a review | the view has no `period` |

There is **deliberately no check about quality, ambition or how many key results an objective has**.

**Drafts.** A missing kind and a missing period are **errors when the file is checked as finished** (review level) and **warnings while
it is a draft** (the convention of `flow.metrics@1`, `whys.tree@1`, `pdpc.chart@1` and the other process types). The picture is the same either way.

## Not included in this version

- **Scoring conventions** such as 0.0 to 1.0 grades or traffic lights.
- **Roll-ups.** Key results are never combined into an objective score or an average.
- **Weights.** Every key result counts alike, because none is counted.
- **Alternative formulas.** The linear formula above is the only one.
- **Dates parsed from the period.** `period` is text.
- **Cascading objectives between teams.** One view is one tree.
- **Confidence ratings.**

Gallery example: `website/examples/basics/170-okr.sbnd`.
