# Rendering: why-trees

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`whysTree` in `graph-profiles.ts`, with the levels in `profiles/src/whys.ts`) and the conformance cases whose names begin
`whys-` (cases 754 to 769). It applies to the profile `whys.tree@1`, whose rules are in `standard/codex/WHYS-RULES.md`. A why-tree
is the problem at the left and, to its right, the answers, evidence and actions, laid out left to right by the tree layout of
`rendering-layout.md` (section 5). Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `whys.tree@1`:

- An element with the role `object` is a **node**. Its `x_whys.kind` is `problem`, `why`, `evidence` or `action`; a node with no kind
  (or any other word) is a `why`. A node may set `x_whys.note` (text); an action may set `x_whys.owner` (text); a why may set
  `x_whys.status` (`proposed`, the default, `supported` or `rejected`). A status on any other kind is not drawn, and an owner on any
  other kind is not drawn.
- A connector with the relation role `assoc` between two nodes is a **link**. It is written from the node that is explained (the
  parent) to the node that answers it (the child). A link from a node to itself, a link to something that is not a node, and a link
  repeated between the same two nodes in the same direction are ignored for the layout.
- An element with the role `note` is a **note** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The nodes, the
captions and the words `Owner:`, `Deepest level:`, `supported` and `rejected` are fixed English words or the author's text.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most
characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside
Latin). **Wrapping** breaks a text into lines at white space: words are added to the line while the estimate of the line, with a
single space before each added word, is no more than the limit; a word that would make it longer starts a new line. A word is never
split. A text with no words is one empty line, which draws nothing.

## 3. The size of a node

| Kind | Width W | Title size, line height | Minimum height | Icon column | Right column |
|---|---|---|---|---|---|
| problem | 250 | 14 (bold), 18 | 52 | 24 | 0 |
| why | 250 | 13, 17 | 52 | 24 | 26 |
| evidence | 190 | 12, 15 | 34 | 18 | 0 |
| action | 220 | 13, 17 | 44 | 18 | 0 |

The padding is **10**. The **limit** for text in a node is `W − 10 − icon column − 8 − 10 − right column`: 198 for a problem, 172 for a
why, 144 for evidence and 174 for an action. The text starts at `tx = x + 10 + icon column + 8`.

The title is wrapped at its size to the limit (`t` lines). A **note** is wrapped at size 11 to the limit (`n` lines). An action's
**owner** is the text `Owner: ` followed by the owner as written, wrapped at size 11 to the limit (`o` lines). The height is
`max(minimum, 10 + line height × t + (4 + 14 × n when there is a note) + (4 + 14 × o when there is an owner) + 10)`.

## 4. The layout

The nodes are placed by the tree algorithm of `rendering-layout.md`, section 5, with the direction `right`, **gap 56** (along the
flow) and **row gap 16** (across it), and the sizes of section 3. Written out:

1. **The cell** is as wide as the widest node and as high as the tallest: `maxW × maxH`; `stepX = maxW + 56`, `stepY = maxH + 16`.
2. The **roots** are the nodes with no incoming link (the first node when there is none). A breadth-first walk from the roots, in
   the order written, gives each node its depth and its parent: the node that reached it first. A node the walk does not reach
   (a loop with no root) starts a walk of its own at depth 0, in the order written.
3. In a postorder walk of each tree (the roots in order, the children in the order they were reached) a leaf takes the next whole
   number 0, 1, 2, … as its **breadth**, and a parent takes the mean of its first and last child's breadth. Competing explanations
   are therefore the children of one parent, one under the other, and the parent is centred on them.
4. The cell of a node is at `(depth × stepX, breadth × stepY)`, and the node is centred in it: its x grows by `(maxW − W) / 2` and
   its y by `(maxH − height) / 2`.
5. The whole picture is moved so that the smallest x of any node is 32 and the smallest y is 64 (then `frame.x`, `frame.y` are
   added).
6. Last, each node is **moved to the left side of its cell** (its x loses the `(maxW − W) / 2` of step 4), so the nodes of one level
   start at the same x, which is `32 + depth × stepX` when the first level's nodes have the smallest x.

Two trees (two problems, or a node with no parent) are placed one under the other, the later one below. A node with two parents is
under the first one that reached it. A link that goes back (a loop) can reach left of the first column, and the view then moves the
picture to the right by a transform on each item; the amount is not yet specified (open point 2).

