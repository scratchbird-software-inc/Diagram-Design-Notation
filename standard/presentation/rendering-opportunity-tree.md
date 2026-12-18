# Rendering: opportunity solution trees

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`ostTree` in `graph-profiles.ts`, with the kinds, the checks and the tree in `profiles/src/ost.ts`) and the conformance cases whose names
begin `ost-` (cases 1011 to 1029). It applies to the profile `ost.tree@1`, whose rules are in `standard/codex/OST-RULES.md`. An opportunity
solution tree is one outcome at the top and, one row for each step down, its opportunities, their solutions, the assumptions of each solution
and the tests of each assumption. The places across the page are those of the tree layout of `rendering-layout.md` (section 5); the rows are
stacked by the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is
drawn**: a card grows to hold its text and never hides any.

## 1. The input

In a view of `ost.tree@1`:

- An element with the role `object` is a **node**. Its `x_ost.kind` is `outcome`, `opportunity`, `solution`, `assumption` or `test`; a node with no kind,
  or with any other word, is **plain**: it has no kind name. A node may set `x_ost.owner`, `x_ost.note`, `x_ost.source`, `x_ost.evidence`, `x_ost.status` and
  `x_ost.result` (all text, trimmed); every one that is written is drawn, whatever the kind of the node (section 4). The **mark** of a node is its evidence word
  when the node is an opportunity and the word is `customer` or `inferred`; otherwise it has no mark.
- A connector with the relation role `assoc` between two nodes is a **link**, written from the parent to the child. A link to something that is not a node
  is ignored. A link repeated between the same two nodes in the same direction counts once.
- An element with the role `note` is a **note** (section 7). There are no view options.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. After the
drawing, the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the view and is
not repeated here (open point 2). The primitives are not moved.

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The tree

The **allowed parents** of each kind are: outcome, none; opportunity, an outcome or an opportunity; solution, an opportunity; assumption, a solution; test, an
assumption. The **tree parent** of a node of a known kind is worked out for the nodes in the order written: it is the first node linked to it (in the order the links are
written) whose kind is allowed and whose own chain of tree parents does not lead back to the node. A node with no tree parent is a **root**. A node of no known kind has
no tree parent. The **tree links** are the links from a tree parent to its child. Any other link (a wrong kind of parent, a second parent, or a link that would close a
circle) is an **error link** (section 6). The **depth** of a node is its number of tree parents in a chain: 0 for a root.

The checks that report these shapes are in the rules file; the drawing is the same whether or not a warning or an error is reported.

## 4. A card

The padding is **10**. Each kind has a title size and line height, a smallest height, a font weight and colours:

| Kind | Title size / line | Smallest height | Weight | Fill | Outline (width) |
|---|---|---|---|---|---|
| outcome | 15 / 19 | 56 | 700 | `#eff6ff` | `#1d4ed8` (2.5) |
| opportunity | 14 / 18 | 52 | 600 | `#f5f3ff` | `#6d28d9` (1.5) |
| solution | 14 / 18 | 52 | 600 | `#f0fdfa` | `#0f766e` (1.5) |
| assumption | 14 / 18 | 52 | 600 | `#fffbeb` | `#b45309` (1.5) |
| test | 14 / 18 | 52 | 600 | `#f0fdf4` | `#15803d` (1.5) |
| plain | 14 / 18 | 52 | 600 | `#ffffff` | `#64748b` (1.5) |

The **detail texts**, in this order, are: `Owner: ` and the owner; `Source: ` and the source; `Evidence: ` and the evidence word when the node has no mark but has a word;
`Status: ` and the status; `Result: ` and the result; the note. Only the ones that are written are present, on any kind of node.

The **width** is 232, or, when one word of the title (at its title size) or of a detail text (at size 11) has an estimate wider than the space inside the card, the
largest of those estimates **rounded up to a whole number, plus 20**: a word is never split, so the card is made wide enough. The limit for text is `width − 2 × 10`.
The title is wrapped at its size into `t` lines; the detail texts are wrapped at size 11 and the lines of all of them are counted together as `d` lines (line height 14).
The **head** is a line of 16 present when the node has a kind (it holds the kind name and the tag). The height is
`max(smallest height, 10 + (18 when there is a head) + line × t + (4 + 14 × d when d > 0) + 10)`.

