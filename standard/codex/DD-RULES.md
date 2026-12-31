# Double Diamond (`dd.diamond@1`)

Catalogue entry C023, "Double Diamond". `dd.diamond@1` draws a **record of a Double Diamond project**: the four phases Discover, Define,
Develop and Deliver, left to right under two diamonds (the first widens then narrows around Define; the second widens then narrows
around Deliver), with the author's records standing in the phase they belong to, and numbered arrows showing what led to what. Some
arrows go back to an earlier phase: that is iteration, and it is allowed. The drawing records what happened. It never forces a linear
order and never says that a phase is ready or finished.

## What this version covers, and what it does not

The catalogue entry covers Double Diamond phase and iteration records that connect research, problem framing, concepts and delivery
evidence. It excludes "a forced linear process or automatic phase readiness", and so does this version. No phase has a percentage, a
tick or a gate, an arrow that goes back is not a warning, and a phase that was skipped is not an error.

## The phases, the records and the arrows

| Item | Drawn as |
|---|---|
| The view | **The record** |
| `container` element with `x_dd.phase` | A **phase**: a column. The four columns always stand in the order discover, define, develop, deliver, whatever order they are written in |
| `object` element held by a phase | A **record**: a card stacked in the column in the order written |
| `sysml.trace` connector between two records | An **arrow**: from the earlier record to the record it led to, with a number badge near its start |
| `note` | A note. It stands to the right of the picture. It is not a record |

No role was added. A phase is a `container` because that role already means a group that holds other elements (the same use as a Kanban
column or a strategy-map perspective). A record is an `object`, the plain box. In the file a record is written **indented under** the
phase that holds it, which makes it a member of that phase.

The arrow is `sysml.trace`, the same plain directed link the strategy map uses: an existing directed link between any two elements that
claims nothing stronger than "is connected to", with the arrowhead at the target. SBN has no relation role called "led to", and none is
added. In this profile the rule gives the direction its meaning: **`connect A to B as sysml.trace` says that A led to B.**

## Settings

`metadata.x_dd` on a phase, a record and an arrow. All are optional text; the checks below say what is expected.

| On | Field | Meaning |
|---|---|---|
| phase | `kind` | `phase` |
| phase | `phase` | one of the lowercase words `discover`, `define`, `develop`, `deliver`; any other word is an error |
| phase | `note` | a short text drawn at the top of the column in small italic type |
| record | `kind` | `research`, `problem`, `concept` or `evidence`; drawn as the word at the top of the card, with a coloured stripe on its left edge |
| record | `round` | the iteration label as written (for example `2`), drawn as `Round: 2`. It is never parsed, compared or sorted |
| record | `source` | where it came from, as written, drawn as `Source: ...` |
| record | `note` | a short text drawn at the bottom of the card in small type |
| arrow | `why` | the reason in words. It is listed under the diagram as `n. why text`, where n is the number on the arrow |

There are no view options.

## What is drawn

- A **strip** above the columns with two diamond outlines (one across Discover and Define, one across Develop and Deliver) and the
  phase names. The name is the title of the phase when one was written, otherwise the phase word with a capital letter.
- The **four columns**, in the fixed order. A phase that was not written is still drawn, as an empty **dashed** column labelled with its
  phase word. A written phase with no records is drawn as an ordinary empty column.
- The **extra columns**, dashed, after the four, only when needed: a phase with an unknown or missing phase word and a phase written a
  second time (each labelled with its own title, and holding its own records), and a column marked **No phase** for records held by no
  phase. Nothing is dropped from the picture because it is wrong.
- The **records** as cards stacked in their column in the order written, each with its kind, title, round, source and note.
- The **arrows** as straight lines between the edges of the two cards, the arrowhead at the record that was led to. The arrows are
  drawn under the cards: they may cross each other and may pass behind other cards. A **number badge** stands on each arrow near its
  start. Two arrows between the same two records, one each way, are drawn side by side.
- A **caption** under the columns: `r records, a arrows, k rounds`.
- The **numbered list** under the caption: one line `n. why text` for each arrow that has a why text. Long texts wrap; the list grows
  as long as it needs, so no text is ever left out for lack of room. An arrow with no why text has its badge and no list line.

**Counts.** An arrow written twice in the same direction counts once and has one number. An arrow from a record to itself is not drawn
and not counted. The number k is the number of different non-empty `round` texts, compared exactly as written. These three numbers are
the only values the drawing works out, apart from the order of the arrows.

The drawing arithmetic is in `standard/presentation/rendering-double-diamond.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-DD-PHASE` | error, or warning while drafting | a phase word that is not one of the four, a phase written twice, and a record held by no phase are always errors; a missing phase word is a warning while drafting and an error in a review |
| `SBN-DD-KIND` | error, or warning while drafting | a record kind that is not one of the four, or a phase kind that is not `phase`, is always an error; a missing kind is a warning while drafting and an error in a review |
| `SBN-DD-SELF` | error | an arrow runs from a record to itself |
| `SBN-DD-DUPLICATE` | warning | the same arrow (the same two records, the same direction) is written twice |
| `SBN-DD-WHY` | warning while drafting, error in a review | an arrow has no `why` text |
| `SBN-DD-EVIDENCE` | warning | the deliver phase has records but none of kind `evidence` |
| `SBN-DD-ORPHAN` | warning | a record has no arrow in or out, in a record of two or more records |

There is no check on an arrow that goes back to an earlier phase, on an arrow that skips a phase, or on a phase that is missing.
The picture is still drawn when a warning or an error is reported.

## Not included in this version

- **A forced linear flow.** The phases have a fixed place in the picture, not an order of work.
- **Automatic readiness or gates**, and any statement that a phase is finished.
- **Dates**, and **owners**.
- **Several projects on one page.** One view is one record.
- **Other frameworks' phase names.** Only discover, define, develop and deliver are known.
- **Avoiding crossings.** The arrows are straight.

Gallery example: `website/examples/basics/173-double-diamond.sbnd`.
