# Rendering: sprint review sheets

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`reviewSheet` in `graph-profiles.ts`, with the columns, counts and checks in `profiles/src/review.ts`) and the conformance cases whose
names begin `review-` (cases 866 to 880). It applies to the profile `review.sheet@1`, whose rules are in
`standard/codex/REVIEW-RULES.md`. A review sheet is a header band with the sprint goal and the sprint label, then four columns of cards,
"Evidence", "Outcomes", "Feedback" and "Proposed backlog changes", with plain lines from evidence to outcomes and from feedback to
changes, and a caption. Everything is placed by the arithmetic below. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2.

## 1. The input

In a view of `review.sheet@1`:

- The view options `projection.options.sprint_goal` and `projection.options.sprint` are text. A text is trimmed; empty after trimming
  counts as absent.
- An element with the role `object` is an **entry**. Its `x_review` fields `kind`, `note`, `source` and `status` are text, trimmed, each
  optional. `kind` counts only when it is `evidence`, `outcome`, `feedback` or `change`; any other word, and a missing kind, put the entry in
  the column **Unsorted**. `source` counts only on evidence and feedback. `status` counts only on a change and only when it is `proposed`,
  `accepted` or `declined`; any other word is not drawn.
- A connector with the role `assoc`, written from one entry to another, is a **link** (section 6). An element with the role `note` is a
  **note** (section 8).

The **columns** are made from the kinds: Evidence (`evidence`), Outcomes (`outcome`), Feedback (`feedback`) and Proposed backlog changes
(`change`), always, in that order, each holding its entries in the order written; then, only when some entry has no valid kind,
**Unsorted** holding those entries in the order written.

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

The band is a rounded rectangle at `(20, 64)`, **968** wide (`4 × 224 + 3 × 24`), corner radius 8, 1.5 wide, filled `#eff6ff`, outlined
`#1d4ed8`. The goal is wrapped at size 15 with the limit `968 − 2 × 10 = 948` into `g` lines (the text `No sprint goal written` when there is
none, and then the outline is dashed `4 3`). The height is `10 + 15 + 19 × g + 10`. The band keeps this width when the column Unsorted is drawn.

"Sprint goal" is drawn at `(30, 64 + 10 + 11)`, size 11, weight 600, opacity 0.7. When a sprint label is written it is drawn at `(978, 64 + 10 + 12)`,
size 13, weight 700, anchored at its end, as written, cut while its estimate at size 13 is more than **300** (remove its last two characters
and add `…`, and repeat). Goal line `j` is drawn at `(30, 64 + 10 + 30 + 19 × j)`, size 15, weight 700 (weight 400 and opacity 0.7 for the
placeholder). The label is never read or computed.

## 4. The columns

The columns' top is `colTop = 64 + (band height) + 20`. Column `i` (counted from 0) is a rounded rectangle at `x = 20 + 248 × i`, **224**
wide, corner radius 8, 1 wide, filled `#f8fafc`, outlined `#cbd5e1` (dashed `4 3` for Unsorted). All columns have the same height:
`colH = 46 + 8 + max(body)`, where the body of a column is the sum of `(card height + 8)` over its cards, or **40** when it has no cards.

- The heading is drawn at `(x + 10, colTop + 21)`, size 13, weight 600.
- The count is drawn on its own line at `(x + 10, colTop + 39)`, size 12, opacity 0.8: `1 entry` or `n entries` (`0 entries`). It is the only
  value the drawing works out for a column. It stands under the heading, not beside it, because "Proposed backlog changes" fills the width of the column.
- An empty column says `No entries written` at `(x + 112, colTop + 46 + 8 + 25)`, size 12, opacity 0.7, anchored in the middle.

## 5. A card

A card is a rounded rectangle at `(x + 8, y)`, **208** wide, corner radius 6, 1.5 wide. The first card of a column has `y = colTop + 46 + 8`;
the next is `8` below the bottom of the one before. The fill and the outline depend on the kind:

| Kind | Fill | Outline |
|---|---|---|
| evidence | `#ffffff` | `#94a3b8` |
| outcome | `#eff6ff` | `#1d4ed8` |
| feedback | `#fffbeb` | `#b45309` |
| change, accepted | `#f0fdf4` | `#15803d` |
| change, declined | `#f8fafc` | `#64748b` |
| change, proposed or without a status | `#faf5ff` | `#7e22ce` |
| no valid kind | `#ffffff`, outline dashed `4 3` | `#94a3b8` |

The colours are only a help to the eye: the status is also written on the card. No card carries a mark, a tick or a badge, and no colour
says that anything is done or accepted as a whole.

The title is wrapped at size 14 with the limit `208 − 2 × 10 = 188` into `t` lines. The small lines come next, each wrapped at size 11 with
the limit 188, in this order, `k` lines in all:

1. on evidence and feedback with a `source`: `Source: ` and the text;
2. on a change with a valid status: `Status: ` and the word;
3. when a note is written: the note.

The height is `max(44, 10 + 18 × t + (4 + 14 × k when k > 0) + 10)`. Title line `j` is drawn at `(x + 18, y + 10 + 14 + 18 × j)`, size 14, weight 600.
Small line `j` is drawn at `(x + 18, y + 10 + 18 × t + 4 + 11 + 14 × j)`, size 11, opacity 0.7. Nothing is read from the source or the note.