**Drawing a card.** A rounded rectangle, corner radius 8, with the fill and outline of its kind; an opportunity with the mark `inferred` has a **dashed** outline
(`6 4`), any other card a solid one. The text is drawn from the top down, the cursor `c` starting at `y + 10`:

- the kind name (`Outcome`, `Opportunity`, `Solution`, `Assumption`, `Test`) at `(x + 10, c + 11)`, size 11, weight 600, opacity 0.75; then `c = c + 18`;
- when the node has a mark, the **tag**: a rounded rectangle `(px, y + 8, pw, 16)`, corner radius 8, 1 wide, filled `#ffffff`, outlined with the card's outline colour (dashed `3 2`
  for `inferred`), where `pw = ceil(estimate of the word at size 10) + 12` and `px = x + width − 10 − pw`; its word at `(px + 6, y + 20)`, size 10, weight 600, colour `#4c1d95`;
- title line `j` at `(x + 10, c + size + line × j)`, colour `#1e293b`, in the weight of the table; then `c = c + line × t`;
- detail line `j` at `(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7.

A test therefore shows its `Status:` and `Result:` lines, in the words the author wrote. Nothing in a card says that a test passed or failed.

## 5. The rows and the places

- **Across.** The tree layout of `rendering-layout.md` (section 5) is applied to the cards with direction down, a cell as wide as the widest card (`cell`), and a gap of 24, over the
  tree links in the order the links are written: the roots in the order written; in a postorder walk a leaf takes the next whole number 0, 1, 2, … (continuing from one root's tree to the next),
  and a parent takes the mean of its first and last child's number. A card's left edge is `x = frame.x + 32 + number × (cell + 24) + (cell − width) / 2`.
- **Down.** Row `r` holds the cards of depth `r`. The top of row 0 is `y = frame.y + 64`; the top of row `r` is the top of row `r − 1` plus the height of its tallest card plus **48**. The cards of a row
  have their top at the row top, each with its own height.

## 6. Links

Each link is drawn once, behind the cards, in the order written, 1.5 wide, with no fill:

- **A tree link**: `M sx,sy V bar H ex V ey`, in the colour `#64748b`, where `sx` is the middle of the parent's width, `sy` its bottom, `bar` is the bottom of the tallest card of the parent's row plus 24
  (half a level), `ex` the middle of the child's width and `ey` its top. Several children share the parent's vertical run.
- **An error link**: a dashed line, `4 3`, `#b91c1c`, from the middle of the bottom of its start to the middle of the top of its end.

## 7. The caption, notes and themes

The **caption** is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `left` is the smallest card x, `bottom` the largest
`y + height` and `estimate` that of the text at size 13. The text is `o opportunities, s solutions, a assumptions, t tests (d done)` at `(left + 8, bottom + 24 + 19)`, size 13, weight 600. The numbers count the nodes of each
kind as drawn, whatever their links; `d` counts the tests whose status is exactly `done`; the words are `opportunity`, `solution`, `assumption` and `test` when the number is 1. There is no other derived value.

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. A note stands at
`x = right + 24`, `y` = the top of row 0, 220 wide and as high as the note, where `right` is the largest `x + width` of the cards; the next note is 20 below.

## 8. What the drawing does not say

