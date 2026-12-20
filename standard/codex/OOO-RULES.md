# 1-2-4-All record (`ooo.record@1`)

Catalogue entry C036, "1-2-4-All". `ooo.record@1` draws **one 1-2-4-All record**: the **prompt**, then the **four stages** left to right in a fixed order, **Solo** (each person's own
notes), **Pairs** (what each pair settled on), **Fours** (what each group of four settled on) and **All** (what the whole group shared), with **links** showing which earlier entry fed which
later one. It records **what was written**. It never ranks an idea, never measures participation, and never says that a stage was held or completed.

## What this version covers, and what it does not

The catalogue entry describes a live facilitation ("1-2-4-All facilitation with solo, pair, group-of-four and plenary stages plus linked outputs") and excludes "an in-house conferencing
platform or a claim that the software ensures equal participation". DDN is a notation, so **this profile records the result of one 1-2-4-All session as a static diagram**. It is not a
conferencing platform, it does not run a session, and **it never claims that the method ensured equal participation**. *Interpretation note for the owner to confirm:* the live parts of
the entry (timing the stages, pairing people, moving the group along) are read as outside a notation; the record keeps the prompt, the entries of each stage and the links. (The brainstorm,
affinity, nominal group and multivoting records are read in the same way.)

**Not in version 1:** running a session, timers, any participation or equality claim, ranking, voting, several prompts on one page.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The picture**: the header band, the four stage columns, the caption and the numbered list of links |
| `container` element (`x_ooo.kind stage`, `x_ooo.stage` solo, pairs, fours or all) | A **stage**: a column with the stage name (the container's title, or the stage word with a capital letter when the title is empty) and the optional note under it |
| `object` element written inside a stage | An **entry**: a card in that stage's column, with the optional `who` above the title and the optional `note` under it |
| `connect ... as sysml.trace`, from an entry of an earlier stage to an entry of a later stage | A **link**: "this fed that". A straight arrow with a number badge |
| `note` | A note of the drawing (a remark on the picture). It stands to the right. It is not an entry |

No role was added: `container` already means "a group that holds things" and `object` "a plain box". The existing directed relation `sysml.trace` is used for the links, as the
strategy map, the Double Diamond and other records do, because it claims nothing stronger than "is connected to"; here it means only that the author wrote that the earlier entry fed the
later one. Its endpoints are objects.

## Settings

The view options (both text). They are written under `projection.options` of the view.

| Option | Type | Meaning |
|---|---|---|
| `prompt` | text | The question or invitation the group was given, drawn as written in the header band, wrapped. (The same option the brainstorm record uses.) |
| `minutes` | text | The minutes of the stages as one text exactly as written, for example `1, 2, 4, 5`. Drawn in the header band as `Minutes: ...`. It is **never read as numbers**, summed or checked |

On a stage (`metadata.x_ooo`): `kind` (`stage`; a missing kind is accepted, any other word is an error and the element is still drawn as a stage), `stage` (`solo`, `pairs`, `fours` or `all`,
lowercase words) and `note` (optional text, drawn in italics under the stage name).

On an entry (`metadata.x_ooo`), all optional: `who` (text as written: a name, a pair, a group label), `note` (text as written). The title of the element is the text of the entry.

## Stages: one mechanism and a fixed order

A stage is a `container`; everything written inside it is that stage's data, in the order written. The four stages are **always drawn in the order solo, pairs, fours, all**, whatever order
they were written in. A stage that was **not written** is drawn as an **empty dashed column labelled with its word**; this is not a problem and has no diagnostic. A stage written a second
time, a stage with an unknown word, a stage with no word and the entries written in no stage stand in dashed **extra columns** after the four (the last is headed **No stage**). Their entries are
still drawn, but they are not counted in the caption and have no stage for the direction check.

## Links

A link is drawn as a **straight arrow** from the edge of the first card to the edge of the second, facing each other. A link may **skip a stage** (solo to all is allowed) and **may cross** other cards
or links; no routing is done. Each link carries a **small number badge** and the links are **numbered in the order written**. Under the caption a **numbered list** gives each link as "n. title to
title" (the two titles as written, wrapped), so that a crossing never hides which entry fed which. A link written twice is drawn and counted once.

## The only derived values

The caption **"s solo notes, p pairs, f fours, a shared (k links)"**: the numbers of entries in the stage with each word, and the number of links ("1 link" when there is one). There is no
participation measure, no completeness measure, no ranking, no score and no word such as "agreed" or "done".

## Diagnostics

| Code | Severity | Condition |
|---|---|---|
| `DDN-OOO-PROMPT` | warning while drafting, error in a review | No `prompt` is written |
| `DDN-OOO-STAGE` | error | An unknown stage word, a stage written twice, or an entry outside any stage. A stage container with **no** stage word is a warning while drafting and an error in a review |
| `DDN-OOO-KIND` | error | A container kind other than `stage` |
| `DDN-OOO-LINK` | error | A link from a later stage to an earlier or the same stage, or from or to something that is not an entry. The link is still drawn and numbered when both ends are entries |
| `DDN-OOO-SELF` | error | A link from an entry to itself (not drawn, not counted) |
| `DDN-OOO-DUPLICATE` | warning | The same link twice (drawn and counted once) |
| `DDN-OOO-ORPHAN` | warning | An entry in the pairs, fours or all stage with no incoming link: "output with no recorded input". Solo entries are exempt |
| `DDN-OOO-EMPTY` | warning | No entry at all |

There is **no diagnostic** about a missing stage, about the number of entries in a stage, or about a link that skips a stage.
