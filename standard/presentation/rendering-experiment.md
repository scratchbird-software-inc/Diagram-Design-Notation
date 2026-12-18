# Rendering: experiment records

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`expRecord` in `graph-profiles.ts`, with the kinds, the checks and the trees in `profiles/src/exp.ts`) and the conformance cases whose names
begin `exp-` (cases 1049 to 1071). It applies to the profile `exp.record@1`, whose rules are in `standard/codex/EXP-RULES.md`. An experiment record
is one or more hypotheses, each at the top of a tree: under it the experiments run or planned, and under each experiment its success criteria and the observations made. A hypothesis may carry the author's own
decision, drawn as a badge, with the reason in words. It records what the author wrote. The places across the page are those of the tree layout of `rendering-layout.md` (section 5); the rows are stacked by
the arithmetic below. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a card grows to hold its text and never hides any.

## 1. The input

In a view of `exp.record@1`:

- An element with the role `object` is a **node**. Its `x_exp.kind` is `hypothesis`, `experiment`, `criterion` or `observation`; a node with no kind, or with any other word, is
  **plain**: it has no kind name. A node may set `x_exp.owner`, `x_exp.note`, `x_exp.decision`, `x_exp.reason`, `x_exp.status`, `x_exp.method`, `x_exp.date` and `x_exp.source` (all text, trimmed); every one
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

## 3. The trees

The **allowed parent** of each kind is: hypothesis, none; experiment, a hypothesis; criterion, an experiment; observation, an experiment. The **tree parent** of a node of a known kind is worked out for the
nodes in the order written: it is the first node linked to it (in the order the links are written) whose kind is allowed and whose own chain of tree parents does not lead back
to the node. A node with no tree parent is a **root**: every hypothesis is one, and so is any other node with no allowed parent. A node of no known kind has no tree parent. The **tree links** are the links from a tree parent to its child. Any other
link (a wrong kind of parent, a second parent, or a link that would close a circle) is an **error link** (section 6). The **depth** of a node is its number of tree parents in a
chain: 0 for a root.

The checks that report these shapes are in the rules file; the drawing is the same whether or not a warning or an error is reported.

## 4. A card

The padding is **10**. Each kind has a title size and line height, a smallest height, a font weight and colours:

| Kind | Title size / line | Smallest height | Weight | Fill | Outline (width) |
|---|---|---|---|---|---|
| hypothesis | 15 / 19 | 56 | 700 | `#eff6ff` | `#1d4ed8` (2.5) |
| experiment | 14 / 18 | 52 | 600 | `#f5f3ff` | `#6d28d9` (1.5) |
| criterion | 14 / 18 | 52 | 600 | `#f0fdfa` | `#0f766e` (1.5) |
| observation | 14 / 18 | 52 | 600 | `#fffbeb` | `#b45309` (1.5) |
| plain | 14 / 18 | 52 | 600 | `#ffffff` | `#64748b` (1.5) |

The **detail texts**, in this order, are: `Owner: ` and the owner; `Method: ` and the method; `Status: ` and the status; `Date: ` and the date; `Source: ` and the source; `Reason: ` and the reason; the note. Only the ones
that are written are present, on any kind of node. The **badge text** is `Decision: ` and the decision word, as written, when a decision is written (on any kind of node).

The **width** is 232, or, when one word of the title (at its title size), of a detail text (at size 11) or of the badge text (at size 11, plus 12) has an estimate wider than the space inside the card, the largest of
those estimates **rounded up to a whole number, plus 20**: a word is never split, so the card is made wide enough. The limit for text is `width − 2 × 10`. The title is wrapped at its
size into `t` lines; the badge text is wrapped at size 11 with the limit `width − 2 × 10 − 12` into `b` lines; the detail texts are wrapped at size 11 and the lines of all of them are counted together as `d` lines (line height 14). The **head** is a line of 16 present when
the node has a kind (it holds the kind name). The **badge** is `12 + 14 × b` high. The height is `max(smallest height, 10 + (18 when there is a head) + line × t + (4 + badge height when there is a badge) + (4 + 14 × d when d > 0) + 10)`.

**Drawing a card.** A rounded rectangle, corner radius 8, with the fill and the solid outline of its kind. The text is drawn from the top down, the cursor `c` starting at `y + 10`:

