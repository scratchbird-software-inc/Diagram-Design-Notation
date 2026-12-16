# Rendering: retrospective boards

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`retroBoard` in `graph-profiles.ts`, with the columns, counts and checks in `profiles/src/retro.ts`) and the conformance cases whose
names begin `retro-` (cases 881 to 896). It applies to the profile `retro.board@1`, whose rules are in
`standard/codex/RETRO-RULES.md`. A retrospective board is a header band with the sprint label, then four columns of cards,
"Prompts", "Contributions", "Themes" and "Actions", with plain lines from contributions to prompts and themes and from themes to actions, and a caption.
Everything is placed by the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `retro.board@1`:

- The view option `projection.options.sprint` is text. A text is trimmed; empty after trimming counts as absent. There is no other option.
- An element with the role `object` is an **entry**. Its `x_retro` fields `kind`, `note`, `author`, `owner`, `due`, `status` and `followup` are text,
  trimmed, each optional. `kind` counts only when it is `prompt`, `contribution`, `theme` or `action`; any other word, and a missing kind, put the entry in
  the column **Unsorted**. `author` counts only on a contribution. `owner`, `due` and `followup` count only on an action. `status` counts only on an action
  and only when it is `open`, `done` or `dropped`; any other word is not drawn. The word `anonymous` is an ordinary author text.
- A connector with the role `assoc`, written from one entry to another, is a **link** (section 6). An element with the role `note` is a
  **note** (section 8).

The **columns** are made from the kinds: Prompts (`prompt`), Contributions (`contribution`), Themes (`theme`) and Actions (`action`), always, in that order,
each holding its entries in the order written; then, only when some entry has no valid kind, **Unsorted** holding those entries in the order written.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are
relative to it, with `left = 20` and `top = 64`. After the drawing, the view moves the whole picture right by a transform on each item
when something would lie left of its margin of 20; the rule belongs to the view and is not repeated here (open point 2). The primitives
are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most
characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin).
Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is
never split; a text with no words is one empty line, which draws nothing.

## 3. The header band

The band is a rounded rectangle at `(20, 64)`, **968** wide (`4 × 224 + 3 × 24`) and **40** high, corner radius 8, 1.5 wide, filled `#eff6ff`,
outlined `#1d4ed8`, never dashed: nothing in it is required. The band keeps this size when the column Unsorted is drawn.

The word `Retrospective` is drawn at `(30, 64 + 25)`, size 15, weight 700. When a sprint label is written it is drawn at `(978, 64 + 25)`,
size 13, weight 700, anchored at its end, as written, cut while its estimate at size 13 is more than **300** (remove its last two characters
and add `…`, and repeat). The label is never read or computed.

## 4. The columns

The columns' top is `colTop = 64 + 40 + 20 = 124`. Column `i` (counted from 0) is a rounded rectangle at `x = 20 + 248 × i`, **224**
wide, corner radius 8, 1 wide, filled `#f8fafc`, outlined `#cbd5e1` (dashed `4 3` for Unsorted). All columns have the same height:
`colH = 46 + 8 + max(body)`, where the body of a column is the sum of `(card height + 8)` over its cards, or **40** when it has no cards.

- The heading is drawn at `(x + 10, colTop + 21)`, size 13, weight 600.
- The count is drawn on its own line at `(x + 10, colTop + 39)`, size 12, opacity 0.8: `1 entry` or `n entries` (`0 entries`). It is the only
  value the drawing works out for a column.
- An empty column says `No entries written` at `(x + 112, colTop + 46 + 8 + 25)`, size 12, opacity 0.7, anchored in the middle.

## 5. A card

A card is a rounded rectangle at `(x + 8, y)`, **208** wide, corner radius 6, 1.5 wide. The first card of a column has `y = colTop + 46 + 8`;
the next is `8` below the bottom of the one before. The fill and the outline depend on the kind:

