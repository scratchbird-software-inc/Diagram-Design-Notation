# Threat model (`tm.model@1`)

Catalogue entry C104, "Threat modelling". `tm.model@1` draws **one threat model**: the **assets**, the **data flows** between them, the **trust boundaries** they sit inside, the **threats** the author
found under a **checklist the author names**, the **mitigations** and the **evidence** that the model was reviewed. It records **what the author wrote**. It never discovers a threat, never says that a system
is secure or that a checklist is covered, and never scores or ranks risk.

## What this version covers, and what it does not

The catalogue entry says "Threat-modelling assets, data flows, trust boundaries, threats, mitigations and review evidence using a selected checklist" and excludes "Automated penetration testing or
complete vulnerability coverage". DDN is a notation: the author names the checklist (for example STRIDE) and writes down the threats; the profile never supplies, expands or checks a checklist, and the word
in the category of a threat is the author's, shown as written and never validated against any list.

**Not in version 1:** threat discovery or enumeration, risk scoring or ranking, attack trees (the fault tree profile covers a related need), automated penetration testing, vulnerability databases, a
built-in STRIDE or any other checklist, compliance claims, data-classification levels.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The model**: the header band, the diagram, the threat table, the caption |
| `object` element with `x_tm.kind asset` (or no kind) | An **asset**: a rounded box at the position the author gave, with the name and under it the `type` word as written |
| `container` element with `x_tm.kind boundary` (or no kind) | A **trust boundary**: a dashed rounded region drawn around the assets (and boundaries) written inside the container |
| `connect ... as assoc` with `x_tm.kind flow` (or no kind) | A **data flow**: an arrow from the first asset to the second with its name, data and protocol |
| `object` element with `x_tm.kind threat` | A **threat**: never drawn in the body; a numbered badge on its target and a row of the table |
| `note` | A note of the drawing. It stands to the right. It is not an asset |

No role was added. `object` means "a plain box" and `container` "a box that holds others". The relation role `assoc` is used for the flows, as the spaghetti diagram and the house of quality do, because it is a
plain line that claims nothing: the arrowhead, the name and the crossing marks are drawn by this profile. A kind that is missing is the usual one for the role (asset, boundary, flow); a threat must say
`kind threat`, because an object with no kind is an asset.

## Settings

The view options (all text), under `projection.options` of the view. **Option names:** `checklist`, `scope` and `review` are free as option names, but the owner-accepted names are prefixed
(`scope` and `review` are also used elsewhere, and `review` is the name of a verification level): `tm_checklist`, `tm_scope`, `tm_review`.

| Option | Type | Meaning |
|---|---|---|
| `tm_checklist` | text | The name of the checklist used, for example `STRIDE`, exactly as written. Drawn in the header band as "Checklist: STRIDE". Required: without it the model is only a drawing |
| `tm_scope` | text | Optional. What the model covers, as written. Drawn in the band as "Scope: ..." |
| `tm_review` | text | Optional. Who reviewed the model and when, as written. It is never read as a date or a name. Drawn in the band as "Review: ..." |

The title of the view is drawn above the band by the viewer, as for every profile.

