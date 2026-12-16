# Rendering: daily progress boards

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`dailyBoard` in `graph-profiles.ts`, with the columns, counts and checks in `profiles/src/daily.ts`) and the conformance cases whose
names begin `daily-` (cases 851 to 865). It applies to the profile `daily.board@1`, whose rules are in
`standard/codex/DAILY-RULES.md`. A daily board is a header band with the sprint goal and the day, then three columns of cards, "Work in
progress", "Impediments" and "Updates", with plain lines from impediments to the work they block, and a caption. Everything is placed by
the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `daily.board@1`:

- The view options `projection.options.sprint_goal` and `projection.options.day` are text. A text is trimmed; empty after trimming counts
  as absent.
- An element with the role `object` is an **entry**. Its `x_daily` fields `kind`, `state`, `owner`, `note`, `raised` and `status` are text,
  trimmed, each optional. `kind` counts only when it is `work`, `impediment` or `update`; any other word, and a missing kind, put the entry in
  the column **Unsorted**. `status` counts only on an impediment and only when it is `open` or `resolved`; any other word draws no mark.
- A connector with the role `assoc`, written from one entry to another, is a **link** (section 7). An element with the role `note` is a
  **note** (section 9).

The **columns** are made from the kinds: Work in progress (`work`), Impediments (`impediment`) and Updates (`update`), always, in that
order, each holding its entries in the order written; then, only when some entry has no valid kind, **Unsorted** holding those entries in
the order written.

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

The band is a rounded rectangle at `(20, 64)`, **768** wide (`3 × 240 + 2 × 24`), corner radius 8, 1.5 wide, filled `#eff6ff`, outlined
`#1d4ed8`. The goal is wrapped at size 15 with the limit `768 − 2 × 10 = 748` into `g` lines (the text `No sprint goal written` when there is
none, and then the outline is dashed `4 3`). The height is `10 + 15 + 19 × g + 10`.

"Sprint goal" is drawn at `(30, 64 + 10 + 11)`, size 11, weight 600, opacity 0.7. When a day is written it is drawn at `(778, 64 + 10 + 12)`,
size 13, weight 700, anchored at its end, as written, cut while its estimate at size 13 is more than **300** (remove its last two characters
and add `…`, and repeat). Goal line `j` is drawn at `(30, 64 + 10 + 30 + 19 × j)`, size 15, weight 700 (weight 400 and opacity 0.7 for the
placeholder). The day is never read or computed.

## 4. The columns

The columns' top is `colTop = 64 + (band height) + 20`. Column `i` (counted from 0) is a rounded rectangle at `x = 20 + 264 × i`, **240**
wide, corner radius 8, 1 wide, filled `#f8fafc`, outlined `#cbd5e1` (dashed `4 3` for Unsorted). All columns have the same height:
`colH = 32 + 8 + max(body)`, where the body of a column is the sum of `(card height + 8)` over its cards, or **40** when it has no cards.

- The heading is drawn at `(x + 10, colTop + 21)`, size 13, weight 600.
- The count is drawn at `(x + 230, colTop + 21)`, size 12, opacity 0.8, anchored at its end: `1 entry` or `n entries` (`0 entries`). It is the only
  value the drawing works out for a column.
- An empty column says `No entries written` at `(x + 120, colTop + 40 + 25)`, size 12, opacity 0.7, anchored in the middle.

## 5. A card

A card is a rounded rectangle at `(x + 8, y)`, **224** wide, corner radius 6, 1.5 wide. The first card of a column has `y = colTop + 32 + 8`;
the next is `8` below the bottom of the one before. The fill and the outline depend on the kind:

| Kind | Fill | Outline |
|---|---|---|
| work | `#ffffff` | `#94a3b8` |
| impediment, open or without a status | `#fef2f2` | `#b91c1c` |
| impediment, resolved | `#f0fdf4` | `#15803d` |
| update | `#eff6ff` | `#1d4ed8` |
| no valid kind | `#ffffff`, outline dashed `4 3` | `#94a3b8` |

The title is wrapped at size 14 with the limit `224 − 2 × 10 = 204` (**182** on an impediment, which leaves room for the mark) into `t` lines.
The small lines come next, each wrapped at size 11 with the limit 204, in this order, `k` lines in all:

1. on a work item with a `state`: `State: ` and the text;
2. on an impediment: the status word (`Open` or `Resolved`) and, when `raised` is written, `raised ` and the text, joined by `, ` (`Raised ` with a capital
   when there is no status word); nothing when both are absent;
3. when an owner is written: `Owner: ` and the text;
4. when a note is written: the note.

The height is `max(44, 10 + 18 × t + (4 + 14 × k when k > 0) + 10)`. Title line `j` is drawn at `(x + 18, y + 10 + 14 + 18 × j)`, size 14, weight 600.
Small line `j` is drawn at `(x + 18, y + 10 + 18 × t + 4 + 11 + 14 × j)`, size 11, opacity 0.7. Nothing is read from the owner, the state or the date.

## 6. The impediment mark

An impediment with a status has a mark centred on `(mx, my) = (x + 8 + 224 − 10 − 6, y + 10 + 8)`. **Open** is an ellipse of 12 by 12 at
`(mx − 6, my − 6)`, filled and outlined `#b91c1c`, 1.5 wide. **Resolved** is a tick, the path `M mx−6,my L mx−2,my+4 L mx+6,my−5`, no fill,
`#15803d`, 2 wide. No status, a status on anything but an impediment, and any other word: no mark.

