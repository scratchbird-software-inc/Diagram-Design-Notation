# Architecture decision log (`adr.log@1`)

Catalogue entry C087, "Architecture decision records". `adr.log@1` draws **one log of architecture decision records**: each decision as a **card** with its number, title, status, date and the sections
Context, Decision, Alternatives, Rationale and Consequences, in the order written, and **supersession links** from a newer record to the older one it replaces. It records **what the author wrote**.
It never decides architecture, never edits a historical record, and never says that a decision is good.

## What this version covers, and what it does not

The catalogue entry says "Architecture decision records with status, context, alternatives, rationale, consequences and supersession" and excludes "AI deciding architecture or editing historical
decisions in place". DDN is a notation: **a changed decision is a NEW record** that supersedes the old one, and the old record stays exactly as written. Nothing here approves, recommends or ranks a decision.

**Not in version 1:** any decision-making or recommendation, editing history in place, approvals as authority, date arithmetic, linking decisions to code or components (use other profiles),
templates other than the five sections.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The log**: the header band, the cards, the supersession column, the caption and the numbered list |
| `object` element | A **record**: one card, in the order written. Its title is the short title of the decision |
| `connect ... as sysml.trace`, from the NEWER record to the OLDER record | A **supersession** link: "newer supersedes older". An arrow in the left column with a number badge |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not a record |

No role was added: `object` already means "a plain box". The existing directed relation `sysml.trace` is used for the links, as the quality plan, the Double Diamond and the 1-2-4-All record do, because it
claims nothing stronger than "is connected to"; here it means only that the author wrote that the source record supersedes the target record. **The direction is newer to older.** Its endpoints are objects.
There is **no ordering rule**: the newer record may be written above or below the older one.

## Settings

The view options (both text), under `projection.options` of the view. **Option names:** `log` and `note` are free as option names, but the owner-accepted names are prefixed: `adr_log` and `adr_note`
(`note` is also the name of a role and of metadata fields, and a prefixed name cannot be mistaken for an option of another profile).

| Option | Type | Meaning |
|---|---|---|
| `adr_log` | text | The name of the log exactly as written, for example `Payments platform decisions`. Drawn in the header band. Required |
| `adr_note` | text | Optional. A line of text as written, drawn in the band under the name |

On a record (`metadata.x_adr`), all optional, all text as written: `number` (for example `ADR-007`; a number written without quotes is drawn as its digits), `status`, `date` (never read as a date),
`context`, `decision`, `rationale`, `consequences` and `alternatives`. There is no `kind`.

`status` is one of the lowercase words `proposed`, `accepted`, `rejected`, `deprecated`, `superseded`. The value is trimmed and then compared exactly: any other word, also `Accepted`, is an error.
`alternatives` is one text, **split at every semicolon**, each item trimmed, empty items dropped; each item is drawn on its own line with a bullet.

## The card

A card holds, top to bottom: a **chip** with the status word (a rounded label with one fixed fill and a saturated outline for each status: proposed amber, accepted green, rejected red, deprecated grey,
superseded violet; an unknown word has a plain grey chip; a missing status has no chip), the **number**, the **title**, the **date**, and then the sections **Context**, **Decision**, **Alternatives**,
**Rationale**, **Consequences**, each **only when it was written**. A missing field is simply absent and nothing is invented. **All authored text is drawn**: the cards grow and nothing is cut.
A record with no number is drawn without one. Numbers are never sorted, checked for order or counted.

## Links

A link is an arrow in a column to the left of the cards, from the middle of the newer card to the middle of the older card, with its own lane and a **number badge**; links are numbered in the order written.
Under the caption a **numbered list** gives each link as "n. ADR-012 supersedes ADR-004": the number of each record as written, or its title when it has no number.
Links are processed **in the order written**. A link is **dropped** (not drawn, not counted, error `DDN-ADR-SUPERSEDE`) when an end is not a record, when it joins a record to itself, or when it
**would close a cycle** among the links kept before it. The same link written twice is drawn and counted once (warning). Status and links are compared only for the links that are kept.

## The only derived values

The caption **"n records: a accepted, p proposed, r rejected, d deprecated, s superseded"**, in that order of words: a count of zero is left out, `1 record` is singular, a record with an unknown or missing
status is counted in n only, with no known status the caption is only `n records`, and with no record it is `0 records`. The other derived values are the link numbers. There is no judgement of the quality,
the number or the age of decisions.

## Diagnostics

| Code | Severity | Condition |
|---|---|---|
| `DDN-ADR-LOG` | warning while drafting, error in a review | No `adr_log` text is written |
| `DDN-ADR-STATUS` | error | A status that is not one of the five words (also in other capitals) |
| `DDN-ADR-STATUS` | warning while drafting, error in a review | A record with no status |
| `DDN-ADR-FIELD` | warning | An `accepted`, `rejected`, `deprecated` or `superseded` record with no `decision` ("record without a decision") |
| `DDN-ADR-FIELD` | warning | A record with no `context` |
| `DDN-ADR-SUPERSEDE` | error | A link to or from something that is not a record, from a record to itself, or that closes a cycle |
| `DDN-ADR-SUPERSEDE` | warning | A record that a kept link supersedes whose status is not `superseded`; a record with the status `superseded` that no kept link supersedes |
| `DDN-ADR-DUPLICATE` | warning | Two records with the same number text (ignoring capitals and extra spaces), or the same link written twice |
| `DDN-ADR-EMPTY` | warning | No record at all |

There is **no diagnostic** about the quality, the number or the age of decisions.