On an asset (`metadata.x_tm`): `kind` (`asset`), `type` (text such as `process`, `store` or `external`, drawn as written; it does not choose a shape: every asset is a rounded box) and `note` (text).
On a threat: `kind` (`threat`), `category` (the author's word, shown as written), `target` (required, see below), `status` (one of the lowercase words `open`, `mitigated`, `accepted`, `transferred`),
`mitigations` (one text, **split at every semicolon**, each item trimmed, empty items dropped, one line each), `evidence` (text as written) and `note`. On a boundary: `kind` (`boundary`).
On a flow: `kind` (`flow`), `name` (text, for example `login request`), `data` (what data travels) and `protocol` (text). All values are text as written.

## Placement

Assets are placed like the places of the spaghetti diagram: `position.x`, `position.y` (the top-left corner, both are needed) and `size.width`, `size.height` (140 by 56 when not written). The drawn box keeps
its centre and grows only to hold its text. An asset with no position stands in a **row under the diagram** (left edge of the diagram, 40 below the lowest drawn box or region, 24 apart) so that it is still
seen, and a line under the table says so, and in which boundary it was written.

A **boundary has no position of its own**: it is drawn around the boxes written inside it. An asset is inside a boundary when it is written inside the container, and a boundary inside a boundary is drawn
inside it (two levels are allowed). A boundary with nothing placed inside it (empty, or holding only assets with no position) stands in the same row as an empty region, and a line says so.

## Flows and crossing marks

A flow is a straight arrow from the facing edge of its first asset to the facing edge of its second. Flows between the same two assets, in either direction, are drawn side by side, 20 apart (three or more: as far apart as the tallest of their labels plus 20, so that every label has room between two lines; the lines of the outer flows then stop at the box grown by their offset). The name is
written beside the middle of the line, and the data and the protocol in a smaller line under it (data first, a vertical bar between them when both are written). A flow whose two ends are not different
assets is an error and is not drawn and not counted.

A flow **crosses a boundary** when exactly one of its two assets is inside that boundary, at any depth. It carries **one small bar across the line for each boundary it crosses**, where the line meets the
border of that boundary. The bar is only a mark: nothing is concluded from it, and no flow is called safe or unsafe.

## Threats, badges and the table

A threat is **numbered** 1, 2, 3 in the order written, whether or not its target matches. The `target` is compared with the title of every asset, every boundary and the `name` of every flow, ignoring
capital letters and spaces at both ends of the text (**only those**: extra spaces inside a name make a different name). A threat shows **one small numbered badge on every target it matches**, so a target
that matches two things gives two badges. Badges stand along the top edge of an asset (from the left) or of a boundary (from the right), 22 apart, a full row followed by a row above it, and on a flow
along the line near its first end.

The **table** under the diagram has the columns **No., Threat, Category, Target, Status, Mitigations, Evidence**; each row is one threat in the order written; rows grow and **nothing is truncated**. The
status is drawn with a small dot (open red, mitigated green, accepted amber, transferred blue; an unknown word grey), and the mitigations one per line with a bullet. The notes of assets and threats, and every
element or flow that is not read, are drawn **as written under the table**. **All authored text is drawn.**

## The only derived values

The threat numbers, the number of badges on each target, and the caption **"a assets, f flows, b boundaries, t threats: o open, m mitigated, c accepted, x transferred"** (for example
`6 assets, 7 flows, 2 boundaries, 9 threats: 4 open, 3 mitigated, 1 accepted, 1 transferred`): a count of zero is left out, singular forms are used for 1, a threat with an unknown or missing status is in the
threat count only, and with nothing at all the caption is `0 assets`. There is **no risk score, no coverage statement** and no wording about what is unmitigated beyond the status word the author wrote.

## Diagnostics

| Code | Severity | Condition |
|---|---|---|
| `DDN-TM-CHECKLIST` | warning while drafting, error in a review | No `tm_checklist` text is written |
| `DDN-TM-KIND` | error | An `x_tm.kind` that is not `asset` or `threat` (object), `boundary` (container) or `flow` (connect); the element is not read |
| `DDN-TM-STATUS` | error | A status that is not one of the four words (also in other capitals) |
| `DDN-TM-STATUS` | warning while drafting, error in a review | A threat with no status |
| `DDN-TM-TARGET` | error | A threat with no target, or a target that matches no asset, boundary or flow name |
| `DDN-TM-TARGET` | warning | A target that matches more than one thing |
| `DDN-TM-FLOW` | error | A flow whose end is not an asset, or a flow from an asset to itself |
| `DDN-TM-MITIGATION` | warning | A `mitigated` threat with no mitigations |
| `DDN-TM-EVIDENCE` | warning | A `mitigated` or `accepted` threat with no evidence |
| `DDN-TM-NEST` | error | A boundary inside a boundary inside a boundary (it is still drawn, nested as written); a threat or a flow inside a container; anything inside an asset or a threat |
| `DDN-TM-DUPLICATE` | warning | Two assets with the same title, two flows with the same name, or the same threat statement twice (ignoring capitals and extra spaces) |
| `DDN-TM-EMPTY` | warning | No asset |

Assets with no threats are **not** a diagnostic, because the model may be in progress. There is **no diagnostic** about the number of threats or about coverage. (A flow can only be written at file or view
scope in the notation, so "a flow inside a container" can arise only from a program that builds the model in memory.)