## 6. Links

A link goes from the card of its start to the card of its end, as a straight line 1.5 wide, `#64748b`, between the **facing edges** at the
height of the middle of each card: when the start is further right than the end (its card's `x` is larger), from the start's left edge to the end's
right edge; when it is further left, from the start's right edge to the end's left edge; when both stand in one column, from the middle of the start to
the middle of the end (`x + 104` for both). The line is drawn under the cards. Lines may cross each other and are not routed round cards. The
pairs allowed are evidence to outcome and feedback to change. A link between any other pair (`DDN-REVIEW-LINK`) is drawn the same way, dashed `4 3` and `#b91c1c`.

## 7. The caption

The caption is a rounded rectangle at `(20, colTop + colH + 24)`, `estimate(caption, 13) + 16` wide and **28** high, corner radius 6, 1 wide, filled `#f8fafc`,
outlined `#94a3b8`; the text is at `(28, y + 19)`, size 13, weight 600. It reads `n evidence, o outcomes, f feedback, c proposed changes`, with
`1 outcome` and `1 proposed change` for one (`evidence` and `feedback` never change). Entries with no valid kind are not counted; every change counts, whatever its status.

## 8. Notes

A note stands at `x = 20 + 224 × c + 24 × (c − 1) + 24`, where `c` is the number of columns (4, or 5 with Unsorted), `y = 64`, 220 wide and as high as the
note; the next note is 20 below. With four columns that is `x = 1012`.

## 9. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 10. What the drawing does not say

The drawing shows what the author wrote. It does not say that the review took place, does not say that the increment is accepted or that the goal was met,
does not record who came and does not change a backlog. The warnings and errors of the rules file (no goal, no kind, a bad status, a bad link, an outcome with no
evidence) are diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `review-*`, tested by `rendering-review.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A full review** (`review-full`): the goal is one line, so the band is `10 + 15 + 19 + 10 = 54` high and the columns start at `colTop = 64 + 54 + 20 = 138`.
   The cards (title one or two lines at size 14): `Saved card paid in the demo` has title 2 lines and one small line (`Source: Live demo`): `10 + 36 + 4 + 14 + 10 = 74`,
   at `(28, 138 + 54 = 192)`; `Test report for the receipt email` is 74 high at `y = 192 + 74 + 8 = 274`. In Outcomes, `A saved card can pay for an order` has 2 title lines and a note wrapped
   into two lines: `10 + 36 + 4 + 28 + 10 = 88` at `(276, 192)`, and `Receipt email is sent after payment` is `10 + 36 + 10 = 56` at `y = 288`.
   Proposed backlog changes holds three cards, 74, 88 and 74 high (`Status: accepted`; `Status: proposed` and the note `Needs sizing`; `Status: declined`), so its body is
   `74 + 8 + 88 + 8 + 74 + 8 = 260` and `colH = 46 + 8 + 260 = 314` for all four columns. The caption stands at `y = 138 + 314 + 24 = 476` and reads
   `2 evidence, 2 outcomes, 2 feedback, 3 proposed changes`. The sprint label `Sprint 7` is drawn at `(978, 86)`.
2. **Links** (`review-full`, `review-link`, `review-bad-link`): the line from `Saved card paid in the demo` (right edge `x = 28 + 208 = 236`) to `A saved card can pay for an order`
   (left edge `x = 276`) runs from `(236, 192 + 37)` to `(276, 192 + 44)`. A link the rules do not allow is the same kind of line, dashed and red.
3. **An empty column** (`review-empty-column`): the Feedback column keeps the height of the others and says `No entries written`. **No goal** (`review-no-goal`): the band is dashed and says so.
4. **Unsorted** (`review-no-kind`, `review-unknown-kind`): the fifth column stands at `x = 20 + 4 × 248 = 1012`, dashed, with dashed cards; the caption does not count them.
5. **Statuses** (`review-status-on-feedback`, `review-bad-status`): no `Status:` line for a status that does not count. **Evidence** (`review-no-evidence`): an outcome with no evidence is drawn like any other.
6. **Details** (`review-sources`), **long text** (`review-long-titles`), **many cards** (`review-many`): every text wraps at its limit, a card grows with its lines, the columns grow to the tallest, cards stack `8` apart.
7. **A note** (`review-note`): at `x = 1012`. **The night theme** (`review-dark`): the same places.

## Open points for the owner

1. **Words in other languages.** `Sprint goal`, `Evidence`, `Outcomes`, `Feedback`, `Proposed backlog changes`, `Unsorted`, `Source:`, `Status:`, `n entries`, `No sprint goal written`, `No entries written`
   and the words of the caption are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open
   point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel names, the Five whys words, the A3 section names, the force-field words, the interrelationship words,
   the PDPC words, the backlog words and the daily board words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **Links may cross cards or each other.** They are straight lines between facing edges and are not routed. A link between cards in non-adjacent columns passes over the cards between them.
4. **Not in this version:** marking the review completed or the increment accepted, a goal-met judgement, attendance, scoring, time arithmetic, several sprints on one page, automatic updates to the backlog profile.