## 7. Links

A link goes from the card of its start to the card of its end, as a straight line 1.5 wide, `#64748b`, between the **facing edges** at the
height of the middle of each card: when the start is further right than the end (its card's `x` is larger), from the start's left edge to the end's
right edge; when it is further left, from the start's right edge to the end's left edge; when both stand in one column, from the middle of the start to
the middle of the end (`x + 112` for both). The line is drawn under the cards. Lines may cross each other and are not routed round cards. A link whose start is
not an impediment or whose end is not a work item (`DDN-DAILY-LINK`) is drawn the same way, dashed `4 3` and `#b91c1c`.

## 8. The caption

The caption is a rounded rectangle at `(20, colTop + colH + 24)`, `estimate(caption, 13) + 16` wide and **28** high, corner radius 6, 1 wide, filled `#f8fafc`,
outlined `#94a3b8`; the text is at `(28, y + 19)`, size 13, weight 600. It reads `n work items, i impediments (o open), u updates`, with
`1 work item`, `1 impediment` and `1 update` for one. Entries with no valid kind are not counted; `o` counts impediments whose status is `open`.

## 9. Notes

A note stands at `x = 20 + 240 × c + 24 × (c − 1) + 24`, where `c` is the number of columns (3, or 4 with Unsorted), `y = 64`, 220 wide and as high as the
note; the next note is 20 below. With three columns that is `x = 812`.

## 10. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 11. What the drawing does not say

The drawing shows what the author wrote. It does not say whether the sprint is on track, does not count days, does not ask for a status from anyone,
does not record who came and does not assign work. The warnings and errors of the rules file (no goal, no kind, a bad status, a bad link, an open impediment with
no date) are diagnostics; the picture is the same with or without them.

## 12. Worked examples, recomputed by a test

All come from the conformance cases `daily-*`, tested by `rendering-daily.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A full board** (`daily-full`): the goal is one line, so the band is `10 + 15 + 19 + 10 = 54` high and the columns start at `colTop = 64 + 54 + 20 = 138`.
   The cards (title one or two lines at size 14): `Saved card form` has title 1 line and two small lines (`State: in progress`, `Owner: Dana`): `10 + 18 + 4 + 28 + 10 = 70`,
   at `y = 138 + 40 = 178`; `Receipt email` has three small lines: `10 + 18 + 4 + 42 + 10 = 84` at `y = 178 + 70 + 8 = 256`; `Refund screen` has one: `10 + 18 + 4 + 14 + 10 = 56` at `y = 348`.
   The tallest body is `70 + 8 + 84 + 8 + 56 + 8 = 234`, so `colH = 32 + 8 + 234 = 274` for all three columns. The first impediment (title wrapped at 182 into two lines,
   two small lines `Open, raised Day 3` and `Owner: Dana`) is `10 + 36 + 4 + 28 + 10 = 88` high at `(292, 178)`; its open mark is centred on `(292 + 208, 178 + 18)`. The resolved one is 56 high at `y = 274`,
   with the tick `M494,292L498,296L506,287`. The caption stands at `y = 138 + 274 + 24 = 436` and reads `3 work items, 2 impediments (1 open), 2 updates`.
2. **Links** (`daily-link`, `daily-bad-link`): the line from `Payment sandbox is down` (left edge `x = 292`) to `Saved card form` (right edge `x = 28 + 224 = 252`) runs from `(292, 178 + 44)`
   to `(252, 178 + 35)`. A link the rules do not allow is the same line, dashed and red.
3. **An empty column** (`daily-empty-column`): the Impediments column keeps the height of the others and says `No entries written`. **No goal** (`daily-no-goal`): the band is dashed and says so.
4. **Unsorted** (`daily-no-kind`, `daily-unknown-kind`): the fourth column stands at `x = 20 + 3 × 264 = 812`, dashed, with dashed cards; the caption does not count them.
5. **Statuses** (`daily-status-on-work`, `daily-bad-status`, `daily-stale`): no mark for a status that does not count; an open impediment with no date shows only `Open`.
6. **Details** (`daily-owners`), **long text** (`daily-long-titles`), **many cards** (`daily-many`): every text wraps at its limit, a card grows with its lines, the columns grow to the tallest, cards stack `8` apart.
7. **A note** (`daily-note`): at `x = 812`. **The night theme** (`daily-dark`): the same places.

## Open points for the owner

1. **Words in other languages.** `Sprint goal`, `Work in progress`, `Impediments`, `Updates`, `Unsorted`, `State:`, `Owner:`, `Open`, `Resolved`, `raised`, `n entries`, `No sprint goal written`, `No entries written`
   and the words of the caption are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open
   point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel names, the Five whys words, the A3 section names, the force-field words, the interrelationship words,
   the PDPC words and the backlog words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **Links may cross cards or each other.** They are straight lines between facing edges and are not routed. A link between cards in non-adjacent columns passes over the cards between them.
4. **Not in this version:** a mandatory three-question format, attendance assessment, burndown or velocity, time arithmetic from `day` or `raised`, assignment of work, several sprints on one page.