| Kind | Fill | Outline |
|---|---|---|
| prompt | `#eff6ff` | `#1d4ed8` |
| contribution | `#ffffff` | `#94a3b8` |
| theme | `#faf5ff` | `#7e22ce` |
| action, `open` | `#fffbeb` | `#b45309` |
| action, `done` | `#f0fdf4` | `#15803d` |
| action, `dropped` | `#f8fafc` | `#64748b` |
| action, without a valid status | `#ffffff` | `#94a3b8` |
| no valid kind | `#ffffff`, outline dashed `4 3` | `#94a3b8` |

The colours are only a help to the eye: the status is also written on the card. No card carries a mark, a tick or a badge, and no colour
says that anything was achieved.

The title is wrapped at size 14 with the limit `208 − 2 × 10 = 188` into `t` lines. The small lines come next, each wrapped at size 11 with
the limit 188, in this order, `k` lines in all:

1. on a contribution with an `author`: `Author: ` and the text (so `Author: anonymous` for that word, as written, with nothing added);
2. on an action with a valid status: `Status: ` and the word;
3. on an action with an `owner`: `Owner: ` and the text;
4. on an action with a `due` text: `Due: ` and the text, as written;
5. on an action with a `followup`: `Follow-up: ` and the text;
6. when a note is written: the note.

The height is `max(44, 10 + 18 × t + (4 + 14 × k when k > 0) + 10)`. Title line `j` is drawn at `(x + 18, y + 10 + 14 + 18 × j)`, size 14, weight 600.
Small line `j` is drawn at `(x + 18, y + 10 + 18 × t + 4 + 11 + 14 × j)`, size 11, opacity 0.7. Nothing is read from the source, the author, the due text or the note.

## 6. Links

