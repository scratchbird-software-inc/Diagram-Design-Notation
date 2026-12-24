# Rendering: the shapes of the roles

**Status: part 3 of the rendering specification, for the owner's review.** It says how the shape of each element role is
drawn. Part 1 (`rendering-foundations.md`) defines coordinates, primitives and text; part 2 (`rendering-card.md`) the card.
The per-role geometry is **generated from the reference code** and checked by a test, so it cannot disagree with the viewer:

- `reference/shapes.md`: every role's primitives as formulas of the box, roles with the same geometry grouped;
- `reference/shapes.json`: the same data, with colours, and the raw drawings at two box sizes to compare against.

## 1. What a shape is

The shape function takes a role, a **box** (x, y, w, h), a title (empty in the reference), a fill and a stroke colour, a stroke
width (standard 1.5), and the profile. It returns primitives, in the order they are painted. Where it is used:

- a graph profile draws an element with it (the profile then adds compartments, labels and marks: later parts);
- the native card (`ddn@1` and its kin) calls it for the roles whose name starts with `flow.`, `state.`, `uml.` or `dfd.`
  (a hand-drawn `flow.process` too: the hand-drawn look redraws the finished shape, see `rendering-handdrawn.md`), and draws every other role as a card, `activity` or `note` (part 2);
- the role catalogue draws every role with it, in a box of 150 by 90 (80 by 80 for the round roles).

The role contracts give each role its colour (`fill`, `stroke`); the shape function never chooses a colour.

## 2. The primitives the shapes use

| Name | Primitive |
| --- | --- |
| box | `rect` at the bounds, with `rx = ry = 0` unless a corner radius is given; paint fill, stroke, width |
| rounded(b, r) | a path with corner radius `r' = min(r, w/2, h/2)`: `M x+r',y H x+w−r' Q x+w,y x+w,y+r' V y+h−r' Q x+w,y+h x+w−r',y+h H x+r' Q x,y+h x,y+h−r' V y+r' Q x,y x+r',y Z` |
| oval | `ellipse` inscribed in the bounds |
| line(a, b) | the path `M a L b`, no fill |
| polygon(points) | the path `M p1 L p2 … Z` |
| label | `text`, one run, font key `sans`, weight and size as stated |

## 3. The families

Every role belongs to one family; the generated list gives each role's numbers. The families, with the rule that makes their
numbers, and an example from the list (the numbers below are the generated ones, `w` and `h` the box):

| Family | Rule | Example role and numbers |
| --- | --- | --- |
| Rectangle | one `box` at (0, 0, w, h) | `analysis.role` (68 roles) |
| Rounded rectangle | `rounded` with radius 12 (activities and tasks) or 5 (cards) | `agent.agent`: radius 12 |
| Ellipse | one `oval` at (0, 0, w, h) | `chen.attribute` |
| Diamond | the polygon (w/2, 0), (w, h/2), (w/2, h), (0, h/2) | `flow.decision` |
| Hexagon | (20, 0), (w−20, 0), (w, h/2), (w−20, h), (20, h), (0, h/2) | `flow.preparation` |
| Document | `M0,0 H w V h−10 C 0.66w,h−26 0.4w,h+10 0,h−8 Z` | `flow.document` |
| Cylinder | a body path with curved ends (control points 4 above the top and 4 below the bottom edge, ends 12 in) and an `oval` (0, 0, w, 24) for the top | `flow.storage` |
| Open store | three lines: the top edge, the bottom edge and the left edge | `dfd.store` |
| Folded corner | a polygon with its top-right corner cut by 16, and the fold line | `flow.dataobject` |
| Package | a `box` (0, 14, w, h−14) and a tab `box` (0, 0, min(90, 0.4w), 14) | `uml.package` |
| Node | a `box` (0, 12, w−12, h−12) and two 12-pixel side polygons | `uml.node` |
| Actor | see section 4 | `uml.actor` |
| Round markers | an `oval`, filled or ringed, no text | `state.initial`, `state.final` |
| Bars | a `box` (0, h/2 − 5, w, 10) | `state.forkjoin` |
| Card | the core card: see section 5 | `activity`, `table` and the other core roles |

The reference list is the authority for the exact path of each: the families above only name them.

## 4. Shapes with a number that is not a plain formula

A coordinate that depends on a minimum or on text layout is not of the form `c + k·w + k·h`. The generated list marks such
roles; the rules:

- **Actor figure** (`uml.actor`, `vsm.operator`, `c4.person`, any role whose silhouette is `actor`): `r = min(16, h/6)`,
  `yy = y + r + 5`. The head is an ellipse of radius `r` centred at (cx, yy), with `cx = x + w/2`. The body is the line
  from (cx, yy+r) to (cx, y + 0.65h); the arms a line from (cx−24, max(yy+r+5, y+0.4h)) to (cx+24, the same y); the legs
  two lines from (cx, y+0.65h) to (cx∓24, y+0.8h). The name is a label at (cx, y+h−3), size 13, centred.
- **Package tab** width is `min(90, 0.4 w)`.
- **Text inside a shape** is wrapped by a simple rule, not by the measured width of part 1: a **character-count
  measure**, `0.6 × size × (number of characters)`, is used by the glyph function. In the centred label the line holds at most
  `max(8, floor((w − 24) / (0.56 × size)))` characters; lines are filled word by word; the lines are centred on the box
  centre with a step of 1.2 times the size and a baseline offset of size/3. In the core card the type code and the title use
  `cardTextLayout` with the same character-count measure. This is **not** the Inter measurement of part 1, and is listed
  under the open points.

## 5. The core cards drawn by the shape function

The 68 core roles (those without a dot in their name) are drawn by the shape function as a card when a graph profile or the
catalogue asks for them: a rounded rectangle of radius 5, an icon box at (x+10, y+10, 19, 19) holding the role's icon, the
type code from x+10, y + 38 + 11 i (size 9, weight 600) and the title centred. Their number of primitives depends on how the
text wraps, so they are not in the formula list. The native card of part 2 is a different drawing of the same roles.

## 6. What the reference proves

The test `rendering-shapes.test.mjs` regenerates the reference from the reference code and compares it with
`reference/shapes.json` and `reference/shapes.md`: a change in a shape's drawing fails it until the files are regenerated
(`node tooling/website/build-shape-reference.mjs`). A third program checks its own shape for a role by drawing it in the
box of any size and comparing each number with the formula (and each primitive's paint with the file).

## Open points for the owner

1. **The character-count measure** in section 4 differs from the measured text of part 1. A shape's label could use the real
   measure, and then the shapes become identical on every machine; today the glyph labels depend only on the character count,
   which is identical on every machine already. Decide whether to keep it (simple, exact) or to move to measured text.
2. **Colours** are in the role table part, not here.
3. **The 136 exceptions** are 68 cards and 68 roles with text- or minimum-dependent numbers; their rules are listed in section 4
   and 5. Should any of them be changed to a plain formula (for example the actor's minimum)?
