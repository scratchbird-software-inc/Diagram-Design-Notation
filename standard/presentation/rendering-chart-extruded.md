# Rendering: extruded charts (`iso` and `depth`)

**Status: data-chart chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`extrudeChart` in `data-isometric.ts`, and the depth checks of `drawChart` in `data-charts.ts`) and the conformance cases whose
names begin `chart-iso`. It applies to the **bar, area, pie, donut and treemap** marks of `chart.basic@1` (and to the profile
`chart.treemap@1`, whose mark is the treemap). The flat chart, its records, bindings, colours, legend and caption are those of the
chapters of each mark (`rendering-chart-bar.md`, `-line.md` section 5, `-pie.md`, `-hierarchy.md`); **extrusion is a pass over the
finished flat chart**, so this chapter says only what it adds. `iso` on a graph view, the week numbers of an `iso` calendar
(`rendering-chart-dense.md`, section 4) and the three levels of an `iso` sunburst (`rendering-chart-hierarchy.md`) are other
treatments and are not described here.

## 1. What `iso` does

- **`iso: true`** (the value `true` and nothing else) asks for depth. Any other value, or no `iso`, draws the flat chart; `depth` is then
  ignored.
- The flat chart is drawn **first and unchanged**: every mark keeps its place, size, colour and text. The top faces of the extrusion
  *are* the marks of the flat chart, so a viewer reads values from them exactly as it would from the flat chart. Depth carries no
  value and no identity: the walls cannot be selected and name nothing but their mark.
- Then, for each **mark item** (an item of the chart not owned by the view: the axes, the legend and the caption are owned by the view
  and are not extruded) that has a depth other than 0, **depth faces** (walls) are added behind it (sections 2 to 6) and put before the
  marks in the drawing order (section 7).
- **The marks that can be extruded are `bar`, `area`, `pie`, `donut` and `treemap`.** For any other mark the chart is drawn flat (and
  the verifier says `Option iso does not apply to line` and so on: `iso` and `depth` are admitted for these five marks only).
- **A chart that cannot be drawn** (an error message instead of the chart: for instance a bad depth, section 3) is not extruded.

**The direction.** The depth runs **up and to the right**, 30 degrees above the horizontal, as in an isometric drawing. For a depth
`D` (in the units of the chart, the same as its pixels):

```
dx = D × √3 / 2        (to the right, 0.8660254 D)
dy = −D / 2            (upwards: the y axis of the scene points down)
```

A point `(x, y)` of a top face has its back at `(x + dx, y + dy)`.

## 2. A rectangle

A bar (and each tile of a treemap, section 4) is a filled rectangle `(x, y, w, h)` with `right = x + w` and `bottom = y + h`. Its depth
face is **one path**, the outline of the rectangle together with its back, which is the six points

```
M x,y  L x+dx,y+dy  L right+dx,y+dy  L right+dx,bottom+dy  L right,bottom  L x,bottom  Z
```

(the top edge going back, the back edge, the right edge coming forward, then the bottom edge along the front, and back to the start).
The front rectangle drawn over it hides the part of the path that lies behind the rectangle, so what is seen is the top and the right
side. The path is painted as the rectangle was painted, **except** that the fill is the **shade** of the rectangle's fill
(section 7) and the stroke is `none`: its other paint (`opacity`, `fill-opacity`, `rx`, `ry`, `stroke-width`) is kept. A negative bar (below
zero) is a rectangle like any other: its wall also goes up and to the right of **its own** rectangle (`chart-iso-bar-negative`).

