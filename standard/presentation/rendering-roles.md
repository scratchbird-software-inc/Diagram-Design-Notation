# Rendering: the role table

**Status: part 5 of the rendering specification, for the owner's review.** Parts 2 to 4 refer to values that belong to a
role: the type code under the icon, the role's own colours, the outline width, the icon, and, for a relation, its line colour,
width, pattern and marks. This part is the table of them, **generated from the reference code**, and a test keeps it current.

- `reference/roles.md`: every element role (393) and every relation role (193) as a table;
- `reference/roles.json`: the same data.

## 1. Element roles

| Column | Meaning |
| --- | --- |
| Code | the type code printed under the card's icon (card chapter, section 7) |
| Shape | the kind of outline: `card` (the card of part 2), `activity` (rounded, radius 12), `note` (folded corner), `profile` (drawn by the shape function of part 3, with its silhouette in brackets), `frame` |
| Fill | the role's own fill colour |
| Colour | the role's own stroke and symbol colour |
| Width | the outline width (1.2 unless the role says otherwise) |
| Icon | the icon of the card (part 1 of the icon table, `standard/codex/role-icons.json`) |

A card takes **fill** from the author's `background.color` when one is set, otherwise from this table; its **outline and
icon colour** from the author's `symbol.color`, otherwise from this table; its **outline width** from the author's
`border.width` or `symbol.width`, otherwise from this table (card chapter, section 8).

## 2. Relation roles

| Column | Meaning |
| --- | --- |
| Colour | the line colour |
| Width | the line width (standard 2) |
| Pattern | the dash pattern, `stroke-dasharray`; empty means a solid line |
| Start, End | the mark at the source and at the target end: `none`, `arrow`, `diamond`, `triangle` and others; how each mark is drawn is in the relations part |

A relation's own setting in a view (colour, width, pattern, marks) replaces these values.

## 3. What the test proves

`rendering-roles.test.mjs` regenerates the table from the reference code and compares it with the files, so a change to a
role's colour, code or marks fails until `node tooling/website/build-role-reference.mjs` is run; it also checks that every
element and relation role is present, and that the values used by the worked example of part 2 (a table role is `TBL`, fill
`#EDF3FC`, colour `#285EA8`) are in the table.

## Open points for the owner

None: this part states what the code already does.
