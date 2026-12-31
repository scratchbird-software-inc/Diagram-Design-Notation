# Multivoting record (`mvote.record@1`)

Catalogue entry C033, "Multivoting". `mvote.record@1` draws **one multivoting record**: the **question** that was voted on, the **per-person allowance** of votes, and for each **round** the
**eligible items**, each voter's **ballot**, the **total** of each item and the **votes used** by each voter, all as **plain sums**. A later round, a **runoff**, repeats the same structure with
fewer items. It records **what the author wrote**. It never declares a winner, a tie, a consensus or a decision, and it never picks the items of a runoff.

## What this version covers, and what it does not

The catalogue entry describes a live voting session ("Multivoting with configured eligible items, ballots, per-person allowance, tally and runoff rounds"). SBN is a notation, so **this
profile records the result of one multivote as a static diagram**. It does not run a vote. The catalogue entry excludes "universal consensus or the reuse of native pins as unannounced
votes", and so does this profile: **a native pin, a sticky-note marker or any other discussion marker is never read as a ballot**. A vote exists only where an author wrote a ballot with its
numbers. *Interpretation note for the owner to confirm:* the live parts of the entry (a facilitated vote, collecting the ballots, choosing the runoff) are read as outside a notation; the
record keeps the question, the allowance, the items, the ballots and the sums, not the session. (The brainstorm record `brain.record@1`, the affinity grouping record
`affinity.record@1` and the nominal group technique record `ngt.record@1` are read in the same way.)

The allowance is **text, drawn as written**, for example `5 votes each`. The profile also reads the **first whole number** it finds in that text (the first run of digits) and uses it for
**one** check only: a voter whose votes used are more than that number gets a warning. With no number in the text the check is off. The allowance is never used to limit, scale or reject votes.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: the header band, the rounds one under the other, the caption below |
| `container` element (optionally `x_mvote.kind round`) | A **round**: a block with the container's title (for example `Round 1` or `Runoff`) as its heading. Everything written inside it is that round's data |
| `object` element with `x_mvote.kind item` | An **eligible item**: a row of the round's table (the title is the item text) |
| `object` element with `x_mvote.kind ballot` | A **ballot**: a column of the round's table (the header is the voter) |
| `object` element outside every container | Part of **one unnamed round**: a block with no heading, drawn before the named rounds |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not an item or a ballot |

No role was added: `container` already means "a group that holds things" and `object` "a plain box". There are no relations.

An object with **no kind** is a **ballot** when it has a `voter` or `votes`, and an **item** otherwise.

## Settings

The view options (both text; a missing question and a missing allowance are checked, see below). They are written under `projection.options` of the view.

| Option | Type | Meaning |
|---|---|---|
| `question` | text | The question that was voted on, drawn as written in the header band, wrapped. (The same option the brainstorm and nominal group records use.) |
| `allowance` | text | The per-person allowance as written, for example `5 votes each`. Drawn in the header band as `Allowance: ...`. The first whole number in it is read **only** by the check `SBN-MVOTE-OVER` |

On a round (`metadata.x_mvote`), optional: `kind` (`round`; a missing kind is accepted, any other word is an error and the element is still drawn as a round).

On an item or a ballot (`metadata.x_mvote`), all optional:

| Field | Type | Meaning |
|---|---|---|
| `kind` | `item` or `ballot` | What the element is. A missing kind follows the rule above. Any other word is an error and the element is still drawn |
| `voter` | text | On a ballot: the person's name or label **as written**. The word `anonymous` is drawn as written and promises nothing |
| `votes` | text | On a ballot: `Item title:number, Item title:number`. Each part is split at the commas; the **item title** is what stands before the **last colon** of the part and the **number** what stands after it (spaces at the ends are dropped). The title is matched to an item of the **same round**, ignoring capitals and the spaces at the ends. The number must be finite and not negative |

The item is the title of the element; the title of a ballot element is a label of the ballot (it is the column header when no voter is written, and is drawn under the voter in small type when
it differs from the voter). Because the votes text is split at commas, **an item title that contains a comma cannot be matched** in version 1.

## Rounds: one mechanism

