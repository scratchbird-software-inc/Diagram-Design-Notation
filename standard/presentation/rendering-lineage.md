# Rendering: Dataset lineage

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`lineageDecorate` in `graph-profiles.ts`, the lineage lines of `decorateEdge` and `edgeLabel` in `graph-common.ts`, and
`lineage.ts` for the checks) and the conformance cases whose names begin `lineage-` (cases 664 to 676). It applies to the
profile `lineage.dataset@1`, whose rules are in `standard/codex/LINEAGE-RULES.md`. A lineage picture is the datasets as boxes in
ranks from left to right, and an arrow from each upstream dataset to the dataset derived from it. It borrows most of its drawing
from the shared graph chapters and says here only what is particular to lineage. Nothing in it is guessed: every arrow is a link
the author wrote.

## 1. The input

In a view of `lineage.dataset@1`:

- An element with the role `dataset` is a **dataset**. It may set `x_lineage.kind` (`source`, `derived` or `output`; `derived` when
  absent or anything else), `x_lineage.version` and `x_lineage.owner` (text).
- A connector with the role `derives` between two datasets is a **link**. It runs from the first endpoint, the upstream (original)
  dataset, to the second, the dataset derived from it. It may set `x_lineage.transform`, `x_lineage.source`, `x_lineage.extracted`
  (text) and `x_lineage.confidence` (`declared`, `observed` or `inferred`; anything else, or nothing, is a link with **no
  confidence**).
- An element with the role `note` is a note, placed by the layout like a dataset with no links.

Coordinates below are in the frame the reference code draws in before the view places the whole picture: the first box of the first
rank has its top left at (32, 64) when nothing is above or to its left. (The scene lists every item shifted together by its
`transform`; the numbers here are the numbers of the primitives, so a program reads them the same way.) Text is counted with the label
estimate of `rendering-labels.md`, section 2: for a string at size s, `estimate(text, s)` is the sum of a factor per character
(0.65 for most, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, 1.0 outside Latin) times s, plus 8.

## 2. The datasets and the ranks

A dataset is the standard card of `rendering-card.md` for the role `dataset` (its icon, the words LOGICAL DATASET, its title), at the
size that chapter gives it; nothing about the card is changed.

The boxes are placed by the shared **layered** layout of `rendering-layout.md`, section 6, flowing to the right, with one setting
different from the other graph profiles: the profile's default `layout.gap` is **200** (88 elsewhere), so that an arrow has room
for its captions. As that section says, the rank of a dataset is the length of the longest path to it from a dataset with nothing
derived into it, so the sources stand in the first rank and what is derived from them in the ranks after; the datasets of a loop
(`DDN-LINEAGE-CYCLE`) stay together in one rank; a dataset with no links at all stands in the first rank; and the rank is `W + 200`
wide where W is the widest box. Between two ranks, along the flow, the boxes are therefore `200` apart.

## 3. The markers and the small text of a dataset

A **source** and an **output** each carry a marker drawn after the card: a pill straddling the top edge of the box, at the right. Let
the box be (x, y, w, h) and `pw = estimate(kind, 10)` for the word `source` or `output`. The pill is the rounded rectangle
`(x + w − 20 − pw, y − 8, pw, 16)` with corner radius 8, filled `#dcfce7` and outlined `#15803d` for a source, filled `#ede9fe` and
outlined `#6d28d9` for an output, outline width 1, and the word at `(x + w − 20 − pw / 2, y + 4)`, size 10, weight 600, anchored at its
middle. A `derived` dataset has no marker. (Colour is never the only sign: the pill says the word.)

When the dataset has a `version` or an `owner`, **one line of small text** is drawn under the box at `(x + 4, y + h + 13)`, size 10,
muted (the text colour at opacity 0.7): `version V`, `owner O`, or `version V · owner O` when both are set (` · ` is a space, U+00B7
and a space).

## 4. The arrows

An arrow is drawn by the shared connector drawing (`rendering-planner.md`, `rendering-route-geometry.md`) from the upstream box to
the downstream box, as every `derives` connector is: width 2.5, in the colour of the relation (`#86415D`), with a filled triangle
head at the downstream end. What lineage adds is the line and the captions.

**The line, by confidence.**

| Confidence | Line | `stroke-dasharray` |
| --- | --- | --- |
| `observed` | solid | none |
| `declared` | dashed | `6 4` |
| `inferred` | dotted | `2 3` |
| none (or not one of the three) | the dash-and-dot line of the relation, which is none of the three | `10 4 2 4 2 4` |

An author's own `stroke.dash` still wins, as for any connector.

**The captions.** The caption of an arrow is its `x_lineage.transform`; when there is none, the connector's own title or name, as
for any connector (`rendering-labels.md`, section 1). Under it comes a second, smaller block when the link has an `extracted` day
and/or a `source`: the day, then the source, joined by ` · ` (only the one that is set, when only one is). The two blocks are one
label box, placed by the rules of `rendering-labels.md`, section 4: the lines of the caption are wrapped as usual at size 12, the
lines of the small block at size 10; the box is as wide as the widest line **counted at size 12** and as high as one line plus 15
for each further line, counting the lines of both blocks (so `estimate(line, 12)` for each, and `20 + 15 (n − 1)` for n lines).
Line i of the caption is written at `(x, y0 + 15 i)`, size 12, in the view's text colour; line j of the small block is written at
`(x, y0 + 15 (c + j))`, size 10, in the same text colour, where c is the number of caption lines and `(x, y0)` is where the first line of
the label is written. The day is shown as written, so a day that is not real (`DDN-LINEAGE-DATE`) is still drawn.

