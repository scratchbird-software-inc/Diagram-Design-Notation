# Retrospective board (`retro.board@1`)

Catalogue entry C044, "Retrospectives". `retro.board@1` draws **one retrospective as the team wrote it down**: the prompts the team
used, the contributions made against them, the themes grouped from those contributions, and the improvement actions with owners and
later follow-through. It **records**. It never claims anything about the team's psychological safety, and an author marked anonymous is
only **labelled** anonymous: the board does not make anyone anonymous.

## What this version covers, and what it does not

C044 covers "retrospective prompts, contributions, themes, actions, owners and later follow-through" and excludes "automatic
psychological safety or anonymous discussion treated as cryptographically anonymous". This version keeps to the exclusion: no entry,
count or colour says anything about safety, mood or who took part, and the word `anonymous` is text that is drawn as written and
nothing more.

## The items

| Item | Drawn as |
|---|---|
| The view | **The picture**, with its option `sprint` in the header band |
| `object` element | An **entry**: one card in a column, chosen by its `kind` |
| `assoc` connector | A **link**: a plain line between two cards (the pairs allowed are below) |
| `note` | A note. It stands to the right of the picture. It is not an entry |

No role was added. The link uses `assoc`, as `daily.board@1`, `review.sheet@1` and `pdpc.chart@1` do: it is a plain line that points
nowhere, so the board claims no cause and no flow.

**Allowed links**, written from the first kind to the second:

| From | To | Meaning |
|---|---|---|
| `contribution` | `prompt` | the prompt the contribution answers |
| `contribution` | `theme` | the theme the contribution was grouped into |
| `theme` | `action` | the action the theme led to |

Any other pair, in any direction, is `SBN-RETRO-LINK`. In particular a link from an `action` to a `contribution`, or from a prompt to a
contribution, is not allowed: write the link from the contribution.

## Settings

On the view (`projection.options`), text and optional:

| Option | Meaning |
|---|---|
| `sprint` | A label for the sprint, as written, for example `Sprint 7`. Drawn at the right of the header band. **Never computed** |

On an entry (`metadata.x_retro`), all text and all optional except `kind`:

| Field | Meaning |
|---|---|
| `kind` | `prompt`, `contribution`, `theme` or `action`. Chooses the column. Missing is a draft warning and a review error; any other word is an error (`SBN-RETRO-KIND`) |
| `note` | A short note, drawn in small type |
| `author` | Read on a contribution: who wrote it, as written, for example `Priya`. The word `anonymous` is drawn as `Author: anonymous` and nothing more |
| `owner` | Read on an action: who owns it, as written |
| `due` | Read on an action: a date as text, as written. **Never computed**, never compared with anything |
| `status` | Read on an action: `open`, `done` or `dropped`, the author's own words, drawn as `Status: ...` |
| `followup` | Read on an action: text recording what happened later, drawn as `Follow-up: ...` |

The text of every field is trimmed; a field that is empty after trimming counts as absent. A field is only read on the kind that
owns it: an `owner` on a theme is not drawn.

## What is drawn

- The **header band**: "Retrospective" with the sprint label, if any, at the right.
- **Four columns**, left to right: "Prompts", "Contributions", "Themes", "Actions". Each shows its heading and `n entries`
  (`1 entry` for one). The columns are always drawn. An empty one says "No entries written" and is not a diagnostic.
- In each column, the **cards** in the order written. A contribution card shows `Author: ...`; an action card shows, in this order,
  `Status: ...`, `Owner: ...`, `Due: ...` and `Follow-up: ...` for each that is written; every card can show its note.
- A **fifth column, "Unsorted"** (dashed), only when some entry has no valid kind. It stands after the four.
- **Links**: a plain line between the facing edges of the two cards. A link the rules do not allow is drawn dashed and red.
- A **caption** under the columns: `p prompts, c contributions, t themes, a actions (d done)`, with the singular for one (`1 prompt`,
  `1 contribution`, `1 theme`, `1 action`). `d` counts the actions whose written status is `done`. Entries in "Unsorted" are not counted
  in the caption.

The only values the drawing works out are the number of entries in each column and the five numbers in the caption. There is no
score, no mood measure, no safety measure and no participation rate.

The drawing arithmetic is in `standard/presentation/rendering-retro.md`.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-RETRO-KIND` | missing: error in a review, warning while drafting; any other word: always an error | an entry has no `kind`, or a `kind` that is not `prompt`, `contribution`, `theme` or `action` |
| `SBN-RETRO-STATUS` | warning | a `status` is written on an entry that is not an action, or is not `open`, `done` or `dropped` |
| `SBN-RETRO-LINK` | error | a link joins a pair of kinds that is not allowed (see above) |
| `SBN-RETRO-OWNER` | warning | an action whose written status is `open` has no `owner` |
| `SBN-RETRO-FOLLOWUP` | warning | an action whose written status is `done` has no `followup`: "claimed done without a recorded follow-up" |
| `SBN-RETRO-THEME` | warning | a theme has no contribution linked into it |

An action with **no** status is not "open": the board does not guess, so the owner check applies only to the written word `open`.

There is **deliberately no check about anonymity, participation or the number of contributions**: a board with one contribution, or
with every author marked `anonymous`, is an honest board.

**Drafts.** A missing kind is an **error when the file is checked as finished** (review level) and a **warning while it is a draft**
(the convention of `flow.metrics@1`, `whys.tree@1`, `pdpc.chart@1`, `backlog.list@1`, `daily.board@1` and `review.sheet@1`). The
picture is the same either way.

## Not included in this version

- **Any anonymity guarantee.** `anonymous` is a label, not a protection.
- **Safety or mood scoring.**
- **Voting** on contributions or themes.
- **Time arithmetic from `due`.** `due` and `sprint` are text shown as written.
- **Scheduling retrospectives.**
- **Several sprints on one page.** One view is one retrospective.

Gallery example: `website/examples/basics/167-retro.sbnd`.
