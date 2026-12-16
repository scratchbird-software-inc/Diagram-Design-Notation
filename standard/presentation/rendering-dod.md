# Rendering: Definition of Done sheets

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`dodSheet` in `graph-profiles.ts`, with the columns, counts and checks in `profiles/src/dod.ts`) and the conformance cases whose
names begin `dod-` (cases 897 to 913). It applies to the profile `dod.sheet@1`, whose rules are in
`standard/codex/DOD-RULES.md`. A Definition of Done sheet is a header band with the version and the increment label, then three columns of cards,
"Scope", "Criteria" and "Evidence", with plain lines from evidence and from scope items to the criteria, the author's own tick or open box on a criterion, and a caption.
Everything is placed by the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `dod.sheet@1`:

- The view options `projection.options.version` and `projection.options.increment` are text. A text is trimmed; empty after trimming counts as absent. There is no other option.
- An element with the role `object` is an **entry**. Its `x_dod` fields `kind`, `note`, `checked` and `source` are text, trimmed, each optional. `kind` counts only when it is
  `scope`, `criterion` or `evidence`; any other word, and a missing kind, put the entry in the column **Unsorted**. `checked` counts only on a criterion and only when it is `yes` or `no`;
  any other word is not drawn. `source` counts only on an evidence item.
- A connector with the role `assoc`, written from one entry to another, is a **link** (section 6). An element with the role `note` is a **note** (section 8).

The **columns** are made from the kinds: Scope (`scope`), Criteria (`criterion`) and Evidence (`evidence`), always, in that order, each holding its entries in the order written;
then, only when some entry has no valid kind, **Unsorted** holding those entries in the order written.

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

The band is a rounded rectangle at `(20, 64)`, **720** wide (`3 × 224 + 2 × 24`) and **40** high, corner radius 8, 1.5 wide, filled `#eff6ff`,
outlined `#1d4ed8`, never dashed: nothing in it is required. The band keeps this size when the column Unsorted is drawn.

The words `Definition of Done` are drawn at `(30, 64 + 25)`, size 15, weight 700; when a version is written they are followed, in the same text, by `: ` and the version as written
(`Definition of Done: 3.2`). The text is cut while its estimate at size 15 is more than **380** (remove its last two characters and add `…`, and repeat). When an increment label is
written it is drawn at `(730, 64 + 25)`, size 13, weight 700, anchored at its end, as written, cut the same way while its estimate at size 13 is more than **260**. Neither is ever read or computed.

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
| scope | `#faf5ff` | `#7e22ce` |
| criterion | `#ffffff` | `#94a3b8` |
| evidence | `#eff6ff` | `#1d4ed8` |
| no valid kind | `#ffffff`, outline dashed `4 3` | `#94a3b8` |

The colours are only a help to the eye. A criterion card is the same colour whatever the author wrote in `checked`, and no colour says that anything was verified or achieved.

**The author's mark.** A criterion with a valid `checked` carries a **box** 14 by 14 at `(x + 8 + 208 − 10 − 14, y + 10)` = `(x + 192, y + 10)`: a plain rectangle, filled `#ffffff`, outlined `#1e293b`, 1.5 wide.
For `yes` a **tick** is drawn over it: the path `M mx+3,my+7 L mx+6,my+10 L mx+11,my+4` (with `(mx, my)` the top left of the box), no fill, `#1e293b`, 2 wide. For `no` the box stays open. With no `checked` there is no mark.
The mark is the author's own claim; it is not read from anywhere and is never checked against the evidence.

The title is wrapped at size 14 with the limit `208 − 2 × 10 = 188` into `t` lines; on a criterion with a mark the limit is `188 − 22 = 166`, to leave room for the box. The small lines come next, each wrapped at size 11 with
the limit 188, in this order, `k` lines in all:

1. on an evidence item with a `source`: `Source: ` and the text, as written;
2. when a note is written: the note.

The height is `max(44, 10 + 18 × t + (4 + 14 × k when k > 0) + 10)`. Title line `j` is drawn at `(x + 18, y + 10 + 14 + 18 × j)`, size 14, weight 600.
Small line `j` is drawn at `(x + 18, y + 10 + 18 × t + 4 + 11 + 14 × j)`, size 11, opacity 0.7. Nothing is read from the source text: it is not followed and not checked.

## 6. Links