The wall is an item of its own, with the target and the source of the bar's item, `hitTargets` empty, the item's occurrence suffixed
`:depth` and the accessible label of the bar followed by ` depth face`. Its bounds are the bar's with `y + dy`, `width + dx` and
`height − dy` (the bar's own bounds do not change).

## 3. The depth

- **`depth: <number>`**, from 0 to 2000, is the depth of every mark; without `depth` it is **18**. A number outside 0 to 2000, or that is
  not a number, is refused by the verifier (the schema, and `DDN-CHART-OPTION`: `Chart extrusion depth must be a channel name or a finite number between 0 and 2000`).
- **`depth: "<channel>"`** (a binding written as the others, for example `metadata.x_record.d`) is the depth **of each record**,
  read from the same record the mark was drawn from. **Every record must give a finite number from 0 to 2000**, or the chart is
  replaced by the message `Every extrusion depth must be finite and between 0 and 2000` (`DDN-CHART-DEPTH`, `chart-iso-error-depth`).
- **A depth of 0** gives that mark **no wall**. A chart whose depths are all 0 has no wall at all, is drawn as the flat chart, and keeps
  the caption of section 7 (`chart-iso-zero`).

## 4. Rectangles: bars, grouped and stacked bars, treemap tiles

Every filled rectangle of a mark item has its wall as in section 2: the bars of each series of a grouped or stacked chart
(`chart-iso-bar-group`), and **each tile of a treemap, the group tiles and the leaves alike** (`chart-iso-treemap`; a group tile is
drawn first, so its wall is first, and the walls follow the tiles in the order of the flat chart). A rectangle without a fill, `none`,
or `transparent`, has no wall; text and images never have one. An item that holds several filled rectangles (a legend swatch is not one:
the legend is owned by the view) gets one wall item with one path for each of them.

## 5. Areas

An area item's wall is **a ribbon along its upper edge**, not a copy of the whole area (repeating a translucent area would darken its
fill). The flat area is the closed path of its `n` upper points followed by its `n` lower points (the baseline, or for a stacked area
the edge below it). The ribbon takes **the first half of the numbers of the path read in pairs**: the `n` upper points `P₀ … Pₙ₋₁`, and is

```
M P₀ L P₁ … L Pₙ₋₁  L Pₙ₋₁+(dx,dy)  …  L P₀+(dx,dy)  Z
```

painted with the shade of the area's fill, stroke `none`, **`fill-opacity` 0.65** and the area's own `opacity` (`chart-iso-area`,
`chart-iso-area-stack`: each series has its ribbon, in the order of the series). The line along the edge, drawn without a fill, has no
wall. The wall item's bounds are those of the area item, moved as in section 2.

## 6. Pies and donuts

A slice (a sector, or a ring sector for a donut, with its hole) is a filled path, which is not a rectangle; its wall is **a stack of
twelve copies of the slice**, in the shade of its fill and with stroke `none`, each translated by a part of `(dx, dy)`:

```
copy k (k = 12, 11, …, 1):   translate( dx × k / 12 ,  dy × k / 12 )
```

painted **from k = 12 (the farthest) to k = 1 (the nearest)**, each as an item with the occurrence of the slice suffixed `:depth:k`, no
hit targets, the transform of the slice with the translation added and **the bounds of the slice unchanged** (`chart-iso-pie`,
`chart-iso-donut`: 12 items for each slice). The slice and its hole are not changed, so a donut's hole shows what is behind it. The
labels, which are text, have no copy. The same stack is made for any other filled path or ellipse of a mark item that is not an area.
The number twelve does not depend on the depth.

## 7. The order, the sheet, the colour, the caption

- **Order.** The items of the flat chart, in their order, with the walls inserted as one block **immediately before the first item that
  is not owned by the view** (the first mark): so the axes (and a legend drawn before the marks) stay behind the walls, the walls of
  all the marks come in the order of the marks (for a pie, all twelve copies of the first slice, then those of the second, and so on),
  then every top face, and then whatever followed the first mark in the flat chart (a legend or a caption drawn after the marks).
  If there is no item owned by the view before the first mark, the walls come first.
- **The sheet.** The greatest depth of any mark `Dmax` (the marks with depth 0 count 0; a mark counts even if it has no filled shape) widens the
  chart: the bounds of the drawing grow by `Dmax × √3 / 2` to the right and by `Dmax / 2` above, so **the sheet is `Dmax × √3 / 2` wider**
  (975.588 for 960 and a depth of 18) and **as high as before**. Nothing else moves: the plot, the axes and the legend stay where they were.
- **The shade of a colour.** A fill written `#rrggbb` has each of its three channels multiplied by **0.62**, rounded (halves up), and
  is written `#rrggbb` again in lower case (`#337DB7` is `#204e71`); `rgb(r, g, b)` is multiplied the same way and written
  `rgb(r,g,b)`; **any other notation** (`#rgb`, a name, `rgba(…)`, `hsl(…)`) is shaded to `#475569`.
