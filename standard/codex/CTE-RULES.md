# Control-to-evidence map (`cte.map@1`)

Catalogue entry C107, "Control-to-evidence mapping". `cte.map@1` draws **one control-to-evidence map**: the controls (or claims) an organisation says it meets, the pieces of evidence it holds, and which evidence
is offered for which control, with versions, scope, the responsible role and the review status of each control. It records **what the author wrote**. It never certifies compliance, never says that a control is
met or that evidence is sufficient, never treats one mapping as proof that two controls or frameworks are equivalent, and never evaluates the evidence itself.

## What this version covers, and what it does not

The catalogue entry says "Control/claim/evidence mappings with versions, scope, responsible roles and review status" and excludes "Compliance certification, legal sufficiency or treating one mapping as proof of
equivalence". DDN is a notation, so **this profile writes down a map; it does not assess anything**. The identifiers (for example `AC-2`), the statements, the versions, the dates, the places where evidence is
kept and the coverage texts are **text the author writes, drawn as written**. Nothing is checked against a framework and no date is read as a date.

**Not in version 1:** certification, legal sufficiency claims, equivalence mapping between frameworks (a mapping is only control to evidence in one record), evidence storage or hashing, collection automation,
freshness or expiry calculation, scoring, approvals as authority.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The map**: the header band, the two columns, the lines, the caption and the numbered list |
| `object` element with `x_cte.kind control`, or no kind | A **control**: one card in the left column, in the order written |
| `object` element with `x_cte.kind evidence` | An **evidence item**: one card in the right column, in the order written |
| `sysml.trace` relation from a control to an evidence item | A **mapping**: one straight arrow with a number badge, read "the control is **evidenced by** the evidence item" |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not a control |

No role was added: `object` already means "a plain box" and `sysml.trace` is the existing loose link. **The direction matters:** write the mapping from the control to the evidence. A mapping written the other way
round is an error (`DDN-CTE-LINK`) and is not drawn.

## Settings

The view options (all text), written under `projection.options` of the view. **Option names:** `cte_map`, `cte_scope` and `cte_note` are all prefixed, because `scale` (owned by the gantt chart) and other plain
words are used by other profiles. No existing option has any of these names.

| Option | Type | Meaning |
|---|---|---|
| `cte_map` | text | The name of the map as written. Drawn in the header band. Required |
| `cte_scope` | text | Optional. The system or the period the map covers, as written. Drawn in the band as `Scope: ...`. Never read as a date |
| `cte_note` | text | Optional. A note as written. Drawn in the band under the scope |

On a control or an evidence item (`metadata.x_cte`), all optional, all text as written: `kind` (`control` or `evidence`; a missing kind is accepted as `control`, any other word is an error and the element is
still drawn as a control), `id` (the identifier as written, for example `AC-2`; never validated), `version`, `owner` (the responsible role) and `note`; for a control also `scope` and `review`; for an evidence item
also `date` (never parsed) and `source` (where it is kept). The title of the element is the control or claim statement, or the name of the evidence. On a mapping (`metadata.x_cte` of the relation): `coverage`, text
as written (for example `partial: staging only`), drawn in the list under the diagram and never interpreted.

## The words

The `review` of a control is one of the fixed lowercase words `draft`, `in review`, `reviewed`, `rejected`. It is compared exactly (after trimming), so another capital letter is another word. A missing review is
allowed and nothing is drawn for it. Two ids are the same when they are equal **ignoring capital letters, spaces at both ends and repeated spaces**; an id that is not written is never the same as another.

## The map

From top to bottom: the **header band** (the map name in bold, `Scope: ...`, the note smaller); the two **column headings** `Controls` (left) and `Evidence` (right); the **cards**, each column stacked in the order
written; the **caption**; and the **numbered list**. A card holds the id and the title in bold (one line of text, the id first), then one labelled line for each field that was written: a control `Version`, `Scope`,
`Owner`, `Note`; an evidence item `Version`, `Date`, `Source`, `Owner`, `Note`. A control card ends with the **review chip**: white, with an outline and a dot of one colour for each word (a pale fill with light text
would vanish on a dark theme). A review that is not one of the four words is drawn in a grey chip as written. Cards grow to hold every word; nothing is cut.

Each mapping is a **straight line with an arrowhead** from the right edge of its control card to the left edge of its evidence card, with a small **number badge** on it. The lines may cross each other, and where
several lines meet one card their ends are spread around the middle of its edge; the **numbered list** under the caption names each mapping as `n. AC-2 evidenced by EV-07 (coverage)`, so a reader can follow any
crossing line (the id is used when one is written, the title otherwise; the coverage text only when one is written). The numbering is the order in which the mappings were written.

## The only derived values

The **mapping numbers** 1, 2, 3 in the order written, and the **caption** `c controls, e evidence items, m mappings`, followed when at least one control has a review word by `; r reviewed, i in review, d draft,
x rejected` (a count of zero is left out; `1 control`, `1 evidence item` and `1 mapping` for one). There is no score, percentage, coverage claim or "complete" statement. **Unmapped** is only the diagnostics below.

## Diagnostics

| Code | When |
|---|---|
| `DDN-CTE-MAP` | No `cte_map`: a warning while drafting, an error in a review |
| `DDN-CTE-KIND` | An unknown `x_cte.kind`: an error |
| `DDN-CTE-REVIEW` | A review word that is not `draft`, `in review`, `reviewed` or `rejected`: an error. A missing review is allowed |
| `DDN-CTE-LINK` | A mapping from an element that is not a control, to an element that is not an evidence item, or from an element to itself: an error. The mapping is not drawn and not counted |
| `DDN-CTE-UNMAPPED` | A control with no evidence ("control without evidence"): a warning. It is a remark about the record, never a statement about compliance |
| `DDN-CTE-UNUSED` | An evidence item mapped to no control: a warning |
| `DDN-CTE-REVIEWED` | A control with the review word `reviewed` and no evidence ("reviewed without evidence"): a warning (in addition to `DDN-CTE-UNMAPPED`) |
| `DDN-CTE-DUPLICATE` | Two controls or two evidence items with the same id text, or the same mapping written twice (drawn and counted once): a warning |
| `DDN-CTE-EMPTY` | No control: a warning |

There is deliberately **no diagnostic about the number of controls or evidence items, about coverage of any framework, or about any score**: the author chooses what to write down.

## Drawn labels

The column headings, the labels of the card lines (`Version`, `Scope`, `Date`, `Source`, `Owner`, `Note`), the words `evidenced by` and the caption are drawn in English and cannot yet be translated (the same open
point as the earlier types).