The drawing shows what the author wrote. It does not say that an opportunity is a validated customer fact (the tag `customer` is the author's statement and is not checked), does not rank or score anything,
does not count evidence, does not say that a test passed or failed, and uses no colour for good or bad. The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 9. Worked examples, recomputed by a test

All come from the conformance cases `ost-*`, tested by `rendering-opportunity-tree.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The smallest tree** (`ost-small`): the outcome `More new customers finish setting up their account`, with the owner `Onboarding team`, wraps at size 15 into three lines, so its height is
   `10 + 18 + 19 × 3 + 4 + 14 + 10 = 113`, at `(32, 64)`. Row 1 starts at `64 + 113 + 48 = 225`. The opportunity `People get stuck on the identity check` (customer, source `Interview 2`) is two lines and
   one detail line: `10 + 18 + 18 × 2 + 4 + 14 + 10 = 92`, at `(32, 225)`. The outcome is above it in the same column (one leaf, number 0). Its tag word `customer` has the estimate `8 × 0.65 × 10 + 8 = 60`, so the tag is
   `60 + 12 = 72` wide at `px = 32 + 232 − 10 − 72 = 182`, `(182, 233)`, its word at `(188, 245)`; the kind name is at `(42, 246)` and the title at `(42, 267)` and `(42, 285)`. The link is `M148,177V201H148V225`
   (`32 + 116`, the outcome's bottom `64 + 113`, half a level `177 + 24`, the top of the opportunity). The caption is at `(32, 341)` (`bottom = 317`): `1 opportunity, 0 solutions, 0 assumptions, 0 tests (0 done)`.
2. **Three opportunities** (`ost-marks`): the three leaves are numbers 0, 1, 2, so the cards are at `x = 32`, `288` and `544` (`cell = 232`, so `232 + 24 = 256` apart) and the outcome, the mean of 0 and 2 (that is 1), is at `x = 288`.
   The first has the tag `customer` and a solid outline, the second the tag `inferred`, a dashed outline `6 4` and a dashed tag, the third (no evidence word) a solid outline and no tag.
3. **The full tree** (`ost-full`): four opportunities (one under another), four solutions, four assumptions and five tests. The deepest chain gives six rows, at `y = 64, 225, 379, 533, 655, 809`: each row starts 48 under the
   tallest card of the one above (row 2 starts at `225 + 106 + 48 = 379`, because the tallest card in row 1 is 106 high). The leaves are the tests in the order written; `t1` is number 0, `t2` 1, `t3` 2, `t4` 3, `t5` 4, so
   `Offer calls for one week` (`t2`, status `done`, result `Seven of ten users took a call`) is at `(288, 655)`, 102 high, and `Run the calls with two staff` (`t3`, `running`) at `(544, 655)`, 106 high. The assumption
   `x2` is the mean of 1 and 2 (1.5), and its solution the same; the opportunity `a` is the mean of its first child `a1` (0) and its last child `s2` (1.5), that is 0.75, so `x = 32 + 0.75 × 256 = 224`.
   The caption is `4 opportunities, 4 solutions, 4 assumptions, 5 tests (2 done)`.
4. **Warnings change no place** (`ost-customer-no-source`, `ost-unknown-evidence`, `ost-untested`, `ost-status-on-solution`): customer evidence with no source still draws the tag; the evidence word `validated` gives no tag
   and no dashed outline and is written as the detail line `Evidence: validated`; an assumption with no test, or a status on a solution, is drawn as written (`Status: running`).
5. **No outcome, two outcomes, an unknown kind** (`ost-no-outcome`, `ost-two-outcomes`, `ost-unknown-kind`): the nodes with no parent are roots, each the top of a tree of its own in row 0 and side by side in the order written (the two opportunities of
   the first case at `x = 32` and `288`); a plain node has no head, so no kind name, and is white with a slate outline.
6. **Errors drawn as written** (`ost-wrong-parent`, `ost-two-parents`, `ost-cycle`, `ost-orphan`): a solution linked only from the outcome has no tree parent, so it is a root; the link is a dashed red line. A solution linked
   from two opportunities hangs under the first; the second link is a dashed red line from the bottom of its start to the top of the solution. Of two opportunities linked in a circle, the link written last is the one that is
   drawn as an error link. A solution with no link above it, with its assumption and test, is a tree of its own beside the outcome's tree.
7. **Long text, a long word, eight siblings, a note and the night theme** (`ost-long-text`, `ost-long-word`, `ost-many-siblings`, `ost-note`, `ost-dark`): every text wraps at its limit and every card grows, a row being as tall as its tallest card;
   a title word wider than the space inside a card widens that card (`ceil(estimate) + 20`) and the cell with it; eight leaf opportunities stand `256` apart, so the last is `7 × 256 = 1792` right of the first, with the outcome centred over them.

## Open points for the owner

1. **Words in other languages.** The kind names, `Owner:`, `Source:`, `Evidence:`, `Status:`, `Result:`, the tags `customer` and `inferred` and the caption words are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types).
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A tall row makes long rails.** Cards of a row are aligned at the top, so a short card above a tall row has a long vertical run to its bar; the bar is under the tallest card of the parent's row.
4. **No routing around cards.** An error link is a straight line and may cross cards.
5. **Not in this version:** scoring or ranking opportunities, judging a test as passed or failed, confidence ratings, several outcomes on one page, links between branches.