- the kind name (`Hypothesis`, `Experiment`, `Criterion`, `Observation`) at `(x + 10, c + 11)`, size 11, weight 600, opacity 0.75; then `c = c + 18`;
- title line `j` at `(x + 10, c + size + line × j)`, colour `#1e293b`, in the weight of the table; then `c = c + line × t`;
- the badge, when there is one: a rounded rectangle at `(x + 10, c + 4)`, corner radius 6, 1 wide, as wide as the widest badge line (its estimate rounded up) plus 12, but at most `width − 20`, and `12 + 14 × b` high; its fill and outline are `#dcfce7` and `#15803d` for `accept`, `#fee2e2` and `#b91c1c` for `reject`, `#f1f5f9` and `#64748b` for `inconclusive`, and `#ffffff` and `#64748b` for any other word; badge line `j` at `(badge x + 6, badge y + 6 + 11 + 14 × j)`, size 11, weight 700; then `c = c + 4 + badge height`;
- detail line `j` at `(x + 10, c + 4 + 11 + 14 × j)`, size 11, opacity 0.7.

The decision is drawn as the author wrote it, so a word other than `accept`, `reject` or `inconclusive` (an error in the rules file) has a plain badge. **Nothing in a card says that a criterion was met or that a hypothesis is proved**: the status, the observations and the reason are the author's words.

## 5. The rows and the places