## 5. A node

The box is a rounded rectangle `(x, y, W, height)`, corner radius 8. The problem is filled `#fef2f2`, outlined `#dc2626`, 2.5 wide;
evidence is filled `#f1f5f9`, outlined `#94a3b8`; an action is filled `#f0fdfa`, outlined `#0f766e`; a why is filled `#ffffff` and
outlined by its status: `#64748b` (proposed), `#15803d` (supported), `#b91c1c` (rejected). The line width is 1.5 unless said.

The **icon** is drawn in the icon column, centred at `icx = x + 10 + icon column / 2`, with `icy = y + 10 + 11` (problem, why) or
`y + 10 + 9` (evidence, action):

- **Problem**: a circle of diameter 24, filled `#ffffff`, outlined `#dc2626`, 2 wide, with `?` at `(icx, icy + 5)`, size 15, weight 700,
  centred.
- **Why**: a circle of diameter 22, filled `#ffffff`, outlined `#6d28d9`, 1.5 wide, with the **level** at `(icx, icy + 4.5)`, size 12, weight
  700, centred. A why with no level shows `–` (an en dash).
- **Evidence**: a document: the outline `M x0,y0 H x0+8 L x0+12,y0+4 V y0+15 H x0 Z` with `x0 = icx − 6`, `y0 = icy − 8`, filled `#ffffff`,
  outlined `#64748b`, 1.2 wide, with two lines `(x0+2, y0+8)–(x0+10, y0+8)` and `(x0+2, y0+11)–(x0+10, y0+11)`, 1 wide.
- **Action**: an arrow: the line `(icx − 8, icy)–(icx + 4, icy)`, 2 wide, and the head, the triangle
  `(icx + 9, icy) (icx + 3, icy − 4.5) (icx + 3, icy + 4.5)`, both `#0f766e`.

A why also has a **status mark** at its right: the circle of diameter 18 at `mx = x + W − 10 − 9`, `my = y + 10 + 11`, 2 wide.
`proposed`: filled `#ffffff`, outlined `#64748b`. `supported`: filled and outlined `#15803d`, with a tick of two white lines, 2.5 wide,
`(mx − 5, my)–(mx − 1.5, my + 4)` and `(mx − 1.5, my + 4)–(mx + 5, my − 4)`. `rejected`: filled `#ffffff`, outlined `#b91c1c`, with a cross
of two lines, 2 wide, `(mx − 4, my − 4)–(mx + 4, my + 4)` and `(mx − 4, my + 4)–(mx + 4, my − 4)`.

The **text** is drawn from the top down, the cursor `c` starting at `y + 10`. Title line k is at `(tx, c + size + line height × k)`
(weight 700 for the problem, 400 otherwise). A **rejected** title is drawn with opacity 0.75 and the text decoration `line-through`.
Then `c = c + line height × t`. The note, line k, at `(tx, c + 4 + 11 + 14 × k)`, size 11, opacity 0.7, then `c = c + 4 + 14 × n`. The owner, the same,
size 11, weight 600, opacity 0.85.

## 6. The links

A link is a path from the **right side** of the parent, `(sx, sy) = (x + W, y + height / 2)`, along a **bar** 28 (half the gap) to the
left of the child, to the **left side** of the child, `(ex, ey) = (x, y + height / 2)`:
`M sx,sy H bar V ey H ex` with `bar = ex − 28`. It is 1.5 wide, `#64748b`, with no arrowhead and no label: the relation `assoc` points
nowhere. The children of one parent start at the same x, so their connectors share the vertical bar.

## 7. The caption

