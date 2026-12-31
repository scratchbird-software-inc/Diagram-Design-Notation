# Experiment record (`exp.record@1`)

Catalogue entry C028, "Experiment and assumption records". `exp.record@1` draws **one experiment record**: one or more **hypotheses** (assumptions
the author wants to test); under each hypothesis the **experiments** run or planned; and under each experiment its **success criteria** and the
**observations** made. A hypothesis may carry the author's own **decision** (accept, reject or inconclusive) and the **reason** in words. It records
**what the author wrote**. It never decides a hypothesis, never works out whether a criterion was met, never claims scientific validity or causal
proof, and never invents an outcome.

## What this version covers, and what it does not

The catalogue entry covers "hypotheses, experiments, success criteria, observations and explicit accept/reject/inconclusive decisions". It excludes
"automatic scientific validity, causal proof or invented outcomes", and so does this version. The decision is a word the author wrote; it is drawn as
written. The drawing does not check whether the observations support it, and no diagnostic says so either. One warning says only that a decision is
recorded while no observation is written beneath its experiments, and the message says that it does not judge the decision.

## The nodes and the links

| Item | Drawn as |
|---|---|
| The view | **The picture**: one tree for each hypothesis, top to bottom |
| `object` element with `x_exp.kind` | A **node** of a tree |
| `assoc` connector between two nodes | A **link**: a line from the parent to the child |
| `note` | A note. It stands to the right of the picture. It is not a node |

No role was added. The relation is `assoc` ("associated with"), as in the opportunity solution tree, because it is a plain line that points nowhere.
**A link is written from the parent to the child.** The allowed pairs are:

| Parent | Child |
|---|---|
| hypothesis | experiment |
| experiment | criterion |
| experiment | observation |

Each node hangs under exactly one parent. A hypothesis has no parent and is the top of its own tree; a page may hold several hypotheses. The children
of a node stand left to right **in the order their links are written**. A criterion is a success criterion written in words: its title is the criterion.

## Settings

There are no view options. On a node (`metadata.x_exp`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `hypothesis`, `experiment`, `criterion` or `observation` | What the node is. A node with no kind, or an unknown kind, is drawn plain with no kind name |
| `owner` | text | The owner as written. Drawn as `Owner: ...` |
| `note` | text | A short text drawn in small type |
| `decision` | `accept`, `reject` or `inconclusive` | Read on a hypothesis: the author's own decision, drawn as written in a badge `Decision: ...`. Any other word is an error and is still drawn |
| `reason` | text | The reason for the decision, as written. Drawn as `Reason: ...` beneath the badge |
| `status` | `planned`, `running` or `done` | Read on an experiment: the author's word, drawn as written as `Status: ...`. Any other word is a warning and is still drawn |
| `method` | text | Read on an experiment: how it is run, as written. Drawn as `Method: ...` |
| `date` | text | Read on an observation: a date as written, never read as a date. Drawn as `Date: ...` |
| `source` | text | Read on an observation: where it came from. Drawn as `Source: ...` |

Every authored text is drawn (titles, owners, notes, decisions, reasons, statuses, methods, dates and sources, on any kind of node); a card grows to hold it.

## What is drawn

- Each **hypothesis** at the top of its tree: a thick blue outline. A decision is a badge on its card: green for `accept`, red for `reject`, grey for
  `inconclusive`, and plain for any other word (the word as written), with the reason beneath it.
- The **experiments** (violet), **criteria** (teal) and **observations** (amber), each with its kind name on the first line.
- A **caption** under the record: `h hypotheses, e experiments, c criteria, o observations` (`1 hypothesis`, `1 experiment`, `1 criterion`,
  `1 observation` when the number is 1).

There is **no count of accepted or rejected hypotheses, no evidence strength and no pass or fail for a criterion**. The only derived values are the
counts of the caption.

A node that hangs under nothing and is not a hypothesis is drawn as a tree of its own beside the others; a link the rules do not allow (a wrong kind of
parent, a second parent, or a link that closes a circle) is drawn as a dashed red line. The drawing arithmetic is in
`standard/presentation/rendering-experiment.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-EXP-KIND` | error; for a missing kind, a warning while drafting and an error in a review | `kind` is not one of the four (error), or is missing |
| `SBN-EXP-PARENT` | error | a node has the wrong kind of parent (see the table above; a hypothesis under anything), or two or more different parents |
| `SBN-EXP-CYCLE` | error | the links go round in a circle |
| `SBN-EXP-DECISION` | error; warning | a `decision` word other than `accept`, `reject` or `inconclusive` on a hypothesis (error); a `decision` on a node that is not a hypothesis (warning) |
| `SBN-EXP-STATUS` | warning | a `status` on a node that is not an experiment, or a word other than `planned`, `running` or `done` |
| `SBN-EXP-OBSERVATION` | warning | a hypothesis with a `decision` whose experiments have no observation beneath them: "decision recorded without any observation" (it does not judge the decision) |
| `SBN-EXP-CRITERION` | warning | an experiment with no criterion: "no success criterion written" |
| `SBN-EXP-REASON` | warning | a `decision` with no `reason` text |
| `SBN-EXP-EMPTY` | warning | a hypothesis with no experiment under it |
| `SBN-EXP-ORPHAN` | warning | a node that is not a hypothesis and has no parent |

There is **deliberately no check about whether the observations support the decision**, and none about how many nodes there are. `method`, `date`,
`source` or `reason` written on a node of another kind is drawn but not checked.

**Drafts.** A missing kind is an **error when the file is checked as finished** (review level) and a **warning while it is a draft** (the
convention of `ost.tree@1`, `impact.map@1` and the other process types). The picture is the same either way.

## Not included in this version

- **Computing criterion outcomes**: whether a criterion was met is the author's to say, in an observation.
- **Statistics, significance and sample sizes.**
- **Causal claims** and **scientific validity**; **confidence scores**.
- **Timelines.**
- **Links across branches.** Each node has one parent.

Gallery example: `website/examples/basics/176-experiment-record.sbnd`.
