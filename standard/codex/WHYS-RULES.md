# Five whys (`whys.tree@1`)

Catalogue entry C062, "Five whys". `whys.tree@1` draws **one why-tree**: the problem at the left and, to its right, the answers the
team gave to "why?". Where there are competing explanations the tree branches. Evidence and actions hang on the answers they belong to.
The drawing records the team's reasoning. It never decides which answer is the true root cause, and it has no fixed depth: the name
"five whys" is a habit, not a rule, and nothing here asks for five levels.

## What this version covers, and what it does not

The catalogue entry covers why-chain and branch exploration with linked evidence, competing explanations and actions. It excludes
"exactly five mandatory levels" and "automatic discovery of the true root cause", and so does this version. A deep tree is not a
problem, a short tree is not a problem, and the last answer written is not called the root cause by the drawing.

## The nodes and the links

| Item | Drawn as |
|---|---|
| The view | **The picture** |
| `object` element with `x_whys.kind` | A **node** of the tree |
| `assoc` connector between two nodes | A **link**: a line from the node that is explained to the node that answers it |
| `note` | A note. It stands to the right of the picture. It is not a node |

No role was added. The relation is `assoc` ("associated with") because it is a plain line that points nowhere: the tree shows who
answers whom, and does not claim that one thing causes another. **A link is written from the node that is explained to the node that
answers it** (`connect Problem to Why1 as assoc`): this is the same direction every tree profile uses (the first end is the parent;
`rendering-trees.md`). A node with several children has **competing explanations** (or several pieces of evidence, or several actions).

## Settings

On a node (`metadata.x_whys`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `problem`, `why`, `evidence` or `action` | What the node is. A node with no kind is a `why` |
| `status` | `proposed`, `supported` or `rejected` | Read on a `why` only. `proposed` is the default |
| `owner` | text | Read on an `action` only. Drawn as written, after the word Owner |
| `note` | text | A short text drawn in small type under the title |

A `status` on a node that is not a `why` is not drawn (and is the warning `SBN-WHYS-STATUS`). An `owner` on a node that is not an
`action` is not drawn and not checked.

## What is drawn

- The **problem**: a node with a thick red outline and a question mark in a circle. It is the start of the tree, at the left.
- A **why**: a node with a **level badge** (a number in a circle) and a **status mark** at its right: `proposed` an outlined circle,
  `supported` a filled green circle with a tick, `rejected` a circle with a cross, with the title struck through and fainter.
  The outline of the node follows the status (grey, green, red).
- **Evidence**: a small node with a document mark.
- An **action**: a node with an arrow mark and, when there is an owner, `Owner: ...`.
- A **caption** under the tree: `Deepest level: n · s supported · r rejected`.

**Levels.** The level of a why is the number of whys on the way from the problem to it, itself included: a why that answers the
problem is level 1, a why that answers that one is level 2, and so on. Evidence and actions have no level and do not count. A why that
the problem does not reach (a cycle, or a node with no parent) has no level and its badge shows a dash. The **deepest level** is the
largest level of any why (0 when there is none). These three numbers (levels, deepest, supported and rejected counts) are the only
values the drawing works out. Nothing is ranked, scored or suggested.

The drawing arithmetic is in `standard/presentation/rendering-five-whys.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-WHYS-PROBLEM` | error; for none, an error in a review and a warning while drafting | there are two or more nodes of kind `problem` (error), or none (missing) |
| `SBN-WHYS-CYCLE` | error | the links go round in a circle: a node can be reached again from itself |
| `SBN-WHYS-PARENT` | error; for a missing parent, an error in a review and a warning while drafting | a node has two or more different parents (error), the problem has a parent (error), or a node other than the problem has no parent (missing) |
| `SBN-WHYS-EVIDENCE` | warning | a `why` with status `supported` has no child of kind `evidence` |
| `SBN-WHYS-ACTION` | warning | an `action` has a parent that is not a `why` with status `supported` |
| `SBN-WHYS-STATUS` | warning | `status` is set on a node that is not a `why` |

A `kind` other than the four words and a `status` other than the three words are errors of the file's schema. There is **deliberately
no check about the number of levels**, and no wording anywhere in the checks or the drawing says that five levels are needed or that
the last answer is the root cause.

**Drafts.** A problem or a parent that is missing is an **error when the file is checked as finished** (review level) and a
**warning while it is a draft** (the convention of `flow.metrics@1`, `resource.load@1`, `lineage.dataset@1`, `incident.timeline@1`,
`sipoc.table@1`, `pdca.cycle@1`, `dmaic.project@1` and `eightd.report@1`). The picture is the same either way.

## Not included in this version

- **Automatic root-cause suggestion.** An explanation is `supported` because the author says so.
- **Ranking or scoring of explanations.**
- **Links between several trees.** One view is one tree.
- **Fishbone or cause-and-effect categories.** That is a different profile (`fishbone.basic@1`).
- **Time ordering.** The tree does not say when an answer was found.

Gallery example: `website/examples/basics/159-whys-tree.sbnd`.
