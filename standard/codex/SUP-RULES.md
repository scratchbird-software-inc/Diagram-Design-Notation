# Supplier collaboration (`sup.record@1`)

Catalogue entry C117, "Supplier collaboration". `sup.record@1` draws **one supplier collaboration record**, shared between a buyer and a supplier: the commitments each side made, the issues raised against them, the handoffs between the two, the performance evidence the author attaches, and which side has confirmed each entry. Everything is what the two sides **wrote**; the picture never executes or interprets a contract, never handles payments, never qualifies, scores or ranks a supplier, and a confirmation is only a written record that a side said it agrees with the entry.

## What this version covers, and what it does not

The catalogue entry includes "Supplier records, commitments, issues, handoffs and performance evidence; closed shared cross-party review" and excludes "Payments, legally binding contract execution or automatic supplier qualification". This version covers the records only: the three kinds of entry, the matches by text, the numbers, the Confirmed boxes and the caption.

**Not in version 1:** contract terms, payments, penalties, supplier qualification or scoring, delivery date arithmetic or lateness (a due date or time is text as written and is never parsed), approvals as authority, closed-space access control or the shared review mechanism itself (the record only carries the author's own `agreed` words), links to purchase orders.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The record**: the header band with the two party boxes, the three sections, the caption |
| `object` element, `x_sup.kind commitment` | A **commitment**: one row of the Commitments table, numbered C1, C2, ... in the order written |
| `object` element, `x_sup.kind issue` | An **issue**: one row of the Issues table, numbered I1, I2, ... |
| `object` element, `x_sup.kind handoff` | A **handoff**: one row of the Handoffs table, numbered H1, H2, ... |
| `object` with no kind or another kind | Listed under a last heading, `Kind missing or unknown` (an unknown kind is an error; a missing kind is a warning while drafting and an error in a review) |
| `note` | A note of the drawing. It stands to the right. It is not an entry |

No role was added and the profile has no relation.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `sup_record`, `sup_buyer`, `sup_supplier` and `sup_note` are prefixed so that they cannot be mistaken for another profile's options.

| Option | Type | Meaning |
|---|---|---|
| `sup_record` | text | The name and period of the record as written, for example `Packaging supply, Q4 2026`. Drawn in the header band. Required |
| `sup_buyer` | text | The buyer party name as written. Drawn in the box labelled `Buyer`. Required |
| `sup_supplier` | text | The supplier party name as written. Drawn in the box labelled `Supplier`. Required |
| `sup_note` | text | Optional. A note as written, drawn in the band |

On an **entry** (`metadata.x_sup`), all text and all optional except where a diagnostic says otherwise:

- **commitment:** `id`, `party` (who made it), `due` (as written, never parsed), `status` (`open`, `delivered`, `accepted`, `disputed`), `evidence`, `agreed`, `note`.
- **issue:** `id`, `raised` (who raised it), `commitment` (the `id` of a commitment it concerns), `status` (`open`, `resolved`, `withdrawn`), `evidence`, `agreed`, `note`.
- **handoff:** `id`, `from`, `to`, `time` (as written, never parsed), `commitment`, `evidence`, `agreed`, `note`.

The title of the element is the commitment, the issue or what was handed over. The status words and the `agreed` words are fixed and lowercase.

## The matches and the numbers

These are the only derived values.

1. **Numbers.** Within each kind, in the order written: `C1`, `C2`, ...; `I1`, `I2`, ...; `H1`, `H2`, ....
2. **Party match.** A `party`, `raised`, `from` or `to` text matches `sup_buyer` or `sup_supplier` when the two texts are equal **ignoring capital letters and spaces at both ends**. The text is drawn as written whether or not it matches.
3. **Concerns.** The `commitment` text of an issue or handoff matches the **first** commitment whose `id` text is equal to it by the same rule. A match is drawn as the commitment number, a space and the commitment `id` as written (`C2 K2`). A text that matches nothing is drawn as written. A missing text draws nothing.
4. **Confirmed.** `agreed` is `both`, `buyer`, `supplier` or `none`. Two small boxes are drawn, labelled `B` (buyer) and `S` (supplier). The first is ticked when `agreed` is `both` or `buyer`, the second when it is `both` or `supplier`; with `none`, a missing word or an unknown word neither is ticked. The word is drawn as written after the boxes. A tick is **only a written record** that a side said it agrees; nothing checks it, and the record carries no authority.
5. **Caption.** `c commitments, i issues, h handoffs` (`1 commitment`, `1 issue`, `1 handoff`; `0` is written), a colon, then one count for each commitment status in the order `open`, `delivered`, `accepted`, `disputed` and then one count for each issue status in the order `issue open`, `issue resolved`, `issue withdrawn`, each written as the name and the count (`open 2`), **zero counts left out**, separated by commas; then a semicolon and `k confirmed by both`, where k is the number of entries (of any kind) whose `agreed` is `both`. With no status count the part after the colon is just `k confirmed by both`. An entry with an unknown status is not counted in a status.

There is **no percentage, no on-time rate, no supplier score and no verdict**.

## What is drawn

The **header band** holds the record name, the two party boxes (a small bold `Buyer` or `Supplier` and the party name as written) side by side, then the note. Three sections follow, **Commitments**, **Issues** and **Handoffs**, each with a heading and, when it has no entries, the words `none written`. Every table starts with a heading row. **Commitments:** No., Commitment (identifier in bold, the commitment as written, the note), Party, Due, Status, Evidence, Confirmed. **Issues:** No., Issue, Raised by, Concerns, Status, Evidence, Confirmed. **Handoffs:** No., Handoff, From, To, Time, Concerns, Evidence, Confirmed. The status is a white chip with a coloured outline and dot (the same chip as the postmortem and the change log); an unknown word is a grey chip. Every authored text is drawn: rows grow, nothing is cut. The exact arithmetic is in `standard/presentation/rendering-supplier-collaboration.md`.

## Diagnostics

| Code | When |
|---|---|
| `DDN-SUP-RECORD` | No `sup_record`, or no `sup_buyer`, or no `sup_supplier`: a warning while drafting and an error in a review |
| `DDN-SUP-KIND` | An unknown kind: an error. A missing kind: a warning while drafting and an error in a review |
| `DDN-SUP-STATUS` | A status word that is not one of the fixed words for the kind of the entry: an error (a missing status is allowed) |
| `DDN-SUP-AGREED` | An `agreed` word that is not `both`, `buyer`, `supplier` or `none`: an error |
| `DDN-SUP-PARTY` | A `party`, `raised`, `from` or `to` text that matches neither party: a warning. A handoff whose `from` equals its `to` ignoring capital letters and spaces at both ends: a warning |
| `DDN-SUP-COMMITMENT` | An issue or handoff whose `commitment` text matches no commitment `id`: a warning (the text is drawn as written) |
| `DDN-SUP-DISPUTED` | A commitment with status `disputed` and `agreed` of `both` ("Disputed but confirmed by both"): a warning |
| `DDN-SUP-EVIDENCE` | A commitment with status `delivered` or `accepted` and no `evidence`: a warning |
| `DDN-SUP-DUPLICATE` | Two commitments with the same `id` text, or two issues with the same `id` text (compared ignoring capital letters and spaces at both ends): a warning |
| `DDN-SUP-EMPTY` | No commitment, issue or handoff: a warning |

There is **no diagnostic** about the number of entries, about lateness or about performance.

## Drawn labels

The words drawn by the renderer (`Buyer`, `Supplier`, the section headings, `none written`, the column headings, the letters `B` and `S`, the status words and the caption) are not translated by the interface languages. This is the same open point as the earlier types.
