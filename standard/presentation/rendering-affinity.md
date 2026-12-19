# Rendering: affinity grouping records

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`affinityRecord` in `graph-profiles.ts`, with the blocks, the numbers, the counts and the checks in `profiles/src/affinity.ts`) and the conformance cases whose names
begin `affinity-` (cases 1093 to 1112). It applies to the profile `affinity.record@1`, whose rules are in `standard/codex/AFFINITY-RULES.md`. An affinity grouping record is the
grouping an author made, drawn as a static diagram: group blocks in a grid, each with a heading and a count line, and the notes as numbered cards stacked inside. It records what was
written; it does not run a session, it never says that the groups are agreed, it never counts a pin as a vote and it never ranks. Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: a card and a block grow to hold their text and never hide any.

## 1. The input

In a view of `affinity.record@1`:

- An element with the role `object` is a **note**. Its title (trimmed) is the note. It may set `x_affinity.contributor`, `x_affinity.pin` and `x_affinity.also` (all text, trimmed).
  `x_affinity.kind` is read only by the checks: a note is drawn the same whatever its kind.
- An element with the role `container` is a **group**. Its title (trimmed) is its **heading**. It may set `x_affinity.note` (text, trimmed), its **remark**. The notes listed in its `members`
  belong to it. A container is drawn as a group whatever its kind.
- An element with the role `note` is a **note of the drawing** (section 7). There are no relations and no view option.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. After the drawing,
the view moves the whole picture right by a transform on each item when something would lie left of its margin of 20; the rule belongs to the view and is not
repeated here (open point 2). The primitives are not moved. A view with no element draws nothing, not even the caption (open point 3).

## 2. Counting text

As in `rendering-five-whys.md`, section 2: a string at size s is `estimate = (sum of a factor per character) × s + 8` (0.65 for most characters, 0.4 for a
space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). Wrapping breaks a text at white space: a
word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words is one empty line, which draws nothing.

## 3. The blocks, the numbers and the tags

1. **The number of a note.** The notes of the view, in the order written (the order of the elements), are numbered 1, 2, 3 and so on. The number is the note's **original number**: it does not
   depend on the group the note is drawn in and the drawing never renumbers.
2. **The holder.** The holder of a note is the first group, in the order written, that lists it in its members. A note listed by no group is **outside**.
3. **Notes inside notes.** A note listed in the members of a note (not allowed, see the rules file, but drawn) and held by no group follows its holder: it is drawn right after it, in the same block, and is no block of its own.
4. **The blocks, in order.** One block for each group, in the order written; a group listed inside a group, or inside a note, is still a block of its own, at its place in the order written.
   The notes of a group stand in the order of its members. Then, when a note is outside every group (and is not a follower of a note), the **Ungrouped block**, with the heading `Ungrouped`, which holds those notes in the order written. A note whose holder cannot be found by these rules goes in the Ungrouped block.
5. **The tags.** The `also` text of a note is split at commas; each name is trimmed, an empty name is dropped, and a name that is the same as an earlier name of the note, ignoring capitals, is dropped. Each name left is **one tag**, in the order written, drawn as written.
6. **The `+m also`.** A name matches the first group, in the order written, whose title (trimmed) is the same ignoring capitals; a name matching no group is only a tag. A name that matches the title of the group the note is in is only a tag.
   The **also count** `m` of a group is the number of tags that match it. The Ungrouped block has no also count.

The **count line** of a block is `n notes` (`1 note` when `n` is 1; `0 notes` when it has no card), followed by ` (+m also)` when `m` is more than 0. The checks that report these shapes are in the rules file; the drawing is the same whether or not a warning or an error is reported.

## 4. A card

The padding is **10**. A card has, from the top down: the **number line** `#n` (size 11, 16 high, weight 700, opacity 0.75); the note (size 13, line 17, wrapped into `t` lines); the **contributor** when one is written
(`From: ` and the contributor, size 11, line 14, opacity 0.7, `f` lines); the **pin** when one is written (`Pin: ` and the reason, size 11, line 14, weight 600, colour `#be123c`, `p` lines); and one **tag** for each name of section 3 (size 11).
Only those that are written are present. There is no other text.

The **card width** `w` is the same for every card of the record: 200, or, when one word of a note (at size 13), of a contributor line or a pin line (size 11) has an estimate wider than `200 − 2 × 10`, or one word of a tag text
(`also: ` and the name, size 11) has an estimate wider than `200 − 2 × 10 − 2 × 6`, **the largest of those estimates rounded up to a whole number, plus 20 (plus 32 for a tag word)**. A word is never split, so every card is made wide enough.
The width of a block (section 5) may make it wider still. The limit for note, contributor and pin text is `w − 20`.

A tag is wrapped at size 11 with the limit `w − 20 − 12` into `g` lines; it is `14 × g + 6` high and `12` more than the estimate of its widest line, rounded up, wide.
The card's own height is `max(48, 10 + 16 + 17 × t + (4 + 14 × f when f > 0) + (4 + 14 × p when p > 0) + (4 + the heights of the tags + 4 between two tags, when there is a tag) + 10)`.
Cards are not stretched: each is as high as its own text needs.

