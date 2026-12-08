# Rendering: relations, lines and marks

**Status: part 6a of the rendering specification, for the owner's review.** A relation is drawn as a **line** (a route, a
colour, a width and a dash pattern) with a **mark** at each end, and a label. This part fixes the **style of the line** and the
**marks**: how each is chosen and how each mark is drawn. **How the route itself is found** (the orthogonal, curved and
string routers, crossings, parallel lines) and **how labels are placed** are the next parts (6b and 6c); the role table (part
5) gives each relation role's own colour, width, dash pattern and marks.

## 1. The rule for an author's setting

Several properties below are read with one rule, called **styled(key, fallback)**:

1. If the relation's appearance, or the relation itself, states the property, its value (the resolved value, with the
   view's and the type's defaults) is used.
2. Otherwise, if the property has a value that did not come from the standard defaults (it came from a file, a style sheet or
   a theme), that value is used.
3. Otherwise `fallback` is used. A value that the standard defaults supply is ignored when it is one of the plain defaults
   (`#fff`, `#ffffff`, `transparent`, `#475569`, `#1f2933`, `solid`, `none`, `classic`, `1`, `1.5`, `0`), so that a role's own
   value is not hidden by a generic standard.

## 2. The line

For a relation of role `R` with the role's values `colour`, `width`, `pattern`, `start`, `end` (part 5) and the relation's
**marks** list (`forbidden`, `tentative` and others):

```
stroke colour = styled("stroke.color",  forbidden ? "#b91c1c" : tentative ? "#64748b" : R.colour),   else "#475569"
stroke width  = styled("stroke.weight", styled("stroke.width", R.width)),                             else 1.5
dash          = styled("stroke.dash",   forbidden or tentative ? "6 4" : R.pattern ?? (dashed ? "6 4" : ""))
```

`dashed` is true for a role that is a dependency or a refinement (the role names containing `dependency`, `realization`,
`include`, `extend`, `import`, `access`, `merge`, `manifest`, `deploy`, `application`, the SysML relations `allocate`,
`derive`, `satisfy`, `verify`, `refine`, `trace`, `copy`, `master`, requirement relations, `messageflow`, `petri.testarc`,
`bpmn.association`), for a reply message, and for a return. The dash value is written as: a list of numbers joined by spaces;
`dotted` is `2 3`; `dashed` is `6 4`; `solid` or empty is no dash; any other text is used as it stands.

A relation marked `forbidden` also has **three short strokes across its middle**: the middle segment of the route is found
(the segment between the two route points around the middle of the list), its centre `m` and direction angle `θ`; three lines,
each from `m + t·(cos θ, sin θ) − 9·n` to `m + t·(cos θ, sin θ) + 9·n` for `t = −5, 0, 5`, where `n = (−sin θ, cos θ)`, width
2, in the stroke colour.

## 3. The marks

The mark at each end is found by the first of these that gives a value, for the source end and for the target end:

1. the endpoint's own `mark` in the relation's endpoint qualifiers, or the property `properties.source_mark` or
   `properties.target_mark`;
2. the endpoint's `navigable`: `open` when true, `none` when false;
3. `styled("stroke.source_mark")` or `styled("stroke.target_mark")` with the role's `start` or `end` as the fallback, where the
   role's names are changed: `diamond` is drawn as `filled-diamond`, `hollow_diamond` as `diamond`, `filled_triangle` as
   `filled-triangle`;
4. for the target end only, by the role: `triangle` for `uml.generalization` and `uml.realization`, `filled` for
   `uml.extension`, `circle` for `petri.inhibitor`, `none` for the plain association-like roles (names matching `assoc`,
   `uml.link`, `commpath`, `family.partner`, `network.attaches`, `fbd.wire`, `ladder.series`, `bpmn.conversationlink`), otherwise
   `open`;
5. `sysml.composition` has `filled-diamond` at the source when it has none.

Two views replace the marks: in a **dimensional star** the `ref` role is `many` at the source and `one` at the target (unless
the relation says otherwise); in an **entity-relationship (crow's foot)** view each end is `zeromany`, `many`, `zeroone` or
`one`, from the end's minimum and maximum (`max` many: `zeromany` when `min` is 0, else `many`; otherwise `zeroone` when `min`
is 0, else `one`).

Two roles add a drawing of their own: a `bpmn.messageflow` has a `circle` at its source end as well, and a `vsm.einfo` has a
zigzag line drawn over its route (from the start, to 12 before and 10 below the middle, to 12 after and 10 above the
middle, to the end).

## 4. How a mark is drawn

A mark is drawn at the end of the line, **at the end point, turned to the direction in which the line arrives**: the
direction from the line's last interior point towards the end. `reference/marks.md` (generated from the reference code, and
checked by a test) gives every mark in the frame of the line it ends: the tip is the origin, the line arrives along the
positive x axis, and positive y is on the line's right-hand side. To draw a mark on a line arriving at the point `(x, y)` from
the direction `(−cos θ, −sin θ)`, take each point `(u, v)` of the reference drawing to
`(x + u·cos θ − v·sin θ, y + u·sin θ + v·cos θ)`.

The marks, with the number of standard relation ends that use each:

| Mark | Drawing |
| --- | --- |
| `open` (the default, also any unknown name) | two strokes from the tip back 12 and out 6 on each side |
| `triangle` | a closed triangle, tip at the end, base 13 back and 14 wide, white fill |
| `filled`, `filled-triangle` | the same triangle filled with the stroke colour |
| `diamond`, `filled-diamond` | a diamond, 20 long and 12 wide, white or filled |
| `circle`, `filled-circle` | a circle of radius 5 centred 5 back |
| `one`, `zeroone`, `many`, `zeromany` | the crow's foot family: bars and a foot, with a circle of radius 5 for the zero forms |
| `port`, `junction`, `range`, `lollipop`, `socket`, `xcircle` | as in the generated reference |

The mark's lines use the stroke colour and a width of 1.5 (the line's own width is not applied to a mark).

## 5. What the test proves

`rendering-relations.test.mjs` regenerates the mark reference from the reference code and compares it with the files, and
checks that every mark name a relation role uses, after the three renamings of section 3, is a mark the renderer knows.

## Not yet specified (the next parts)

- **6b, the route:** the orthogonal router and its clearance, the curved and string routes, the direct line, crossings
  (the gap in a line that crosses another), parallel lines, the planned view-wide routing, and continuations.
- **6c, labels:** where a relation's label, number and legend entry are placed, and the label boxes that avoid each other.
- **The specialised connectors** of the graph profiles (sequence messages, timing, flows) belong with their profiles.

## Open points for the owner

1. **Section 1, rule 3** hides some standard values (`1.5`, `0`, `#475569` and others) behind a role's own value; this is
   what the code does, and it means an author who writes exactly `1.5` as a width does not override a role's width of 2.
   Keep, or make an authored value always win?
2. **A mark's width** is fixed at 1.5 and ignores the line's width; a heavy line has light marks. Keep, or follow the line?
