# Rendering: brainstorm records

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`brainRecord` in `graph-profiles.ts`, with the blocks, the checks and the caption in `profiles/src/brain.ts`) and the conformance cases whose names
begin `brain-` (cases 1072 to 1092). It applies to the profile `brain.record@1`, whose rules are in `standard/codex/BRAIN-RULES.md`. A brainstorm record is the
output of a brainstorm drawn as a static diagram: a header band with the prompt (the question the group was asked), then blocks one below the other, each with a heading and the ideas as cards in a grid.
It records what was written; it does not run a session and it never ranks, groups or judges an idea. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a card grows to hold its text and never hides any.

## 1. The input

In a view of `brain.record@1`:

- The view option `projection.options.prompt` is the **prompt** (text, trimmed). With no prompt, or only white space, there is no header band.
- An element with the role `object` is an **idea**. Its title (trimmed) is the idea. It may set `x_brain.contributor`, `x_brain.note`, `x_brain.status` and `x_brain.round` (all text, trimmed). `x_brain.kind` is read only by the checks: an idea is
  drawn the same whatever its kind.
- An element with the role `container` is a **round**. Its title (trimmed) is its **heading**. The ideas listed in its `members` belong to it. A container is drawn as a round whatever its kind.
- An element with the role `note` is a **note** (section 7). There are no relations.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. After the drawing,
the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the view and is not
repeated here (open point 2). The primitives are not moved. A view with no element draws nothing, not even the prompt (open point 3).

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The blocks

The ideas are sorted into **blocks** in this way:

1. **The holder.** The holder of an idea is the first round, in the order written, that lists it in its members. An idea listed by no round is **outside**.
2. **Ideas inside ideas.** An idea listed in the members of an idea (not allowed, see the rules file, but drawn) and held by no round follows its holder: it is drawn right after it, in the same block, and is no block of its own.
3. **The outside ideas**, in the order written: one with `x_brain.round` text (trimmed) goes in the **text block** of that text, the text blocks standing in the order in which their texts first appear; one without goes in the **unlabelled block**.
   The `round` text of an idea held by a round is ignored.