## 5. The key

When there is at least one dataset and one link, the picture ends with a **key**, one item targeting the view. Let `bottom` be the
lowest of the bottoms of the dataset boxes and of the bounds of the arrows (as the scene lists them), and `left` the left of the
leftmost dataset; `top = bottom + 24`. The key holds, in order:

1. the word `Confidence:` at `(left, top + 14)`, size 11, weight 600;
2. then for each style (`observed`, `declared`, `inferred`, and `not stated` only when some link has no confidence): a sample line
   from `(x, top + 10)` to `(x + 36, top + 10)`, width 2.5, in the colour of the arrows, with the dash of the table in section 4
   (none for observed), and the name at `(x + 42, top + 14)`, size 11. The first `x` is `left + estimate("Confidence:", 11) + 12`;
   after each style, `x` grows by `42 + estimate(name, 11) + 14`.

The bounds of the key are `(left, top, x − left, 24)` with the final `x`.

## 6. Colour and the scene

All text takes the colours given above (the card's own text follows the view's text colour); the markers and the sample lines are
shapes, and under a dark theme the fills and strokes follow the theme (`vision-aids.md`, "Dark themes on drawn surfaces") while
nothing moves (case 676). The scene lists, in order, the arrows, the boxes (each with its marker and small text) and the key.

## 7. Worked examples, recomputed by a test

All come from the conformance cases `lineage-*`, tested by `rendering-lineage.test.mjs`, which recomputes the numbers below from
this chapter and the scene, not from the code.

1. **A chain** (`lineage-chain`): *Orders export* (source, version 2026-03, owner Sales operations) to *Clean orders* to *Monthly
   report* (output, owner Finance), with both links observed. Every box is 248 wide, so a rank is `248 + 200 = 448` wide: the boxes
   are at x = 32, 480 and 928, all in one row at y = 64. The marker of the source: `pw = estimate("source", 10) = 6 × 0.65 × 10 + 8 =
   47`; the pill is `(32 + 248 − 20 − 47, 64 − 8, 47, 16) = (213, 56, 47, 16)`, the word at `(236.5, 68)`. The marker of the output
   is also 47 wide (`output` has six letters of factor 0.65): `(1109, 56, 47, 16)`. The small text of the source is at
   `(36, 149)`: `version 2026-03 · owner Sales operations`; that of the report at `(932, 149)`: `owner Finance`. Both arrows are solid.
   The lowest bottom is the boxes' (136), so the key is at `top = 160`: `Confidence:` at (32, 174), `estimate("Confidence:", 11) = 81.15`, so
   the first sample starts at `x = 32 + 81.15 + 12 = 125.15`; the next at `125.15 + 42 + 65.2 + 14 = 246.35`, then `364.8`.
2. **A diamond** (`lineage-diamond`): *Orders export* and *Web visits* are both sources, in rank 0 (x = 32, one above the other);
   *Orders with visits*, with a declared (dashed) and an inferred (dotted) link into it, is in rank 1 (x = 480); the report in
   rank 2 (x = 928).
3. **Each confidence** (`lineage-observed`, `lineage-declared`, `lineage-inferred`): the same two datasets and one link; the line is
   solid, `6 4` and `2 3`.
4. **A link with a transform, a day and a source** (`lineage-detail`): the caption `Remove test orders` and, under it,
   `2026-03-01 · Nightly job log` at size 10 in the same label box: two lines, so the box is `20 + 15 = 35` high and as wide as the
   longer line at size 12, `estimate("2026-03-01 · Nightly job log", 12) = 205.4`; the second line is 15 below the first.
5. **A source and a day with no transform** (`lineage-source-only`): only the small line.
6. **No transform: the connector's title** (`lineage-title-fallback`): the caption is `copied nightly`.
7. **No confidence** (`lineage-no-confidence`): that arrow has the line `10 4 2 4 2 4`, and the key has a fourth entry, `not stated`.
8. **A cycle** (`lineage-cycle`): the three datasets are in one rank, one under another.
9. **A day that is not real** (`lineage-error-date`): drawn as written, under its caption.
10. **A dataset with no links** (`lineage-orphan`): in the first rank with the sources, above them.
11. **Night** (`lineage-dark`): the bounds are those of `lineage-chain`; fills and text follow the theme.

## Open points for the owner

1. **Two captions in one box.** The day and the source are a smaller second block in the same label box as the transform, so that
   the label placement keeps them together and clear of the boxes. Say if they should be drawn differently.
2. **A long arrow across ranks** may pass behind a box that stands between; the shared router avoids boxes where it can, and does not
   promise more.
3. **Not in this version:** column-level lineage, job and run lineage, provenance graphs, import, inference and freshness.
