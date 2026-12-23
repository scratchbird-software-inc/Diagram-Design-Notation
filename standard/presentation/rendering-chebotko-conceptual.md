# Rendering: Chebotko conceptual models

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code (`chebotkoPlace`, `chebotkoHalf`, `chebotkoArcLine` and the Chen
renderer `chen` in `graph-profiles.ts`) and the conformance cases whose names begin `chebcon-` (cases 1727 to 1738). It applies to the profile `chebotko.conceptual@1`. Everything that is not
changed here is as in `rendering-chen.md`: the entity box, the attributes hanging below it, the key underline, the weak and identifying outlines, the cardinality text `(min,max)`. This chapter
changes four things that the Chen chapter lists as open points: **where the entities stand, where a relationship diamond stands, how wide a diamond and an attribute oval are, and where the
cardinality texts stand.** The aim: no line passes through an entity, no text is drawn over a line or over another text, and every authored text is drawn whole.

## 1. When this chapter applies

When the view has at least two entities (elements that are not relationships) and **no** relationship has more than two participants (`x_nary.ends` empty). Otherwise (one entity, or an n-ary
relationship, which the profile reports as an error) the placement and the sizes are those of `rendering-chen.md`.

## 2. The order of the entities

The entities stand in **one row**. With the entities numbered 0 to n-1 in the order written, and every relationship that joins two written entities giving a pair (a, b):

- with **at most 7 entities**, the order is the permutation with the **smallest sum of |position(a) - position(b)|** over the pairs; of the permutations with the same sum, the first one in the dictionary
  order of the written numbers (so an unrelated model keeps the written order);
- with **more than 7**, the order is a walk: start at entity 0, visit it, then (in the order the relationships were written) the entities joined to the one just visited, depth first; the next
  entity not yet visited (in the written order) starts a new walk.

## 3. Sizes

- An **attribute oval** is 48 high and `max(135, ceil(e(title, 13)) + 30)` wide, where `e(text, size)` is the label estimate of `rendering-labels.md` section 2 (never narrower than the font). Its **span** is
  `max(oval width + 20, the sum of the spans of its own attributes)`. The span of an entity is the sum of the spans of its attributes (at least 155).
- A **diamond** has the half width `hw = max(58, ceil(e(caption, 11) / 2) + 24)` and the half height `hh = hw x 32 / 58` (58 and 32 for a short caption: the 116 x 64 diamond of `rendering-chen.md`).
- The entity box is as `rendering-chen.md` section 1 sizes it (280 wide, as high as the card sizing gives).

## 4. The row

The **footprint** of entity i is `F_i = max(width_i, span_i)`. Neighbours i-1 and i have their **centres** `max((F_i + F_(i-1)) / 2 + 80, (width_i + width_(i-1)) / 2 + need)` apart, where
`need = 300`, or `2 x hw + 150` when a straight relationship (section 5) between them has a diamond wider than 150. All centres lie on **one horizontal line**: the line through the middle of the
tallest entity. The leftmost item is then moved right to 32 from the view's left edge (`rendering-chen.md` section 5).

## 5. A relationship between neighbours

The **first** relationship written between two entities that stand next to each other is **straight**: the diamond is centred on the middle of the two centres (on the row's centre line); a line runs
from the diamond's left and right tips to the edges of the two entities; the cardinality text of each end is centred midway between the two ends of its line, its baseline 5 above the row's centre line.

## 6. Every other relationship: above the row

A relationship between entities that are not neighbours, a second relationship between the same two entities, and a relationship of an entity with itself are drawn **above the row**.

**The level.** Arcs are taken shortest first (the distance of their entities in the row; equal ones in the order written). An arc's **range** is from the smallest to the largest of its two centres and of
the diamond's two edges (a self relationship: its centre plus and minus 60). It gets the lowest level 0, 1, 2, ... on which no arc already placed has a range that overlaps it (touching is not overlapping).
The diamond's centre is at `x` = the middle of the two entity centres and `y = top - 80 - 110 x level`, where `top` is the top edge of the tallest entity.

**The lines.** Each end of an arc is a line from the **edge of the diamond** (the point where the line to the target leaves the diamond: `1 / (|dx| / hw + |dy| / hh)` of the way) to a point on the
**top edge of the entity**. Where several lines meet one entity they stand side by side, 34 apart (or closer when the box is too narrow), centred on the entity's centre, in this order from the left:
the lines that go to entities on the left, the longest first; the two ends of a self relationship; the lines that go to entities on the right, the shortest first.

**The cardinality texts.** For each end, the candidates are the points 0.3, 0.4, 0.5, 0.6, 0.7, 0.2 and 0.8 of the way along the line from the diamond. At a candidate the text is centred **above**
the line (its box ends `6 + |slope| x w / 2` above the point, `w` being the width of the text) when the line is shallower than 45 degrees, and **beside** it, outside, `w / 2 + 8` from it, when it is steeper.
The first candidate where the text box (grown by 2) meets **no other line of an arc and no other text of an arc** is used; if there is none, 0.3.

**The top of the row.** With L levels, the top of the tallest entity is `64 + 80 + (L - 1) x 110 + hh_max + 12` below the view's top (or `64` with no arc), so the highest diamond (and its line) stand
64 below the view's top.

## 7. Worked example (case `chebcon-triangle`, recomputed by a test)

User, Video and Tag, with `uploads` (User to Video), `tagged with` (Video to Tag) and `follows` (User to Tag). The smallest sum is 4 (User, Video, Tag: 1 + 1 + 2; Video, User, Tag also gives 1 + 2 + 1 = 4), and
of equal sums the first in the written order wins: User, Video, Tag. `uploads` and `tagged with` are straight. `follows` is above the row, on level 0, with its diamond centred over Video and its two lines meeting the tops of User and Tag.
No line passes through Video and no text meets a line.

## Open points for the owner

1. **One row.** A model with many entities is wide (about 600 per entity). A wrapped layout would need a rule for relationships between rows.
2. **A relationship with attributes is not drawn.** The renderer draws attributes of entities only (and of attributes); members of a relationship are listed in no way. This is as in `rendering-chen.md`.
3. **Estimated widths.** Sizes use the label estimate, which is wider than the font, so the ovals and diamonds have a little extra room.
4. **The other Chen profiles are unchanged** (`chen.basic@1`, `chen.binary@2`, `chen.nary@3` keep the placement and sizes of `rendering-chen.md`, with its open point 2).
5. **Lines of different arcs can cross** (A to C and B to D). Texts and diamonds are kept clear, lines are not re-routed.
6. **The drawn words** of the diagram are fixed English; the texts of a model are drawn as written.
7. `max many` may be written bare or in quotes: the language reads both as the same text, and any other text is an error. No Chebotko code reads the value differently.

`standard/conformance/cases.json` holds every case of this chapter (`chebcon-`, cases 1727 to 1738); `project/tests/ddn/verification/rendering-chebotko.test.mjs` recomputes the order, the row and the arcs from the text above.
