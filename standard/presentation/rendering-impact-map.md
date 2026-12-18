# Rendering: impact maps

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`impactMap` in `graph-profiles.ts`, with the kinds, the checks and the tree in `profiles/src/impact.ts`) and the conformance cases whose names
begin `impact-` (cases 1030 to 1048). It applies to the profile `impact.map@1`, whose rules are in `standard/codex/IMPACT-RULES.md`. An impact map
is one goal at the top and, one row for each step down, the actors who can help or hinder it (who), under each actor the impacts, the changes in
behaviour the author intends in that actor (how), and under each impact the deliverables the author plans to support that change (what). It records the
author's intent. The places across the page are those of the tree layout of `rendering-layout.md` (section 5); the rows are stacked, and the words Goal,
Who, How and What are set in the margin, by the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a card grows to hold its text and never hides any.

## 1. The input

In a view of `impact.map@1`:

- An element with the role `object` is a **node**. Its `x_impact.kind` is `goal`, `actor`, `impact` or `deliverable`; a node with no kind, or with any other word, is
  **plain**: it has no kind name. A node may set `x_impact.owner`, `x_impact.note`, `x_impact.measure`, `x_impact.status` and `x_impact.evidence` (all text, trimmed); every one
  that is written is drawn, whatever the kind of the node (section 4).
- A connector with the relation role `assoc` between two nodes is a **link**, written from the parent to the child. A link to something that is not a node is ignored. A link
  repeated between the same two nodes in the same direction counts once.