- **Across.** The tree layout of `rendering-layout.md` (section 5) is applied to the cards with direction down, a cell as wide as the widest card (`cell`), and a gap of 24, over the tree
  links in the order the links are written: the roots in the order written; in a postorder walk a leaf takes the next whole number 0, 1, 2, … (continuing from one root's tree to the next), and a
  parent takes the mean of its first and last child's number. A card's left edge is `x = frame.x + 32 + number × (cell + 24) + (cell − width) / 2`.
- **Down.** Row `r` holds the cards of depth `r`. The top of row 0 is `y = frame.y + 64`; the top of row `r` is the top of row `r − 1` plus the height of its tallest card plus **48**. The cards of a
  row have their top at the row top, each with its own height. The criteria and the observations of an experiment are in the same row.

## 6. Links

Each link is drawn once, behind the cards, in the order written, 1.5 wide, with no fill:

- **A tree link**: `M sx,sy V bar H ex V ey`, in the colour `#64748b`, where `sx` is the middle of the parent's width, `sy` its bottom, `bar` is the bottom of the tallest card of the parent's row plus 24
  (half a level), `ex` the middle of the child's width and `ey` its top. Several children share the parent's vertical run.
- **An error link**: a dashed line, `4 3`, `#b91c1c`, from the middle of the bottom of its start to the middle of the top of its end.

## 7. The caption, notes and themes

The **caption** is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `left` is the smallest card x, `bottom` the largest `y + height` and
`estimate` that of the text at size 13. The text is `h hypotheses, e experiments, c criteria, o observations` at `(left + 8, bottom + 24 + 19)`, size 13, weight 600. The numbers count the nodes of each kind as drawn, whatever
their links; the words are `hypothesis`, `experiment`, `criterion` and `observation` when the number is 1. There is no other derived value.

The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change. A note stands at `x = right + 24`, `y` = the
top of row 0, 220 wide and as high as the note, where `right` is the largest `x + width` of the cards; the next note is 20 below.

## 8. What the drawing does not say

The drawing shows what the author wrote. It does not decide a hypothesis, does not say whether a criterion was met, does not say that the observations support the decision (the words in the decision, the reason and the observations are the author's and are not checked),
counts no accepted or rejected hypotheses, gives no evidence strength, makes no claim of scientific validity or causal proof, and invents no outcome. The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 9. Worked examples, recomputed by a test

All come from the conformance cases `exp-*`, tested by `rendering-experiment.test.mjs`, which recomputes every number below from this chapter, not from the code.

1. **The smallest record** (`exp-small`): the hypothesis `Reminder texts cut missed visits` wraps at size 15 into two lines, so its height is `10 + 18 + 19 × 2 + 10 = 76`, at `(32, 64)`. Row 1 starts at `64 + 76 + 48 = 188`. The experiment `Send a text to one clinic` is one line with the
   detail `Status: planned`: `10 + 18 + 18 + 4 + 14 + 10 = 74`, at `(32, 188)`. Row 2 starts at `188 + 74 + 48 = 310`; the criterion `Missed visits drop by at least a fifth` is two lines: `10 + 18 + 36 + 10 = 74`, at `(32, 310)`. The first link is `M148,140V164H148V188`
   (`32 + 116`, the hypothesis's bottom `64 + 76`, half a level `140 + 24`, the top of the experiment). The caption is `1 hypothesis, 1 experiment, 1 criterion, 0 observations` at `(32 + 8, bottom + 24 + 19)`, `bottom = 384`.
2. **The full record** (`exp-full`): two hypotheses, three experiments, three criteria and three observations, so three rows, at `y = 64, 264, 432` (row 1 starts at `64 + 152 + 48 = 264`, because the tallest card of row 0 is 152 high: a two-line title, a badge `Decision: accept`, and the owner and the reason as details).
   The leaves in the order the walk reaches them are the criterion and observation of each experiment: numbers 0 to 5, so the cards of row 2 are at `x = 32`, `288`, `544`, `800`, `1056` and `1312` (`256` apart). The first experiment is the mean of 0 and 1 (0.5), so `x = 32 + 0.5 × 256 = 160`; the second the mean of 2 and 3 (2.5), `x = 672`;
   the first hypothesis the mean of 0.5 and 2.5 (1.5), `x = 416`. The third experiment, 4.5, is at `x = 1184`, and the second hypothesis, which has the one experiment, is at the same `x`. The two trees stand side by side in the order the hypotheses are written. The caption is `2 hypotheses, 3 experiments, 3 criteria, 3 observations`.
3. **Decisions and warnings change no place** (`exp-inconclusive`, `exp-no-decision`, `exp-no-observation`, `exp-no-reason`, `exp-bad-decision`, `exp-decision-on-experiment`, `exp-no-criterion`, `exp-no-experiment`, `exp-status-on-hypothesis`, `exp-unknown-status`): `Decision: inconclusive` has a grey badge; a decision with no observation or no reason is drawn the same, without a `Reason:` line when there is none;
   the word `probably` is written as `Decision: probably` in a plain badge; a decision on an experiment is a badge too; a status on a hypothesis and the word `finished` are written as `Status: ...`.
4. **An unknown kind and an orphan** (`exp-unknown-kind`, `exp-orphan`): the nodes with no parent are roots, each the top of a tree of its own in row 0 and side by side in the order written; a plain node has no head, so no kind name, and is white with a slate outline.
5. **Errors drawn as written** (`exp-wrong-parent`, `exp-two-parents`, `exp-cycle`): an observation linked only from a hypothesis has no tree parent, so it is a root, and the link is a dashed red line. An observation linked from two experiments hangs under the first; the second link is a dashed red line from the bottom of its start
   to the top of the observation. Of two experiments linked in a circle, the link written last is the one drawn as an error link.
6. **Dates, long text, a long word, eight siblings, a note and the night theme** (`exp-observation-details`, `exp-long-text`, `exp-long-word`, `exp-many-siblings`, `exp-note`, `exp-dark`): a date is written as the author wrote it (`2026-03-14` is not reformatted); every text wraps at its limit and every card grows, a row being as tall as its tallest card; a title word wider than the space inside a card widens that card (`ceil(estimate) + 20`) and the cell with it;
   eight leaf experiments stand `256` apart, so the last is `7 × 256 = 1792` right of the first, with the hypothesis centred over them.

## Open points for the owner

1. **Words in other languages.** The kind names, `Owner:`, `Method:`, `Status:`, `Date:`, `Source:`, `Reason:`, `Decision:` and the caption words are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types). The decision words are the author's and are drawn as written.
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A tall row makes long rails.** Cards of a row are aligned at the top, so a short card above a tall row has a long vertical run to its bar; the bar is under the tallest card of the parent's row.
4. **No routing around cards.** An error link is a straight line and may cross cards.
5. **Not in this version:** computing criterion outcomes, statistics, significance, sample sizes, causal claims, confidence scores, timelines, links across branches.