The caption is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`,
where `left` is the smallest x of a node, `bottom` the largest `y + height`, and `estimate` that of the text at size 13. The text is
`Deepest level: d · s supported · r rejected` (the separator is a middle dot, U+00B7) at `(left + 8, bottom + 24 + 19)`, size 13, weight 600.
`d` is the largest level of a why (0 when there is none), `s` and `r` count the whys with status `supported` and `rejected`.

## 8. Levels and notes

The **level** of a why is the number of whys on the way from a problem to it, itself included, along the breadth-first walk that starts
at every node of kind `problem` (evidence and actions are passed without being counted). A why the walk does not reach has no level. These
levels, `d`, `s` and `r` are the only values the drawing works out.

A note stands at `x = right + 24`, `y = top`, 220 wide and as high as the note (its own height), where `right` is the largest `x + W`
and `top` the smallest `y` of a node; the next note is 20 below.

## 9. Colours and themes

The pale fills of the table in section 5 follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent, and
text takes the view's text colour, so the shapes carry the meaning.

## 10. What the drawing does not say

The levels, the marks and the caption show what the team wrote. The drawing does not call any answer the root cause, does not ask for
five levels (a chain of seven is drawn without a warning) and does not rank or score the explanations. The warnings of the rules file are
diagnostics; the picture is the same with or without them.

## 11. Worked examples, recomputed by a test

All come from the conformance cases `whys-*`, tested by `rendering-five-whys.test.mjs`, which recomputes every number below from this
chapter, not from the code.

1. **A chain** (`whys-chain`: the problem and four whys).
   - The problem's title `Trucks leave the yard late` wraps at size 14 to 198 into `Trucks leave the yard` and `late`: height
     `10 + 18 × 2 + 10 = 56`. Why 1, `Loading takes too long`, is two lines at 172: `10 + 34 + 10 = 54`. Whys 3 and 4 take three lines
     each: `10 + 51 + 10 = 71`. The cell is `250 × 71`, `stepX = 306`, `stepY = 87`.
   - Every node has breadth 0. The y of a node is `(71 − height) / 2` below the first row: `8.5` for 54, `7.5` for 56, 0 for 71. The picture is
     moved so the smallest y is 64: the problem is at `(32, 71.5)`, why 1 at `(338, 72.5)`, why 2 at `(644, 72.5)`, why 3 at `(950, 64)`, why 4 at
     `(1256, 64)`. The level badges say 1 to 4.
   - The first link is `M282,99.5 H310 V99.5 H338`: `sx = 32 + 250`, `sy = 71.5 + 56 / 2`, `bar = 338 − 28`.
   - The caption is at `(32, 159, 351.6, 28)`: `bottom = 64 + 71 = 135`, `+ 24`; its text is at (40, 178).
2. **Competing explanations** (`whys-branch`): the problem has three answers, one under the other; the first has two answers and the
   second one. The problem is centred on the first and the last of its answers; the first answer is centred on its two.
3. **Statuses** (`whys-status`): a green node with a filled tick, a grey one with an outlined circle and a red one with a cross and a
   struck title; the caption says 1 supported and 1 rejected.
4. **Kinds** (`whys-kinds`): evidence is 190 wide with a document, the action 220 wide with an arrow and `Owner: Omar`; the note of
   each node stands under its title.
5. **Seven levels** (`whys-deep`): the badges count 1 to 7, the caption says `Deepest level: 7`, and there is no diagnostic.
6. **The warnings** (`whys-no-evidence`, `whys-action-warning`, `whys-status-warning`): drawn as written.
7. **Two problems** (`whys-two-problems`): two trees, the second below the first. **A loop** (`whys-cycle`): its two whys show `–`,
   the problem's own answer shows 1, and the picture is moved right by a transform. **Two parents** (`whys-two-parents`): the node is
   under the first parent that reached it, and both links are drawn. **No parent** (`whys-no-parent`): a tree of its own below.
   **No problem** (`whys-no-problem`): every badge shows `–` and the caption says `Deepest level: 0`.
8. **Long text** (`whys-long-titles`): every text wraps at its limit and every cell grows to the tallest node.
9. **A note** (`whys-note`): at `x = right + 24`, `y = top`, 220 wide. **The night theme** (`whys-dark`): the same places.

## Open points for the owner

1. **Words in other languages.** `Deepest level`, `supported`, `rejected` and `Owner:` are fixed English words in the drawing. A reader's
   language is not yet applied to them. DDN has no general way to translate words drawn inside a picture; this is the same open point as for
   the SIPOC headings, the PDCA stage titles, the DMAIC phase names and the Eight Disciplines panel names.
2. **A loop moves the picture.** When a link goes back, its connector can reach left of the first column and the view moves the picture right
   by a transform; the rule for the amount is not written here.
3. **Equal rows.** As in the other tree profiles, every row is as high as the tallest node, so one long title makes the whole tree taller.
4. **Not in this version:** automatic root-cause suggestion, ranking or scoring, links between trees, fishbone categories, time ordering.