- An element with the role `note` is a **note** (section 7). There are no view options.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. After the drawing,
the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the view and is not
repeated here (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The tree

The **allowed parent** of each kind is: goal, none; actor, a goal; impact, an actor; deliverable, an impact. The **tree parent** of a node of a known kind is worked out for the
nodes in the order written: it is the first node linked to it (in the order the links are written) whose kind is allowed and whose own chain of tree parents does not lead back
to the node. A node with no tree parent is a **root**. A node of no known kind has no tree parent. The **tree links** are the links from a tree parent to its child. Any other
link (a wrong kind of parent, a second parent, or a link that would close a circle) is an **error link** (section 6). The **depth** of a node is its number of tree parents in a
chain: 0 for a root.

The checks that report these shapes are in the rules file; the drawing is the same whether or not a warning or an error is reported.

## 4. A card

The padding is **10**. Each kind has a title size and line height, a smallest height, a font weight and colours:

| Kind | Title size / line | Smallest height | Weight | Fill | Outline (width) |
|---|---|---|---|---|---|
| goal | 15 / 19 | 56 | 700 | `#eff6ff` | `#1d4ed8` (2.5) |
| actor | 14 / 18 | 52 | 600 | `#f5f3ff` | `#6d28d9` (1.5) |
| impact | 14 / 18 | 52 | 600 | `#f0fdfa` | `#0f766e` (1.5) |
| deliverable | 14 / 18 | 52 | 600 | `#fffbeb` | `#b45309` (1.5) |
| plain | 14 / 18 | 52 | 600 | `#ffffff` | `#64748b` (1.5) |

The **detail texts**, in this order, are: `Owner: ` and the owner; `Measure: ` and the measure; `Status: ` and the status; `Evidence: ` and the evidence text; the note. Only the ones
that are written are present, on any kind of node.

The **width** is 232, or, when one word of the title (at its title size) or of a detail text (at size 11) has an estimate wider than the space inside the card, the largest of
those estimates **rounded up to a whole number, plus 20**: a word is never split, so the card is made wide enough. The limit for text is `width − 2 × 10`. The title is wrapped at its
size into `t` lines; the detail texts are wrapped at size 11 and the lines of all of them are counted together as `d` lines (line height 14). The **head** is a line of 16 present when
the node has a kind (it holds the kind name). The height is `max(smallest height, 10 + (18 when there is a head) + line × t + (4 + 14 × d when d > 0) + 10)`.

**Drawing a card.** A rounded rectangle, corner radius 8, with the fill and the solid outline of its kind. The text is drawn from the top down, the cursor `c` starting at `y + 10`:

- the kind name (`Goal`, `Actor`, `Impact`, `Deliverable`) at `(x + 10, c + 11)`, size 11, weight 600, opacity 0.75; then `c = c + 18`;
- title line `j` at `(x + 10, c + size + line × j)`, colour `#1e293b`, in the weight of the table; then `c = c + line × t`;
- detail line `j` at `(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7.

A deliverable therefore shows its `Status:` line and, when given, its `Evidence:` lines underneath, in the words the author wrote. **Nothing in a card says that an impact was realised**, and no
mark is drawn for a shipped deliverable: its status is text.

## 5. The rows, the places and the margin

- **Across.** The tree layout of `rendering-layout.md` (section 5) is applied to the cards with direction down, a cell as wide as the widest card (`cell`), and a gap of 24, over the tree
  links in the order the links are written: the roots in the order written; in a postorder walk a leaf takes the next whole number 0, 1, 2, … (continuing from one root's map to the next), and a
  parent takes the mean of its first and last child's number. A card's left edge is `x = frame.x + 32 + 56 + number × (cell + 24) + (cell − width) / 2`; the 56 is the **margin** that holds the words.
- **Down.** Row `r` holds the cards of depth `r`. The top of row 0 is `y = frame.y + 64`; the top of row `r` is the top of row `r − 1` plus the height of its tallest card plus **48**. The cards of a
  row have their top at the row top, each with its own height.
- **The words in the margin.** For each row from 0 to the last, the word `Goal`, `Who`, `How` or `What` (row 0, 1, 2, 3) is drawn at `(frame.x, row top + 22)`, size 12, weight 700, colour `#64748b`. Only the
  rows that exist get a word.

## 6. Links

Each link is drawn once, behind the cards, in the order written, 1.5 wide, with no fill:

- **A tree link**: `M sx,sy V bar H ex V ey`, in the colour `#64748b`, where `sx` is the middle of the parent's width, `sy` its bottom, `bar` is the bottom of the tallest card of the parent's row plus 24
  (half a level), `ex` the middle of the child's width and `ey` its top. Several children share the parent's vertical run.
- **An error link**: a dashed line, `4 3`, `#b91c1c`, from the middle of the bottom of its start to the middle of the top of its end.

## 7. The caption, notes and themes

The **caption** is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `left` is the smallest card x, `bottom` the largest `y + height` and
`estimate` that of the text at size 13. The text is `a actors, i impacts, d deliverables (s shipped)` at `(left + 8, bottom + 24 + 19)`, size 13, weight 600. The numbers count the nodes of each kind as drawn, whatever
their links; `s` counts the deliverables whose status is exactly `shipped`; the words are `actor`, `impact` and `deliverable` when the number is 1. There is no other derived value.

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. A note stands at `x = right + 24`, `y` = the
top of row 0, 220 wide and as high as the note, where `right` is the largest `x + width` of the cards; the next note is 20 below.

## 8. What the drawing does not say

The drawing shows what the author wrote. It does not say that a deliverable realised its impact, nor that it did not (the status and the evidence are the author's words and are not checked), does not count
realised impacts, does not give a coverage percentage, does not score or rank anything, and uses no colour for good or bad. The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 9. Worked examples, recomputed by a test

All come from the conformance cases `impact-*`, tested by `rendering-impact-map.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The smallest map** (`impact-small`): the goal `Cut missed clinic visits by a quarter`, with the owner `Clinic manager` and the measure `Missed visits each month`, wraps at size 15 into two lines and its details into three lines
   (the owner, and the measure on two), so its height is `10 + 18 + 19 × 2 + 4 + 14 × 3 + 10 = 122`, at `(88, 64)` (`32 + 56`). Row 1 starts at `64 + 122 + 48 = 234`. The actor `Patients` is one line: `10 + 18 + 18 + 10 = 56`, at `(88, 234)`.
   Row 2 starts at `234 + 56 + 48 = 338`; the impact `Remember the visit the day before` is two lines: `10 + 18 + 36 + 10 = 74`, at `(88, 338)`. The words are at `(0, 86)` (`Goal`), `(0, 256)` (`Who`) and `(0, 360)` (`How`):
   each row top plus 22. The first link is `M204,186V210H204V234` after the move of 20 that the view makes (`88 + 116`, the goal's bottom `64 + 122`, half a level `186 + 24`, the top of the actor). The caption is `1 actor, 1 impact, 0 deliverables (0 shipped)` at `(88 + 8, bottom + 24 + 19)`, `bottom = 412`.
2. **The full map** (`impact-full`): three actors, four impacts and five deliverables, so four rows, at `y = 64, 234, 356, 478` (row 2 starts at `234 + 74 + 48 = 356`, because the tallest card in row 1, `Reception staff` with its owner, is 74 high). The leaves are the deliverables in the order the
   walk reaches them: `Reminder text message` is number 0, `Printed appointment card` 1 (both under the first impact), `Cancel link in the text` 2, `Waiting list screen` 3 and `Daily arrivals board` 4, so they are at `x = 88`, `344`, `600`, `856` and `1112` (`256` apart).
   The first impact is the mean of 0 and 1 (0.5), so `x = 88 + 0.5 × 256 = 216`; the first actor is the mean of its first and last child, 0.5 and 2, that is 1.25, so `x = 88 + 1.25 × 256 = 408`; the goal is the mean of 1.25 and 4 (2.625), so `x = 88 + 2.625 × 256 = 760`.
   The deliverables show `Status: shipped` and the evidence text, `Status: building`, `Status: planned`, `Status: idea` and the note. The caption is `3 actors, 4 impacts, 5 deliverables (2 shipped)`.
3. **Warnings change no place** (`impact-shipped`, `impact-unknown-status`, `impact-status-on-actor`, `impact-no-measure`, `impact-empty`): a shipped deliverable with no evidence is drawn with its status line only; the status word `finished` is written as `Status: finished` and the deliverable is not counted as
   shipped; a status on an actor is drawn as written; a goal with no measure has no `Measure:` line; an actor with no impact and an impact with no deliverable are drawn as they are.
4. **No goal, two goals, an unknown kind** (`impact-no-goal`, `impact-two-goals`, `impact-unknown-kind`): the nodes with no parent are roots, each the top of a map of its own in row 0 and side by side in the order written (the two actors of the first case at `x = 88` and `344`); a plain node has no head, so no kind name, and is white with a slate outline.
5. **Errors drawn as written** (`impact-wrong-parent`, `impact-two-parents`, `impact-cycle`, `impact-orphan`): a deliverable linked only from an actor has no tree parent, so it is a root; the link is a dashed red line. A deliverable linked from two impacts hangs under the first; the second link is a dashed red line from the bottom of its start
   to the top of the deliverable. Of an actor and an impact linked in a circle, the link written last is the one drawn as an error link. An impact with no link above it, with its deliverable, is a map of its own beside the goal's map.
6. **Long text, a long word, eight siblings, a note and the night theme** (`impact-long-text`, `impact-long-word`, `impact-many-siblings`, `impact-note`, `impact-dark`): every text wraps at its limit and every card grows, a row being as tall as its tallest card; a title word wider than the space inside a card widens that card (`ceil(estimate) + 20`) and the cell with it;
   eight leaf actors stand `256` apart, so the last is `7 × 256 = 1792` right of the first, with the goal centred over them.

## Open points for the owner

1. **Words in other languages.** The kind names, `Owner:`, `Measure:`, `Status:`, `Evidence:`, the margin words Goal, Who, How and What, and the caption words are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A tall row makes long rails.** Cards of a row are aligned at the top, so a short card above a tall row has a long vertical run to its bar; the bar is under the tallest card of the parent's row.
4. **No routing around cards.** An error link is a straight line and may cross cards.
5. **Not in this version:** any automatic claim that an impact was realised, scoring, prioritisation, estimates, dates, several goals on one page, links across branches.