**Rounds are containers.** Everything written inside a `container` is that round's data, in the order written. An object written outside every container belongs to **one unnamed round**, drawn
first and with no heading. A runoff is another container that repeats the items it keeps (the author chooses them; nothing is picked automatically) and has its own ballots. An item or ballot
is held by the first round, in the order written, that lists it.

**The table of a round.** Rows are the items in the order written. Columns are the ballots in the order written. A cell holds the numbers that ballot put on that item (`-` for none); if one
ballot names the same item twice, both numbers are drawn joined with ` + ` and both are added. The last column **Total** is the **plain sum** of the row (`-` when nobody wrote a number for the
item). A footer row **Votes used** holds, for each ballot, the **plain sum** of its numbers (`-` when it has none). A number is drawn rounded to **four decimals with the trailing zeros trimmed**
(`2.50` is `2.5`, `3.14159` is `3.1416`, `100.0` is `100`).

**Votes that do not fit.** A vote for a title that matches **no item** of the round is an error, but it is still **drawn**: as an extra row after the items, marked `not in this round`, and it
is counted in the sums. A `votes` part that does not read (no colon, no title, a number that is not a number, a number that is not finite, a negative number) is an error; it is **left out of
every sum** and is **drawn as written** in a line under the table (`Not read, voter: part; part`), so no authored text is lost.

A round inside a round and an object inside an object are errors (`SBN-MVOTE-NEST`); the inner element is still drawn (an inner round as a block of its own after the outer one; an inner
object right after its holder in the same round).

## What is drawn

- The **header band**: `Question` and the question, `Allowance: ...` when written.
- For each round, in the order written (the unnamed round first): the **heading**, then the **table**: a header row (`Item`, the voters, `Total`), a row for each item (and each extra row), the
  footer row `Votes used`, and the lines of the parts that were not read.
- A **caption**: `r rounds, i items, v voters`. `r` counts the rounds drawn, `i` the **distinct item titles** (ignoring capitals; a runoff repeats items, which count once) and `v` the **distinct voter names**
  (ignoring capitals). A ballot with no voter text is not counted, and all ballots signed `anonymous` count as one name.

There is **no winner mark, no ordering by total, no ranking position, no percentage, no consensus wording and no choice of runoff items**. The only derived values are the totals, the votes used and the
caption. The drawing arithmetic is in `standard/presentation/rendering-multivote.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-MVOTE-QUESTION` | warning while drafting, error in a review | the view has no `question` |
| `SBN-MVOTE-ALLOWANCE` | warning while drafting, error in a review | ballots are written but the view has no `allowance` |
| `SBN-MVOTE-KIND` | error | a container `kind` other than `round`, or an object `kind` other than `item` or `ballot` |
| `SBN-MVOTE-VOTES` | error | a `votes` part that does not read as a title, a colon and a number, a number that is not finite or is negative, or an item title that matches no item of the round (`Vote for an item that is not in this round`) |
| `SBN-MVOTE-OVER` | warning | a ballot whose votes used are greater than the number read from the allowance: `Votes used exceeds the allowance written`. Only when a number was read |
| `SBN-MVOTE-DUPLICATE` | warning | the same voter (ignoring capitals) on two ballots of one round, or two items with the same title in one round |
| `SBN-MVOTE-NEST` | error | a round inside a round; an object inside an object |
| `SBN-MVOTE-EMPTY` | warning | a round with no item, a round with no ballot, or a record with no round at all |

There is **deliberately no check on the number of voters or items and none on runoff rounds.** The check `SBN-MVOTE-DUPLICATE` does not know the word `anonymous`: two ballots signed
`anonymous` in one round are reported like any other repeated voter (the profile never reads a voter text as more than text).

**Drafts.** A missing question, and ballots with no allowance, are an **error when the file is checked as finished** (review level) and a **warning while it is a draft**. The picture is the same either way.

## Not included in this version

- **Running a vote**, collecting ballots, timers.
- **Anonymity guarantees**: a name or the word `anonymous` is drawn as written and promises nothing.
- **Pins, stickers or any native discussion marker read as votes**: never.
- **Picking the items of a runoff automatically**; the author writes the runoff round.
- **Ties**, **winners**, **weights**, **percentages**, ordering or ranking by total.
- **Item titles that contain a comma** (the votes text is split at commas).

Gallery example: `website/examples/basics/180-mvote-record.sbnd`.