**Drawing a card.** A rounded rectangle, corner radius 6, 1.5 wide, fill `#fffbeb`, outline `#b45309`, then the text from the top down, the cursor `c` starting at `y + 10`:

- the number at `(x + 10, c + 11)`, colour `#1e293b`;
- when there is a pin, the **pin mark**: an ellipse 8 by 8 at `(x + w − 19, c)` filled and outlined `#be123c` (1 wide), and a needle, the line from `(x + w − 15, c + 8)` to `(x + w − 15, c + 14)`, `#be123c`, 1.5 wide;
- then `c = c + 16`; note line `j` at `(x + 10, c + 13 + 17 × j)`; then `c = c + 17 × t`;
- contributor line `j` at `(x + 10, c + 4 + 11 + 14 × j)`; then `c = c + 4 + 14 × f`;
- pin line `j` at `(x + 10, c + 4 + 11 + 14 × j)`; then `c = c + 4 + 14 × p`;
- when there are tags, `c = c + 4`; tag `i` is a rounded rectangle at `(x + 10, c)`, corner radius 8, 1 wide, fill `#e0f2fe`, outline `#0369a1`; its line `j` is at `(x + 10 + 6, c + 2 + 11 + 14 × j)`, size 11; then `c = c + the tag's height + 4`.

The pin mark is a mark, and nothing more: a pin is not counted for a note, is not added up and gives the note no other place. A tag is drawn as written even when its name matches no group.

## 5. The grid

- **The width of a block** `W` is `w + 24` (a margin of 12 at each side of the cards; 224 for cards of 200), or, when one word of a heading (at size 14) or of a remark (at size 11) has an estimate wider than that,
  **the largest such estimate rounded up, plus 24**. Then `w` is set to `W − 24`, so that **every card fills its block** (a card made wider by section 4 makes every block wider).
- **A block** has the heading wrapped at size 14 with the limit `W − 24` into `h` lines (`h` is 0 for a heading with no word), drawn at `(bx + 12, y + 10 + 14 + 18 × j)`, weight 600; then the **count line** at `(bx + 12, y + 10 + 18 × h + 2 + 11)`, size 11,
  opacity 0.75; then the remark, wrapped at size 11 with the limit `W − 24` into `r` lines, line `j` at `(bx + 12, count line y + 14 × (j + 1))`, opacity 0.7. The **cards start** at `y + 10 + 18 × h + 2 + 14 + 14 × r + 8`, at `x = bx + 12`, **stacked, one under the other, 8 apart**.
  The block's own height is the cards' start, below `y`, plus the heights of the cards and 8 between two cards, plus 12 (an empty block is its heading, its count line and 12).
  It is a rounded rectangle, corner radius 8, 1 wide, fill `#f8fafc`, outline `#cbd5e1`; the **Ungrouped block** has the outline `#64748b`, **dashed**, `4 3`.
- **The rows.** Blocks stand in rows of at most **four**, left to right then wrapping: block `k` of a row is at `x = 32 + k × (W + 16)`; the first row is at `y = frame.y + 64`. **Every block of a row is as high as the tallest block of the row**; the next row starts **16** below it.
- **The drawing order** is all the blocks, then all the cards, block by block, then the caption, then the notes of the drawing.

## 6. The caption

The **caption** is a rounded rectangle `(32, bottom + 24, estimate + 16, 28)`, corner radius 6, 1 wide, fill `#f8fafc`, outline `#94a3b8`, where `bottom` is the bottom of the last row and `estimate` that of the text at size 13.
The text is `g groups, n notes, p pins` at `(40, bottom + 24 + 19)`, size 13, weight 600: `g` counts the groups (not the Ungrouped block), `n` all the notes drawn, also those in the Ungrouped block, and `p` the notes that have a pin;
the words are `group`, `note` and `pin` when the number is 1. The count lines of section 3 are the only other derived values.

## 7. Notes and themes

A note of the drawing stands at `x = (right edge of the blocks) + 24`, `y = frame.y + 64`, 220 wide and as high as the note; the next note is 20 below. The right edge of the blocks is `32 + (c − 1) × (W + 16) + W`, where `c` is the number of
blocks in the first row. The pale fills follow the theme: a night or high-contrast theme maps a pale fill to its dark equivalent and text takes the view's text colour; the places do not change.

## 8. What the drawing does not say

The drawing shows what the author wrote. It does not say that the groups are agreed or that they are the only sensible groups, it does not rank or score a group or a note, it does not count a pin as a vote and does not find notes that mean the same.
It does not move a note from its group and never gives a note another number. The warnings of the rules file are diagnostics; the picture is the same with or without them.

## 9. Worked examples, recomputed by a test

All come from the conformance cases `affinity-*`, tested by `rendering-affinity.test.mjs`, which recomputes every number below, and every item of the other cases, from this chapter, not from the code.