A link goes from the card of its start to the card of its end, as a straight line 1.5 wide, `#64748b`, between the **facing edges** at the
height of the middle of each card: when the start is further right than the end (its card's `x` is larger), from the start's left edge to the end's
right edge; when it is further left, from the start's right edge to the end's left edge; when both stand in one column, from the middle of the start to
the middle of the end (`x + 104` for both). The line is drawn under the cards. Lines may cross each other and are not routed round cards. The
pairs allowed are contribution to prompt, contribution to theme and theme to action. A link between any other pair, or in the other direction
(`DDN-RETRO-LINK`), is drawn the same way, dashed `4 3` and `#b91c1c`.

## 7. The caption

The caption is a rounded rectangle at `(20, colTop + colH + 24)`, `estimate(caption, 13) + 16` wide and **28** high, corner radius 6, 1 wide, filled `#f8fafc`,
outlined `#94a3b8`; the text is at `(28, y + 19)`, size 13, weight 600. It reads `p prompts, c contributions, t themes, a actions (d done)`, with
`1 prompt`, `1 contribution`, `1 theme` and `1 action` for one. `d` is the number of actions whose written status is `done`. Entries with no valid kind are not counted.

## 8. Notes

A note stands at `x = 20 + 224 × c + 24 × (c − 1) + 24`, where `c` is the number of columns (4, or 5 with Unsorted), `y = 64`, 220 wide and as high as the
note; the next note is 20 below. With four columns that is `x = 1012`.

## 9. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 10. What the drawing does not say

The drawing shows what the author wrote. It says nothing about the team's psychological safety, mood or who took part, and gives no score. An author written as
`anonymous` is drawn like any other author: the board does not make anyone anonymous and does not promise it. It does not work out anything from a due
text. The warnings and errors of the rules file (no kind, a bad status, a bad link, an open action with no owner, a done action with no follow-up, a theme with no
contributions) are diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `retro-*`, tested by `rendering-retro.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A full retrospective** (`retro-full`): the band is `40` high, so the columns start at `colTop = 64 + 40 + 20 = 124` and their first cards at `124 + 54 = 178`.
   In Prompts, `What went well?` is one line (`10 + 18 + 10 = 38`, raised to the minimum **44**) at `(28, 178)`; `What should we change?` is two lines (`10 + 36 + 10 = 56`) at `y = 178 + 44 + 8 = 230`.
   In Contributions, `Pairing on the payment code was a big help` has 3 title lines and the small line `Author: Priya`: `10 + 54 + 4 + 14 + 10 = 92`, at `(276, 178)`;
   `Code reviews waited two days for a reply` has 2 title lines and `Author: anonymous`: `10 + 36 + 4 + 14 + 10 = 74` at `y = 178 + 92 + 8 = 278`; `The handover notes left out the test accounts`
   has 3 title lines and two small lines (`Author: Tom` and the note): `10 + 54 + 4 + 28 + 10 = 106` at `y = 278 + 74 + 8 = 360`.
   In Actions, `Pair on every payment story` has 2 title lines and five small lines (`Status: done`, `Owner: Priya`, `Due: 2027-01-15`, and `Follow-up: Started in Sprint 8` wrapped into two): `10 + 36 + 4 + 70 + 10 = 130` at `(772, 178)`;
   `Set up a review rota` is 1 title line and two small lines (`Status: open`, `Owner: Tom`): `10 + 18 + 4 + 28 + 10 = 70` at `y = 316`; `Write a handover checklist` is 2 title lines and `Status: dropped`: `74` at `y = 394`.
   The body of Actions is `130 + 8 + 70 + 8 + 74 + 8 = 298`, the largest, so `colH = 46 + 8 + 298 = 352` for all four columns. The caption stands at `y = 124 + 352 + 24 = 500` and reads
   `2 prompts, 3 contributions, 2 themes, 3 actions (1 done)`. The sprint label `Sprint 7` is drawn at `(978, 89)` and `Retrospective` at `(30, 89)`.
2. **Links** (`retro-full`, `retro-bad-link`): the line from `Pairing on the payment code was a big help` (left edge `x = 276`, middle `178 + 46 = 224`) to `What went well?` (right edge `x = 28 + 208 = 236`, middle `178 + 22 = 200`)
   runs from `(276, 224)` to `(236, 200)`; the line from the theme `Working together` (right edge `732`, middle `200`) to the action `Pair on every payment story` (left edge `772`, middle `243`) runs from `(732, 200)` to `(772, 243)`.
   A link the rules do not allow, such as a prompt to a contribution, is the same kind of line, dashed and red.
3. **An anonymous author** (`retro-anonymous`): the card says `Author: anonymous`, as written, and nothing else is added. **Action text** (`retro-action-owner`, `retro-no-owner`, `retro-done-no-followup`, `retro-done-followup`):
   the lines `Status:`, `Owner:`, `Due:` and `Follow-up:` appear in this order for each that is written; a card that has a warning is drawn like any other. **A theme with no contributions** (`retro-theme-empty`) is drawn like any other.
4. **An empty column** (`retro-empty-column`): Themes keeps the height of the others and says `No entries written`. **Unsorted** (`retro-no-kind`, `retro-unknown-kind`): the fifth column stands at `x = 20 + 4 × 248 = 1012`,
   dashed, with dashed cards; the caption does not count them. **A status that does not count** (`retro-bad-status`) has no `Status:` line.
5. **Long text** (`retro-long-titles`), **many cards** (`retro-many`): every text wraps at its limit, a card grows with its lines, the columns grow to the tallest, cards stack `8` apart.
6. **A note** (`retro-note`): at `x = 1012`. **The night theme** (`retro-dark`): the same places.

## Open points for the owner

1. **Words in other languages.** `Retrospective`, `Prompts`, `Contributions`, `Themes`, `Actions`, `Unsorted`, `Author:`, `Status:`, `Owner:`, `Due:`, `Follow-up:`, `n entries`, `No entries written`
   and the words of the caption are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open
   point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel names, the Five whys words, the A3 section names, the force-field words, the interrelationship words,
   the PDPC words, the backlog words, the daily board words and the sprint review words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **Links may cross cards or each other.** They are straight lines between facing edges and are not routed. A link between cards in non-adjacent columns passes over the cards between them.
4. **Not in this version:** any anonymity guarantee, safety or mood scoring, voting, time arithmetic from `due`, scheduling retrospectives, several sprints on one page.
