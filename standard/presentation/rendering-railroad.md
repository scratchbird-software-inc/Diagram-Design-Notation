# Rendering: railroad syntax diagrams

**Status: diagram-family chapter 3 of the rendering specification, written for the owner's review.** It is generated from, and
checked against, the reference code (`parseRailroad` in `profiles/src/railroad.ts` and `railroadSyntax`, `railSize` and `railDraw` in
`graph-profiles.ts`) and the conformance cases whose names begin `rr-`. It applies to the profile `railroad.syntax@1`. A rule is a
track read from left to right, built from the rule's syntax text; there is no search, and every size is a fixed formula.

## 1. The input

An element of the view with the role `rr.rule` is a **rule**; its title is the rule's name and its `properties.syntax` is the
syntax text. Every other element that is not a relation is a **note** (section 4). Relations are not drawn.

## 2. The syntax text

```text
alternatives := sequence ('|' sequence)*
sequence     := item*                  (empty means "nothing")
item         := atom ('?' | '*' | '+')?
atom         := 'text' | "text" | name | '(' alternatives ')'
```

- White space between tokens is ignored.
- A **terminal** is text between two single or two double quotes, with no escape; it may not be empty. A **name** is a letter or `_`
  followed by letters, digits, `_` and `-`. The other tokens are `| ? * + ( )`.
- A sequence of one item is that item; a choice of one alternative is that alternative.
- `?` is **optional**, `*` is **zero or more**, `+` is **one or more**; each applies to the one atom before it.

A syntax text with an error draws as an empty sequence, and the error text is shown under the track (section 4). The messages are:
`An unclosed quoted terminal`, `An empty quoted terminal`, `Unexpected character "c"`, `An item is missing at the end`,
`A ( is not closed`, `"t" cannot start an item` and `"t" is not expected here`, where c and t are the character or token.
The empty syntax text is not an error and draws an empty rule.

## 3. The size and the drawing of a construct

A construct has a **width**, and an extent **up** above and **down** below its track line. The text of a box is measured by the label
estimate of `rendering-labels.md`, section 2, not by the font. `pad` is 20.

| Construct | Width | Up | Down |
| --- | --- | --- | --- |
| terminal, rule name | text width at size 12, plus 16 | 12 | 12 |
| sequence of n ≥ 1 items | sum of the widths, plus 14 between items | greatest up | greatest down |
| empty sequence | 14 | 0 | 0 |
| choice | greatest width + 2 pad | up of the first | down of the first, plus for each other branch its up + its down + 12 |
| optional | width + 2 pad | up + 12 | down |
| zero or more | width + 2 pad | up + 12 | down + 12 |
| one or more | width + 2 pad | up | down + 12 |

All lines are drawn in the ink colour `#334155`, width 1.5. A construct drawn at (x, y), y its track line:

- **Terminal**: a rounded box (radius 12) `(x, y − 12, width, 24)` filled `#ecfdf5`, outlined `#047857`, with its text centred at
  `(x + width / 2, y + 4)`, size 12, monospace, colour `#065f46`.
- **Rule name**: a box of the same size filled `#eff6ff`, outlined `#1d4ed8`, the text in the ordinary font, colour `#1e3a8a`.
- **Sequence**: the items from left to right, a line of 14 between neighbours. An empty sequence is a line of 14.
- **Choice**: the branch i is drawn at `x + pad`, on the track line `by`, which for the first is `y` and for each later one is the
  previous one's `by` + the previous branch's down + 12 + this branch's up. Every branch has a line before and after it. A later
  branch is joined to the track by a vertical **rail** at `x + pad / 2` going from the track line down to its own line, and by one at
  `x + width − pad / 2` coming back up; the first branch's lines reach the ends of the choice.
- **Optional, zero or more, one or more** (the item at `x + pad`, with a line of `pad` before it and, after it, up to the right end):
  - optional and zero or more have a **bypass above**: from the track at `x + pad / 2` up to `y − up(item) − 12`, across to
    `x + width − pad / 2`, and down to the track;
  - zero or more and one or more have a **loop below**: from the track at `x + width − pad / 2` down to `y + down(item) + 12`, back
    across to `x + pad / 2`, and up to the track, with a chevron (two lines of 4, forming a `<`) at the middle of the lower line.

## 4. Rules and notes

**The rules**, in the order of the view, are stacked in the frame (the view's content area, 960 wide unless the view gives one):

- `left = frame.x + 24`; the **name column** is as wide as the widest rule name at size 14 (the label estimate) plus 12, at least 80;
  the track starts at `start = left + name column`.
- Rule r has the top `y` (the first at `frame.y + 64`) and the track line `base = y + up + 6`, `up` being that of its construct.
- It draws, in this order: its name at `(left, base + 5)`, size 14, weight 600, colour `#0f172a`; the **entry**, two vertical bars of
  16 at `start` and `start + 5` (width 2) and a line from `start + 5` to `start + 20`; the construct at `start + 20`; the **exit**
  at `end = start + 20 + width`: a line to `end + 15`, and two bars at `end + 15` and `end + 20`; and, for a syntax error, the text
  `syntax error: …` at `(start + 30, base + 26)`, size 11, colour `#b91c1c`.
- Its bounds are `(left, y, end + 20 − left, up + down + 12)`, plus 20 for a syntax error. The next rule's `y` is this `y` + its
  height + 28.

**The notes** stand in a column to the right of the widest rule, at `x = (greatest end + 20, at least start) + 40`, from
`y = frame.y + 64`, each 220 wide and as high as the element's own height (80 when it has none), 20 apart. A note is drawn as its
own glyph when it has one, otherwise as a box filled `#fff7d6` outlined `#d4b84a`.

## 5. Worked examples, recomputed by a test

All come from the conformance cases `rr-*`, tested by `rendering-railroad.test.mjs`. The name column is the minimum 80, so
`start = 24 + 80 = 104` for names up to about 60 wide.

1. **A terminal** (`rr-terminal`, `'+'`): the box is 15.8 + 16 = 31.8 wide (the text is one character of 0.65 × 12 + 8); the track
   line is `64 + 12 + 6 = 82`; the box starts at `x = 124`; the exit ends at `124 + 31.8 + 20 = 175.8`, so the rule's bounds are
   `(24, 64, 151.8, 36)` (36 = 12 + 12 + 12).
2. **A choice** (`rr-choice`, `'+' | '-' | 'none'`): the width is the widest branch, `none` at 55.2, plus 40 = 95.2; the down is
   `12 + (12 + 12 + 12) × 2 = 84`, so the bounds are `(24, 64, 215.2, 108)`; the branches are on the lines 82, 118 and 154.
3. **Two rules** (`rr-two-rules`): the second rule starts at `y = 64 + 96 + 28 = 188`.
4. **A syntax error** (`rr-error`, `'open' (`): the track is an empty line of 14, the bounds are `(24, 64, 134, 32)` and the text
   `syntax error: A ( is not closed` is at `(134, 96)`.
5. **A note** (`rr-note`): the note is at `x = 215.8 + 40 = 255.8`, `y = 64`, 220 × 80.

## Open points for the owner

1. **Names are measured with the estimate, not the font**, so a wide name can run into the track when it is longer than the name
   column's estimate; the column is sized from the same estimate, so only a very different font shows it.
2. **A terminal cannot contain its own quote mark** (there is no escape), so a terminal of `'` must be written with double quotes.
3. **A rule that refers to a name with no rule** is drawn like any other reference; the verifier reports it, the drawing does not.
4. **The chevron on the loop** points left whatever the direction (the loop always runs right to left).
