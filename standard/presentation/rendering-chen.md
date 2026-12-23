# Rendering: Chen entity-relationship diagrams

**Status: diagram-family chapter 4 of the rendering specification, written for the owner's review.** It is generated from, and
checked against, the reference code (`chen` in `graph-profiles.ts`) and the conformance cases whose names begin `chen-`. It applies
to the profiles `chen.basic@1`, `chen.binary@2` and `chen.nary@3`. Entities are placed by the layout; their attributes hang below
them in a fixed fan; each relationship is a diamond at the middle of the entities it joins.

**Chebotko conceptual models** (`chebotko.conceptual@1`) draw with this renderer but place the entities, the diamonds and the cardinality texts, and size the attribute ovals and the diamonds, by `rendering-chebotko-conceptual.md` (the open points 1 and 2 below do not apply to them). The other Chen profiles are as written here.

## 1. The entities and their place

An element of the view that is not a relation is an **entity** (for example the role `entity`). It is drawn by the role's glyph and
card (`rendering-card.md`, `rendering-roles.md`), with only its title inside: its members are not listed there, they become
attributes (section 3). The box is nevertheless as high as the card sizing gives it for its members: 72 with none, and in the
conformance cases 76.8 + 28.8 for each member (105.6, 134.4, 163.2, 192 for one to four).

The entities are placed by the layout (`rendering-layout.md`) with the settings of every profile view, except for the two gaps:

| Setting | Value |
| --- | --- |
| `algorithm` | `layout.algorithm`; when it is not set or is `auto`, `layered` |
| `direction` | `layout.direction`, else `right` |
| `columns` | `layout.columns`, else 3 |
| `gap` | **the widest attribute span + 80** (below), whatever the view says |
| `row_gap` | **360**, whatever the view says |

The widest attribute span is the largest of 240 and the **span** of every entity (section 3), so an entity's attributes never run
under a neighbour's. There are no links for the layout in a Chen view, except the first two ends of each relationship.

## 2. The entity

A **weak** entity (`x_chen.weak`) has a second outline: a box with no fill, inset 5 from each side of the entity's bounds, drawn on
top of the entity.

## 3. Attributes

The attributes of an element (an entity, or another attribute) are its **direct members**: the member elements whose parent
(`parent`, or `content.parent`) is that element or is not given, in the order of the members. The **span** of an element is the width
its attributes take: at least 155, or the sum of the spans of its direct members, whichever is larger. A chain of more than 8 levels,
or a member that is its own ancestor, has the span 155 and its attributes are not drawn (the warning `chen-attribute-depth`).

A row of attributes under an element with the bounds P and the direct members m₁ … mₙ of spans s₁ … sₙ, total S:

- the row starts at `cursor = P.x + P.width / 2 − S / 2`;
- attribute i is the ellipse `(cursor + (sᵢ − 135) / 2, P.y + P.height + 70, 135, 48)`, and `cursor` grows by sᵢ;
- its **line** is drawn first: from the point where the line between the two centres leaves P, to the point where it enters the
  attribute (a point on the rectangle of each: the centre plus the offset to the centre of the other, scaled so that it just reaches
  the edge); colour `#475569`, width 1.5;
- the **ellipse** is filled white, outlined `#64748b`, width 1.3, dashed `5 3` when the attribute is **derived** (`x_chen.derived`);
- **multivalued** (`x_chen.multivalued`): a second ellipse, no fill, inset 4 from each side of the first;
- the **title** is centred at `(x + 67.5, y + 29)`, size 13, underlined when the attribute is a **key** (`x_chen.key`, or
  `content.key` equal to `primary`);
- **partial key** (`x_chen.partial_key`): a dashed line (`4 3`, colour `#475569`, width 1) from `(x + 18, y + 34)` to
  `(x + 117, y + 34)`;
- the attributes of the attribute follow, as a row under it, in the same way.

## 4. Relationships

A relation joins its two ends, and, for an n-ary relationship, the elements named in `x_nary.ends`, each once. With fewer than two
entities it is not drawn. With the **centres** of the participants' bounds, the diamond's centre `(x, y)` is their mean. Then:

- the **diamond** is the polygon `(x, y − 32), (x + 58, y), (x, y + 32), (x − 58, y)` (116 × 64);
- an **identifying** relationship (`x_chen.identifying`) has a second diamond, no fill, `(x, y − 27), (x + 50, y), (x, y + 27),
  (x − 50, y)`;
- for each participant, in order, a **line** from the diamond to the participant, each leaving the rectangle of the one toward the
  centre of the other, and, for a binary relationship, its **cardinality** `(min,max)` at `((x + px) / 2, (y + py) / 2 − 5)`, size 11,
  where `x_chen.from` is for the first end and `x_chen.to` for the second, written `(min,max)` with `?` for a value not given, and
  nothing when neither is given; for a third or later participant that text is the `role` and the `multiplicity` of its
  `x_nary.ends` entry, joined by a space;
- the **caption** (the relationship's label, `rendering-labels.md`) centred at `(x, y + 4)`, size 11, when it is visible.

The bounds of the relationship are the diamond and the participants' centres, grown by 12.

## 5. The final shift

After all this, if the leftmost item is less than 32 from the frame's left edge, every item moves right until it is exactly 32. The
shift is part of the item's transform, so the coordinates of the primitives are before it (the conformance scenes carry both). The
view's own shift (`rendering-sequence.md`, section 1) then applies.

## 6. Worked examples, recomputed by a test

All come from the conformance cases `chen-*`, tested by `rendering-chen.test.mjs`.

1. **An entity with three attributes** (`chen-entity`): the spans are 155 each, S = 465, so the row starts 232.5 left of the
   entity's middle; the attributes are 135 × 48, 155 apart, and 70 below the entity's bottom (`64 + 163.2 + 70 = 297.2`).
2. **Kinds of attribute** (`chen-attribute-kinds`): the key is underlined; the derived one has a dashed outline; the multivalued
   one has a second ellipse inset 4 (127 × 40 at +4, +4); the partial key has the dashed line at `y + 34`.
3. **A composite attribute** (`chen-composite`): `address` has two attributes, so its span is 310 and the row of the entity is
   155 + 310 = 465; its own two attributes are in a row under it, 70 below its bottom (`268.4 + 48 + 70 = 386.4`).
4. **A relationship** (`chen-relationship`): the entities are 600 apart (280 + the gap 320, the attribute span being the minimum
   240), so the diamond is at their middle, with the points `(472, 84.8)`, `(530, 116.8)`, `(472, 148.8)`, `(414, 116.8)`, and the
   cardinalities `(0,many)` and `(1,1)`.
5. **An identifying relationship** (`chen-identifying`) draws the second diamond; a **weak entity** (`chen-weak`) the second box.

## Open points for the owner

1. **The row gap is 360 and the column gap follows the widest entity**, so a view with one wide entity spreads all the others.
2. **A relationship's diamond is at the mean of its participants**, so with three or more it can fall on top of another entity.
3. **The attribute lines are straight and can cross** the lines of neighbouring attributes in a deep composite attribute.
4. **The view's own `layout.gap` and `row_gap` are ignored** by a Chen view (section 1).
5. **The entity box grows with its members** (section 1) although they are drawn as attributes below it, so an entity with many
   attributes is a tall box with only its title in it.