4. **The order of the blocks**: the unlabelled block (only when it holds an idea; it has no heading), then the text blocks (the heading is the text), then the rounds in the order written (the heading is the round's title; a round with no idea is a block with no cards).
   A round listed inside a round, or inside an idea, is still a round of its own, at its place in the order written. An idea whose holder cannot be found by these rules goes in the unlabelled block.

The ideas of a block stand in the order written (for a round, the order of its members). The **rounds count** `r` is the number of blocks that have a heading (text blocks and rounds). The checks that report these shapes are in the rules file; the drawing is the same whether or not a warning or an error is reported.

## 4. A card

The padding is **10**. A card has the text of its idea (size 13, line 17), a **status line** when a status is written (the word as written, size 11, line 16, weight 600, opacity 0.75), and the **detail texts** (size 11, line 14, opacity 0.7), in this order: `From: ` and the contributor, then the note. Only those that are written are present.

The **card width** `w` is the same for every card of the record: 200, or, when one word of an idea (at size 13), of a status (size 11) or of a detail text (size 11) has an estimate wider than `200 − 2 × 10`,
**the largest of those estimates rounded up to a whole number, plus 20**. A word is never split, so every card is made wide enough. The limit for text is `w − 20`. The idea is wrapped at size 13 into `t` lines and the detail texts at size 11, the lines of all of them being counted together as `d`. The card's own height is
`max(48, 10 + 16 (when there is a status) + 17 × t + (4 + 14 × d when d > 0) + 10)`. **The cards of one row are all as high as the tallest of the row** (section 5).

**Drawing a card.** A rounded rectangle, corner radius 6, 1.5 wide. An idea whose status is exactly `parked` has the fill `#f8fafc`, the outline `#64748b` and a **dashed** outline, `4 3`; any other idea has the fill `#fffbeb` and the solid outline `#b45309`.
The text is drawn from the top down, the cursor `c` starting at `y + 10`:

- the status, when there is one, at `(x + 10, c + 11)`; then `c = c + 16`;
- idea line `j` at `(x + 10, c + 13 + 17 × j)`, colour `#1e293b`; then `c = c + 17 × t`;
- detail line `j` at `(x + 10, c + 4 + 11 + 14 × j)`.

The status is drawn as the author wrote it, so a word other than `kept` or `parked` (a warning in the rules file) is drawn in the same place with a solid outline. The word `anonymous` is drawn as written after `From: `; it is no more than a word.

## 5. The stack

- **The width of a block** `W` is `4 × w + 3 × 12 + 2 × 12` (four cards, three gaps of 12 and a margin of 12 at each side; 860 for cards of 200), or, when one word of the prompt (at size 16) or of a heading (at size 14) has an estimate wider than that,
  **the largest such estimate rounded up, plus 24**. The header band and every block have this width and stand at `x = frame.x + 32`.
- **The header band**, when there is a prompt, is at `y = frame.y + 64`. The prompt is wrapped at size 16 with the limit `W − 24` into `p` lines; the band is `10 + 16 + 20 × p + 10` high. It is a rounded rectangle, corner radius 8, 1.5 wide, filled `#eff6ff`, outlined `#1d4ed8`.
  The word `Prompt` is drawn at `(left + 12, top + 10 + 11)`, size 11, weight 600, opacity 0.75; prompt line `j` at `(left + 12, top + 10 + 16 + 16 + 20 × j)`, size 16, weight 700. The first block starts **16** below the band (at `frame.y + 64` when there is no band).
- **A block** starts at `y`. Its heading is wrapped at size 14 with the limit `W − 24` into `h` lines, drawn at `(left + 12, y + 10 + 14 + 18 × j)`, weight 600; the heading is `10 + 18 × h + 6` high. The cards start at `y + heading height + 4`, or at `y + 12` when the block has no heading.
  Cards stand in rows of at most **four**, left to right then wrapping: card `k` of a row is at `x = left + 12 + k × (w + 12)`; a row is as high as its tallest card, and the next row starts **12** below it. The block ends **12** below its last row
  (or `12` below its heading when it has no card); it is a rounded rectangle, corner radius 8, 1 wide, filled `#f8fafc`, outlined `#cbd5e1`. The next block starts **16** below.
- **The drawing order** is the header band, then all the blocks, then all the cards, then the caption.

## 6. The caption and the checks

The **caption** is a rounded rectangle `(left, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, filled `#f8fafc`, outlined `#94a3b8`, where `bottom` is the bottom of the last block (of the header band when there is no block) and
`estimate` that of the text at size 13. The text is `n ideas in r rounds (p parked)` at `(left + 8, bottom + 24 + 19)`, size 13, weight 600: `n` counts the ideas drawn, `r` the rounds count of section 3, `p` the ideas whose status is exactly `parked`; the words are
`idea` and `round` when the number is 1. There is no other derived value.

## 7. Notes and themes

A note stands at `x = left + W + 24`, `y = frame.y + 64`, 220 wide and as high as the note; the next note is 20 below. The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 8. What the drawing does not say

The drawing shows what the author wrote. It does not rank, group, score, count per contributor, find repeats or say that an idea is good; it does not say that `anonymous` is anonymous, and it does not claim that a record written by one person is a multi-person brainstorm.
The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 9. Worked examples, recomputed by a test

All come from the conformance cases `brain-*`, tested by `rendering-brainstorm.test.mjs`, which recomputes every number below, and every item of the other cases, from this chapter, not from the code.

1. **The smallest record** (`brain-small`): the prompt `How might we help patients remember their appointments?` is one line, so the band is `10 + 16 + 20 + 10 = 56` high at `(32, 64)`, 860 wide. The block starts at `64 + 56 + 16 = 136`. `Text them` with `From: Ana` is
   `10 + 17 + 4 + 14 + 10 = 55` high and `Card on the desk` `48`, but they share a row, so both are 55 high, at `(44, 148)` and `(256, 148)` (`32 + 12`, then `+ 200 + 12`). The block ends at `148 + 55 + 12 = 215`, so it is 79 high. The caption is at `(32, 215 + 24 = 239)`,
   `251.5` wide, and reads `2 ideas in 0 rounds (0 parked)`.
2. **The full record** (`brain-full`): two ideas outside any round (a block of `12 + 69 + 12 = 93` at `y = 136`), then `Round 1: first ideas` and `Round 2: building on round 1`. The first round starts at `136 + 93 + 16 = 245`; its heading is `10 + 18 + 6 = 34` high, so its cards start at `245 + 34 + 4 = 283`. Its tallest card is
   `Send a text the day before`, with status `kept`: `10 + 16 + 17 × 2 + 4 + 14 + 10 = 88`, so the block ends at `283 + 88 + 12 = 383`. The second round starts at `399` and its cards at `437`; its tallest card (three lines, a status and a contributor) is `105` high, so it ends at `554`, and the caption is at `y = 578`: `9 ideas in 2 rounds (2 parked)`.
   The two parked ideas have a dashed grey outline; `anonymous` is drawn as `From: anonymous`.
3. **Blocks from round text** (`brain-round-text`, `brain-round-text-ignored`): the idea with no round text is in the unlabelled block, then come the headings `Warm-up` (two ideas) and `Second go`, in the order the texts first appear; the caption counts 2 rounds. An idea listed in a round ignores its own `round` text, so `Some other round` in `brain-round-text-ignored` is the heading of the one idea *outside* the round, which comes first.
4. **Many ideas** (`brain-many-ideas`): thirteen ideas in one round are cards at `x = 44, 256, 468, 680`, in rows at `y = 174, 241, 308, 375`: the first three rows are `55` high (a row holds a contributor) and the last, one card, is `48`; the block ends at `375 + 48 + 12 = 435` and the caption, `13 ideas in 1 round (0 parked)`, is at `y = 459`.
5. **Long text** (`brain-long-idea`, `brain-long-prompt`, `brain-long-word`): a long idea wraps and its whole row grows; a long prompt makes the band taller (`brain-long-prompt`: 96 high, so the block starts at `64 + 96 + 16 = 176`); a word wider than the card widens every card: in `brain-long-word` the word's estimate rounds up to `579`, so `w = 599`, `W = 4 × 599 + 36 + 24 = 2456`.
6. **No prompt, no idea, an empty round** (`brain-no-prompt`, `brain-no-ideas`, `brain-empty-round`): `brain-no-ideas` is the band, one round heading with no card (`46` high) and the caption `0 ideas in 1 round (0 parked)`; with no prompt the first block is at `y = 64`; a round with no idea is its heading and nothing else (`10 + 18 + 6 + 12 = 46` high) and still counts in the caption, `2 ideas in 2 rounds (0 parked)`.
7. **Wrong shapes drawn as written** (`brain-round-in-round`, `brain-idea-in-idea`, `brain-unknown-kind`, `brain-unknown-status`, `brain-duplicate`): the inner round is a block after the others, the inner idea is the next card after its holder, an unknown kind or status is drawn as written, and two ideas of the same text are both drawn.
8. **A note and the night theme** (`brain-note`, `brain-dark`): a note stands at `x = 32 + 860 + 24 = 916`, `y = 64`; the night theme changes colours only.

## Open points for the owner

1. **Words in other languages.** The word `Prompt`, `From:` and the caption words are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types). The prompt, the headings, the ideas, the contributors, the notes and the status words are the author's and are drawn as written.
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A view with no element draws nothing.** The prompt needs at least one element (a round, an idea or a note) to be drawn.
4. **The text of a note** can land away from the note's own bounds in the conformance scenes (a known fault of the generic note code, not of this profile).
5. **Not in this version:** running or controlling a live session, timers, voting, ranking, grouping, themes, anonymity guarantees, attendance, per-contributor statistics.