A link goes from the card of its start to the card of its end, as a straight line 1.5 wide, `#64748b`, between the **facing edges** at the
height of the middle of each card: when the start is further right than the end (its card's `x` is larger), from the start's left edge to the end's
right edge; when it is further left, from the start's right edge to the end's left edge; when both stand in one column, from the middle of the start to
the middle of the end (`x + 104` for both). The line is drawn under the cards. Lines may cross each other and are not routed round cards. The
pairs allowed are evidence to criterion and scope to criterion. A link between any other pair, or in the other direction
(`DDN-DOD-LINK`), is drawn the same way, dashed `4 3` and `#b91c1c`.

## 7. The caption

The caption is a rounded rectangle at `(20, colTop + colH + 24)`, `estimate(caption, 13) + 16` wide and **28** high, corner radius 6, 1 wide, filled `#f8fafc`,
outlined `#94a3b8`; the text is at `(28, y + 19)`, size 13, weight 600. It reads `s scope items, c criteria (k checked), e evidence`, with
`1 scope item` and `1 criterion` for one (`evidence` never changes). `k` is the number of criteria whose written `checked` is `yes`. Entries with no valid kind are not counted.

## 8. Notes

A note stands at `x = 20 + 224 × c + 24 × (c − 1) + 24`, where `c` is the number of columns (3, or 4 with Unsorted), `y = 64`, 220 wide and as high as the
note; the next note is 20 below. With three columns that is `x = 764`.

## 9. Colours and themes

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 10. What the drawing does not say

The drawing shows what the author wrote. A tick is the author's claim: it is not independent verification, and the sheet never says that a criterion passed, that the evidence is enough,
or that the increment is done. There is no percentage, no pass or fail and no done flag. The warnings and errors of the rules file (no version, no kind, a bad checked word, a bad link,
a criterion checked with no evidence, no criteria) are diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `dod-*`, tested by `rendering-dod.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **A full sheet** (`dod-full`): the band is `40` high, so the columns start at `colTop = 64 + 40 + 20 = 124` and their first cards at `124 + 54 = 178`. The header says `Definition of Done: 3.2` at `(30, 89)` and `Release 12` at `(730, 89)`.
   In Scope, `Express checkout` is one line (`10 + 18 + 10 = 38`, raised to the minimum **44**) at `(28, 178)`; `Refund by email` with its note is `10 + 18 + 4 + 14 + 10 = 56` at `y = 178 + 44 + 8 = 230`.
   In Criteria, `Automated tests pass` carries a mark, so its limit is 166 and it wraps into 2 lines (`Automated tests`, `pass`): `10 + 36 + 10 = 56` at `(276, 178)`; its box is at `(460, 188)` and its tick is `M463,195L466,198L471,192`.
   `A second person reviewed the change` has 3 lines: `10 + 54 + 10 = 74` at `y = 178 + 56 + 8 = 242`; `Help pages are updated` (checked `no`: an open box, no tick) is 2 lines, `56`, at `y = 324`; `Checked with a screen reader` has no mark and is 2 lines, `56`, at `y = 388`.
   In Evidence, `Test run 482 passed` is 1 title line and the 2 lines of `Source: build server, run 482` (`Source: build server, run` and `482`): `10 + 18 + 4 + 28 + 10 = 70` at `(524, 178)`; `Review comments resolved` is 2 title lines and one source line: `10 + 36 + 4 + 14 + 10 = 74` at `y = 256`.
   The body of Criteria is `56 + 8 + 74 + 8 + 56 + 8 + 56 + 8 = 274`, the largest, so `colH = 46 + 8 + 274 = 328` for all three columns. The caption stands at `y = 124 + 328 + 24 = 476` and reads `2 scope items, 4 criteria (2 checked), 2 evidence`.
2. **Links** (`dod-full`, `dod-bad-link`): the line from `Express checkout` (right edge `x = 28 + 208 = 236`, middle `178 + 22 = 200`) to `Automated tests pass` (left edge `276`, middle `178 + 28 = 206`) runs from `(236, 200)` to `(276, 206)`;
   the line from the evidence `Test run 482 passed` (left edge `524`, middle `178 + 35 = 213`) to the same criterion (right edge `484`) runs from `(524, 213)` to `(484, 206)`. A link the rules do not allow, such as a criterion to its evidence, is the same kind of line, dashed and red.
3. **The author's mark** (`dod-checked-evidence`, `dod-checked-no-evidence`, `dod-unchecked`, `dod-bad-checked`): `yes` is a ticked box, `no` an open box, nothing written is no box; a `checked` that is not `yes` or `no`, or that stands on something that is not a criterion, draws no mark. A criterion checked with no evidence (a warning) is drawn like any other.
4. **No version** (`dod-no-version`): the band says only `Definition of Done`. **No criteria** (`dod-no-criteria`) and **an empty column** (`dod-empty-column`): the column keeps the height of the others and says `No entries written`. **Unsorted** (`dod-no-kind`, `dod-unknown-kind`): the fourth column stands at `x = 20 + 3 × 248 = 764`,
   dashed, with dashed cards; the caption does not count them.
5. **Source as written** (`dod-source`): `Source: https://builds.example.com/run/482` is wrapped at the limit like any text and is never followed. **Long text** (`dod-long-titles`), **many cards** (`dod-many`): every text wraps at its limit (a criterion with a mark at 166), a card grows with its lines, the columns grow to the tallest, cards stack `8` apart.
   In `dod-long-titles` the criterion `Every change that touches payment has been read by a second person who did not write it` has 5 title lines and 2 note lines: `10 + 90 + 4 + 28 + 10 = 142`.
6. **A note** (`dod-note`): at `x = 764`. **The night theme** (`dod-dark`): the same places.

## Open points for the owner

1. **Words in other languages.** `Definition of Done`, `Scope`, `Criteria`, `Evidence`, `Unsorted`, `Source:`, `n entries`, `No entries written`
   and the words of the caption are fixed English words in the drawing. A reader's language is not yet applied to them; DDN has no general way to translate words drawn inside a picture (the same open
   point as for the SIPOC headings, the PDCA stage titles, the DMAIC phase names, the Eight Disciplines panel names, the Five whys words, the A3 section names, the force-field words, the interrelationship words,
   the PDPC words, the backlog words, the daily board words, the sprint review words and the retrospective words).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **Links may cross cards or each other.** They are straight lines between facing edges and are not routed. A link between cards in non-adjacent columns passes over the cards between them.
4. **Not in this version:** independent verification, a done or release verdict, percentages, versioned differences between Definition of Done versions, several increments on one page, enforcement.