- **The caption.** A bar or an area chart with `iso: true` has one more caption under the chart, in the place of the others:
  `Top faces preserve the value scale; depth is a presentation setting.` (a depth of 0 keeps it). Pies, donuts and treemaps keep their
  own captions.

## 8. What the pictures do not settle

- **A wall can leave the sheet.** The walls go above and to the right of the plot. The sheet grows to the right but **not upwards**: the tallest
  bar reaches the top of the plot (y = 108), so the top of its wall is at `108 − D / 2`, and **a depth above 216 puts it above the sheet**
  (y below 0). This chapter does not say what a viewer shows there (open point 1).
- **The shade of unusual notations** is one grey (section 7); a chart written in `#rgb` or in names loses its colours in the walls (open point 2).
- **The twelve steps** of a curved wall leave visible steps from a depth of about 100 (open point 3).
- **Lighting is fixed:** the depth always goes up and to the right and the shade is always 0.62; there is no light source setting.
- **Not pinned by a case:** `chart.quality@1` bars and areas and the profile `chart.treemap@1` use the same function (the catalogue says that
  quality charts with several series get a column or a ribbon for each point); no conformance case pins them. A mark of another profile with
  `iso` (a histogram, say) is refused by the verifier, and drawn flat.

## 9. Worked examples

1. **Extruded bars** (`chart-iso-bar`; Mon 3, Tue 7, Wed 5; the default depth 18): `dx = 15.588`, `dy = −9`. The first bar is the rectangle
   (122.667, 375.429, 212.333, 200.571), its wall is
   `M122.667,375.429L138.255,366.429L350.588,366.429L350.588,567L335,576L122.667,576Z` in `#204e71` (the shade of `#337DB7`), the item's
   bounds are (122.667, 366.429, 227.922, 209.571). The walls of the three bars come first (after the axes), then the three bars, then the
   caption of section 7. The sheet is 975.588 wide (960 + 15.588) and 710 high. A depth of 40 (`chart-iso-bar-depth`) gives
   `dx = 34.641`, `dy = −20` and a sheet of 994.641.
2. **A depth for each bar** (`chart-iso-bar-channel`; depths 10, 0 and 30): Mon's wall has `dx = 8.66`, `dy = −5`; Tue has no wall; the sheet
   is wider by the greatest, `30 × √3 / 2 = 25.981` (985.981).
3. **A pie** (`chart-iso-pie`; 30, 20 and 50): the first slice has twelve copies from translate (15.588, −9) down to (1.299, −0.75) in
   `#204e71`, then the same for the second (`#205e44`) and the third (`#6b3f23`): 36 wall items, then the three slices as in the flat pie.
4. **An area** (`chart-iso-area`): the ribbon is `M229.333,375.429L496,108L762.667,241.714L778.255,232.714L511.588,99L244.922,366.429Z`,
   `fill-opacity` 0.65. In a stacked area each series has its ribbon.
5. **A depth of 0** (`chart-iso-zero`): no wall, the flat chart's 960-wide sheet, and the caption.
6. **A depth that is not allowed** (`chart-iso-error-depth`; a record with depth 5000): the message of section 3 alone, where the chart
   would be.

## Decisions and open points for the owner's review

1. **Walls that leave the sheet.** Recommendation: leave the picture as it is (a depth above 216 on a full-height bar is a design error), and
   let the verifier warn when a declared depth is above 216; or grow the sheet upwards as it grows to the right.
2. **Shade of other notations.** Recommendation: read `#rgb`, `rgba(…)` and the colour names the chart can write, and shade them like
   `#rrggbb`; today they become a fixed grey.
3. **Twelve steps for every depth.** Recommendation: keep twelve (a fixed number draws the same picture on every viewer), accept the steps
   at large depths, and give a pie a flat side face (a polygon between the arcs) in a later version if the owner wants smooth walls.
4. **No light.** Recommendation: keep one fixed shade and one direction; a light setting would change every viewer.
5. **`chart.quality@1`, `chart.treemap@1`.** Recommendation: add one case each when the quality chapter is revised, so that the series
   rule of the catalogue is pinned.
