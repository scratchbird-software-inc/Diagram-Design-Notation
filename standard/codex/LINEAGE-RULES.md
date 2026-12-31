# Dataset lineage (`lineage.dataset@1`)

Catalogue entry C090, "Dataset lineage". `lineage.dataset@1` draws where data came from: datasets as boxes, and arrows
that show which dataset was derived from which, each arrow carrying what was declared about the link. It is computed
**only from what the author wrote**. Nothing is inferred from SQL or from tools: every link is a claim somebody made,
and the picture says where the claim came from, when it was recorded and how sure it is.

## What this version covers, and what it does not

The catalogue entry speaks of "dataset/field lineage". This first version covers **datasets and the links between
datasets only**. Fields (column-level lineage) come later, and the entry is only partly covered until then. The other
lineage entries are separate work: job and run lineage is C091 and provenance graphs are C092.

## Elements and links

| Item | Drawn as |
|---|---|
| `dataset` | A **dataset**: a box. A source and an output each carry a marker |
| `derives` connector | A **link**, drawn as an arrow from the upstream dataset to the dataset derived from it |
| `note` | A note. It is placed by the layout like any element with no links, in the first rank. It is not a dataset and is never reported as one with no links |

No role was added. `dataset` is the role the standard already has for "a collection of records treated as one set of
data", and `derives` is the lineage relation of the standard (its meaning is "the target is data computed or reshaped
from the source data; the arrow runs from the original to the result"). Write `connect Raw to Clean as derives`: the
upstream (original) dataset comes first.

## Settings (`metadata.x_lineage`)

On a dataset:

| Field | Meaning |
|---|---|
| `kind` | `source` (data that comes from outside), `derived` or `output` (data that leaves). Default `derived` |
| `version` | Text, optional: which version of the dataset this is |
| `owner` | Text, optional: who is responsible for it |

On a link (a `derives` connector):

| Field | Meaning |
|---|---|
| `transform` | Text: what was done to the data. It is the **caption** of the arrow. With no transform, the caption is the connector's own title |
| `source` | Text: where the claim comes from (a job log, a document, a person) |
| `extracted` | The day the link was recorded, `YYYY-MM-DD`, a real calendar day |
| `confidence` | `declared`, `observed` or `inferred`. **Required and never defaulted**: a link that does not say how sure it is has none, and is shown that way |

What the three levels say is up to the author's practice: the picture only keeps them apart. A suggested reading is that
*observed* was seen happening (for example in a job log), *declared* was written down by the people who own the data, and
*inferred* was worked out by someone from other evidence.

## What is drawn

- The datasets in **ranks** left to right by the shared layered layout (`standard/presentation/rendering-layout.md`,
  section 6): the sources, which have nothing derived into them, at the left, and what is derived from them to the
  right of them. A dataset with no links at all is in the first rank. The ranks are spaced further apart than in other
  graph profiles (`layout.gap` 200 by default) so that an arrow has room for its caption.
- A **source** and an **output** each have a small marker with that word; a derived dataset has none. Colour is never the
  only sign.
- The `version` and `owner`, when set, in small text under the box.
- Each link is an arrow with a line style by confidence: **observed is solid, declared is dashed, inferred is
  dotted**. A link with no confidence keeps the dash-and-dot line of the `derives` relation, which is none of the three.
- Each arrow's caption is its transform; under it, in small text, the extraction day and the source, when present.
- A **key** under the picture names the line styles. It names a fourth entry, "not stated", only when some link has no
  confidence.

The drawing arithmetic is in `standard/presentation/rendering-lineage.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-LINEAGE-CYCLE` | error | a dataset is derived from itself, directly or through others. The message names the datasets that derive from one another. Two ways to reach the same dataset (a diamond) are not a cycle |
| `SBN-LINEAGE-CONFIDENCE` | error in a review, warning while drafting | a link has no `confidence`. A `confidence` that is not `declared`, `observed` or `inferred` is always an error |
| `SBN-LINEAGE-DATE` | error | `extracted` is not a real `YYYY-MM-DD` day |
| `SBN-LINEAGE-ORPHAN` | warning | a dataset has no links at all (nothing is derived from it and it is derived from nothing); the message names it |

**Drafts.** What is only *missing* (a confidence) is an **error when the file is checked as finished** (review level) and a
**warning while it is a draft**, so that a new link, not yet filled in, can still be edited (as for `SBN-FLOW-CUTOFF` in
`flow.metrics@1` and `SBN-LOAD-DATES` in `resource.load@1`). What is impossible (a cycle, an unreal day) is always an error.
The picture is the same either way. A `kind` that is not `source`, `derived` or `output` is refused by the schema.

Not checked: that a `source` has nothing derived into it, or that an `output` has nothing derived from it. The `kind` is
what the author says it is, and the arrows are what they wrote.

## Not included in this version

- **Field and column-level lineage.** Datasets and dataset links only; fields later.
- **Job and run lineage** (C091): which job or run produced a link, and when it ran.
- **Provenance graphs** (C092).
- **Import from OpenLineage**, or from any other tool.
- **Inference from SQL or tools.** Nothing here reads a query.
- **Freshness and staleness.** The extraction day is shown, never judged: no link is called old.

Gallery example: `website/examples/basics/153-dataset-lineage.sbnd`.