1. **The smallest record** (`affinity-small`): one group, `Reminders`, with `Text them` (contributor `Ana`) and `Card on the desk`. The block is 224 wide at `(32, 64)`. Its heading is one line, so the cards start at
   `64 + 10 + 18 + 2 + 14 + 0 + 8 = 116`. The first card is `10 + 16 + 17 + 4 + 14 + 10 = 71` high at `(44, 116)`; the second is `10 + 16 + 17 + 10 = 53` high at `(44, 195)` (`116 + 71 + 8`). The block is
   `52 + 71 + 8 + 53 + 12 = 196` high and the caption is at `(32, 64 + 196 + 24 = 284)`, `200.8` wide, and reads `1 group, 2 notes, 0 pins`. The cards are numbered `#1` and `#2`.
2. **The full record** (`affinity-full`): three groups of 3, 3 and 2 notes. `Reminders` has a remark that wraps into two lines, so its cards start at `64 + 10 + 18 + 2 + 14 + 28 + 8 = 144`; its cards are `88`, `112` (a contributor and a tag) and `102` (a pin of two lines) high,
   at `y = 144, 240, 360`, so the block is `80 + 88 + 112 + 102 + 16 + 12 = 410` high, and **all three blocks are 410 high** and stand at `x = 32, 272, 512`. Two notes (`#4` and `#8`) name `Reminders` and two (`#2` and `#8`) name `Easier to change`,
   so both count lines read `3 notes (+2 also)` and `Getting there` reads `2 notes`. Note `#8` carries two tags and stays in `Getting there` with its number. The caption is at `y = 64 + 410 + 24 = 498`: `3 groups, 8 notes, 2 pins`.
3. **Numbers and the Ungrouped block** (`affinity-ungrouped`): `Written first, outside` is written first, so it is `#1`, but its block comes after `Reminders`, which holds `#2` and `#3`; `Written last, outside` is `#4`. The Ungrouped block is dashed
   and stands at `x = 272`; the row is `196` high (the tallest card of the Ungrouped block is the `71` of the note with a pin) and the caption, at `y = 284`, reads `1 group, 4 notes, 1 pin`.
4. **Also** (`affinity-also`, `affinity-also-match`, `affinity-also-own`, `affinity-also-unknown`): in `affinity-also-match` the note `Text them` has the text `  easier TO change , Getting there, EASIER to change ` and so two tags (the third name repeats the first),
   drawn as `also: easier TO change` and `also: Getting there`; it is `10 + 16 + 17 + 4 + 20 + 4 + 20 + 10 = 101` high, so the three blocks are `52 + 101 + 12 = 165` high, and `Easier to change` and `Getting there` each read `1 note (+1 also)`.
   A name that is the note's own group (`affinity-also-own`) or matches no group (`affinity-also-unknown`) is drawn as a tag and is counted nowhere.
5. **Many groups** (`affinity-many-groups`): six groups fill a row of four blocks at `x = 32, 272, 512, 752` and a row of two. The second group has two notes, one of them five lines long, so the first row is `246` high; the second row starts at `64 + 246 + 16 = 326`,
   its blocks are `135` high, and the caption is at `y = 326 + 135 + 24 = 485`. The numbers run on in the order written, `#1` to `#7`.
6. **Long text** (`affinity-long-note`, `affinity-long-word`): a long note, contributor, pin reason and tag wrap inside the card, which grows, and the blocks of its row grow with it; a word wider than the space inside a card makes every card, and so every block, wider:
   in `affinity-long-word` the word's estimate rounds up to `579`, so `w = 599` and `W = 623`.
7. **No note, an empty group** (`affinity-no-notes`, `affinity-empty-group`): a group with no note is its heading and `0 notes`, `10 + 18 + 2 + 14 + 8 + 12 = 64` high in `affinity-no-notes`; the caption there is `1 group, 0 notes, 0 pins`, at `y = 152`.
8. **Wrong shapes drawn as written** (`affinity-group-in-group`, `affinity-note-in-note`, `affinity-unknown-kind`, `affinity-duplicate-group`, `affinity-duplicate-note`): the inner group is a block after the others, the inner note is the next card after its holder, an unknown kind is drawn as written,
   and two groups or notes of the same text are both drawn, each with its own number.
9. **The night theme** (`affinity-dark`): the colours change and nothing else.

## Open points for the owner

1. **Words in other languages.** The numbers `#n`, the words `From:`, `Pin:`, `also:`, `Ungrouped`, `notes`, `also` and the caption words are fixed English words in the drawing. A reader's language is not yet applied to
   them; DDN has no general way to translate words drawn inside a picture (the same open point as for the earlier process types). The headings, remarks, notes, contributors, pin reasons and tag names are the author's and are drawn as written.
2. **The picture is moved right when something lies left of the margin.** The rule for the amount belongs to the view and is not written here.
3. **A view with no element draws nothing.** The caption needs at least one element (a group, a note or a note of the drawing) to be drawn.
4. **The text of a note of the drawing** can land away from the note's own bounds in the conformance scenes (a known fault of the generic note code, not of this profile); no case of this chapter uses one.
5. **Not in this version:** live sessions, voting (a pin is never a ballot), consensus claims, rankings, automatic clustering, moving notes.
