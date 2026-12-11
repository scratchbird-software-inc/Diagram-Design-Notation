# Rendering: maps (`geo.outline@1`, `geo.symbols@1`, `geo.choropleth@1`)

**Status: map chapter of the rendering specification, written for the owner's review.** It is generated from, and checked against, the
reference code (`drawGeo`, `projectCoordinate`, `splitAntimeridian`, `splitLineAntimeridian` and `clipHemisphere` in `data-geo.ts`, with
`DataScene.intensity` and `DataScene.caption` in `data-common.ts`) and the conformance cases whose names begin `geo-`. It applies to the three
profiles `geo.outline@1`, `geo.symbols@1` and `geo.choropleth@1`, which differ only in their default `mark`: **one function draws all three**. The records, their
fields, `filter` and `order` are those of `rendering-chart-common.md`, section 2; the frame of the view and the colour ramp are those of
`rendering-chart-common.md`, section 1, and of `rendering-matrices.md`, section 6 (the ramp of the choropleth is the matrix one); the legend of a choropleth is the
intensity scale of `rendering-chart-dense.md`.

## 1. What a map shows, and its settings

A map draws **a geography** (GeoJSON that the file or the host supplies) and, for the two data marks, **records** on it. The settings are in `projection.options`
(the view's over the profile's defaults):

| setting | meaning | default |
| --- | --- | --- |
| `geography` | where the GeoJSON is (section 5) | none: an error |
| `method` | the projection: `mercator`, `equirectangular`, `albers`, `orthographic`, `equalEarth` or `cartesian` | `mercator` |
| `mark` | `outline`, `symbol` or `choropleth` | `outline` for `geo.outline@1`, `symbol` for `geo.symbols@1`, `choropleth` for `geo.choropleth@1` |
| `graticule` | draw the lines of longitude and latitude (never with `cartesian`) | `false` |
| `records` | the records the data marks draw (as in `rendering-chart-common.md`) | none |
| `x`, `y` | the field of the record that gives the **key** and the **value** of a choropleth, or the **longitude** and the **latitude** of a symbol | choropleth: `region`, and `value` (the `value` setting is read when `y` is not set); symbol: `longitude` and `latitude` (`x` and `y` with `cartesian`) |
| `size` | the field that gives the area of a symbol | none: every symbol has radius 4 |
| `unit` | the text that follows the legend of a choropleth | none |
| `filter`, `order` | as in `rendering-chart-common.md` | |

**Checks, in this order.** Each replaces the map by its message (one text at (40, 82), `rendering-chart-common.md`, section 1), except where the section says otherwise:

1. a `method` or a `mark` that is not in the lists: `Unsupported geographic projection <method>.` or `Geographic marks are outline, symbol or choropleth.` (the file is refused at the opening, so these are guards);
2. the geography does not parse or is not supplied, or is not valid GeoJSON, section 5;
3. more than 100,000 coordinates: `Geography exceeds 100,000 coordinates.`;
4. nothing visible in the projection: `No supplied geometry is visible in this projection.` (`geo-invisible`).

## 2. The projections

A longitude λ and a latitude φ (degrees, converted to radians) become a point `(u, v)` of a plane in which **v grows downward** (the sign is already that of the page); the plane is then fitted to the view (section 3).

| `method` | `(u, v)` |
| --- | --- |
| `cartesian` | `(x, −y)`: the coordinates are plain numbers, **y up**, no range (section 3) |
| `equirectangular` | `(λ, −φ)` |
| `mercator` | `(λ, −ln tan(π/4 + φ′/2))`, φ′ being φ limited to ±85.05112878° |
| `equalEarth` | with `θ = asin(√3/2 · sin φ)`: `u = 2√3 · λ · cos θ / (3 · (1.340264 − 0.243318 θ² + 0.006251 θ⁶ + 0.034164 θ⁸))`, `v = −θ · (1.340264 − 0.081106 θ² + 0.000893 θ⁶ + 0.003796 θ⁸)` |
| `orthographic` | `(cos φ · sin λ, −sin φ)`; a point with `cos φ · cos λ < −10⁻¹⁰` is on the far side and has **no position** |
| `albers` | the conic with the parallels 29.5° and 45.5°: `n = (sin 29.5° + sin 45.5°)/2`, `c = cos² 29.5° + 2n · sin 29.5°`, `ρ = √(max(0, c − 2n · sin φ)) / n`, `ρ₀ = √c / n`; `(ρ · sin(nλ), ρ · cos(nλ) − ρ₀)` |

The orthographic globe is always centred on (0°, 0°) and Albers on the meridian 0°: there is no setting that turns them (open point 2).

## 3. Fitting, and the order of drawing

`(x₀, y₀, W, H)` is the **map area**, the allocated area of the view: (32, 58, 896, 590) in the conformance set. Let `U` and `V` be the lowest and highest `u` and `v` (the **extent** of
the points that are fitted; with one value only, or the same value twice, it is widened to `value ± max(0.5, 1 % of |value|)`, in the units of the plane, so a single point is drawn at the centre).

- the **points that are fitted** are those of all the geometry whose latitude is inside the range of the projection: ±85.05112878° for Mercator, −60° to 85° for Albers, all for the others (and every point for `cartesian`); if there are none, all the points that
  have a position;
- `fit = min((W − 80) / (U₂ − U₁), (H − 110) / (V₂ − V₁))`;
- a point is drawn at `x = x₀ + (W − (U₂ − U₁) · fit) / 2 + (u − U₁) · fit`, `y = y₀ + 30 + (H − 100 − (V₂ − V₁) · fit) / 2 + (v − V₁) · fit`.

So the map is centred, with at least 40 clear at the left and the right, 35 above and 75 below the area it is fitted in. With `cartesian` the coordinates are first divided by `largest = max(1, the greatest |coordinate|)` so that very large numbers stay finite; one scale serves both axes.

**The items, in this order:** the **graticule** (one item, `Graticule`, when `graticule` is set and the method is not `cartesian`), then **one item for each geometry** in the order of the GeoJSON (a feature is one geometry, so one item; the geometries of a `GeometryCollection` are one item each, all with the feature's `id`), then the **legend** (a choropleth: section 6; sized symbols: section 7),
then the **symbols**, then the **caption**.

**A feature's item** (so, a geometry's) has the bounds of the **whole map area** (not of the feature), the name `id` (or `Geographic feature`) followed by `: value` for a choropleth feature that has one, the matching record as target (otherwise the geography or the view) and its contributors. Its primitives, in this order:

- for each polygon one path (all its rings, outer first, each `M p₀ L p₁ … Z`, joined: `fill-rule: evenodd`, so a ring inside another is a hole), stroke `#8DA0B8` 1 wide (`#D5DFEB` 0.8 wide for a choropleth), fill white `#FFFFFF`, or for a choropleth feature that has a value the colour of the value;
- for each line one path `M p₀ L p₁ …`, stroke `#8DA0B8` 1.5 wide, no fill;
- for each point a circle of radius 3, fill `#94a3b8` with a white outline 1 wide.

**The graticule** is, below the features, the meridians every 10° from −180° to 180° (each one path through the latitudes −80° to 80° every 2°, the points that have a position only) and the parallels every 10° from −80° to 80° (each through the
longitudes −180° to 180° every 2°, **cut where a point has no position**), all stroke `#94a3b8`, 0.5 wide, opacity 0.4.

**The caption** is the item `Chart explanation`, text at `x = x₀ + 16`, size 11, `#53657D`, line height 16, wrapped to `W − 32`, the first baseline at `max(y₀ + H − 10, the lowest bottom of any item + 20)` — 668 here, as every feature has the whole area — and reads
`<method>; <n> geographic features; <what the marks mean>.` (`n x/y features (y up)` with `cartesian`), the meaning being `outlines are geographic boundaries` (`outlines are drawn shapes` with `cartesian`), `color encodes value; unmatched features are neutral` (choropleth), `symbols mark supplied coordinates`
or `symbol area encodes <the last dotted part of size>` (symbols).

## 4. The antimeridian and the horizon

Longitudes are **not wrapped for the plane**: a ring is first **cut at ±180°**. Its longitudes are made continuous (each longitude is moved by multiples of 360° to lie within 180° of the one before it), the ring is
copied at the offsets −720°, −360°, 0°, +360° and +720°, each copy is clipped to the strip −180° to 180° (a Sutherland–Hodgman clip on the two meridians, the crossing latitude by linear interpolation), and every part with three points or more is a polygon of its own
(`geo-antimeridian`: one ring becomes two pieces, one at each edge). A line is cut where two longitudes differ by more than 180°, at the edge of the side it leaves, and restarts at the opposite edge at the same latitude (`geo-line-antimeridian`). `cartesian` cuts nothing. The fit of section 3 uses the points **as written, before they are cut**, so a piece cut at ±180° can lie outside the fitted extent: in `geo-antimeridian` the ring is fitted between −170° and 170° (x = 72 to 888) and its two pieces reach x = 48 and 912.

With `orthographic`, a ring is also **clipped to the near hemisphere**: a point is visible when `cos φ · cos λ ≥ 0`; where an edge passes from visible to hidden, the crossing is found by **40 bisections** of the edge in longitude and latitude. A **line** keeps only runs of visible points
(a run of fewer than two points is dropped, and the line is *not* cut at the horizon but at its last visible vertex); a **point** that is hidden is dropped (`geo-hidden`: the far polygon has an item with an empty path, since nothing of it is visible).

## 5. The geography and the GeoJSON

`geography` names the source: a JSON list `["<file>", "<name>"]`, a text `<file>::<name>` (split at the **last** `::`), or just a name (a name in the file of the view). The source is the record of that file whose id or name is the name, or an `asset` whose path is the name.
The GeoJSON is taken from, in this order: the geography the host supplied for that record; the bytes of the asset; the field `metadata.x_record.geography` of the record; the geography the host supplied under the text; the text itself when it begins with `{`. A **text** is
parsed as JSON (`Geography must be valid supplied GeoJSON.`); nothing at all is `Declared geography is unavailable; supply local GeoJSON.` (`geo-missing`, `geo-badjson`).

**GeoJSON:** a `FeatureCollection` (its features), a `Feature` (its geometry, with the feature's `id`, else `properties.name`, else the empty text), a `GeometryCollection` (its geometries) or a geometry: `Point`, `MultiPoint`, `LineString`, `MultiLineString`,
`Polygon`, `MultiPolygon`. Nesting deeper than 32 is `GeoJSON nesting exceeds 32 levels.` These are errors, each replacing the map by its message:

- a coordinate that is not two finite numbers: `GeoJSON coordinates must be finite numbers.`; a longitude outside −180 to 180 or a latitude outside −90 to 90 (not with `cartesian`): `GeoJSON longitude/latitude must be finite and within range.` (`geo-range`);
- a line with fewer than two coordinates: `A GeoJSON line requires at least two coordinates.` (`geo-short-line`);
- a ring with fewer than four coordinates or not closed (first ≠ last): `GeoJSON polygon rings must be closed with at least four coordinates.` (`geo-open-ring`);
- any other type: `Unsupported GeoJSON geometry <type>.` (`geo-geometry-error`).

## 6. The choropleth

Each record has a **key** (field `x`, default `region`, read as text) and a **value** (field `y`, else `value`). A key that occurs twice, or a value that is not a finite number, is the error `Choropleth keys must be unique with finite values.`, which replaces the map (`geo-choropleth-duplicate`, `-text`).
A feature takes the record whose key is its `id`.

- the **domain** is the lowest and highest value of **all the records** (matched or not), widened as in section 3 when they are equal; a feature's fill is the colour of its value on the **blue ramp** `#E5F0FB → #225784` (`rendering-matrices.md`, section 6), `t = (value − low) / (high − low)`;
- a feature **without a record** is drawn with a white fill, and the warning `DDN-GEO-UNMATCHED` `No record matches feature <id>.` is reported; a **record without a feature** gives the warning `Record <key> has no geographic feature.` (`geo-choropleth-gaps`);
- the **legend** is the item `Intensity scale` at (x₀ + 64, y₀ + 18 − 12): 20 swatches 6 wide and 10 high (swatch *i* in the colour of `interpolate(low, high, i / 19)`) from `x = x₀ + 64`, and the text `low → high` (five significant digits, then ` unit`) at `(x₀ + 64 + 130, y₀ + 18)`, size 11.

## 7. Symbols

For each record, in order: the position is its longitude `x` and latitude `y` (`x` and `y` with `cartesian`, divided by `largest`). A longitude outside ±180 or a latitude outside ±90 (not with `cartesian`), a value that is not finite, or a `size` that is negative or not finite is an
error for **that symbol only** (`Geographic symbols require valid lon/lat and nonnegative finite size.`, `Cartesian symbols require finite x/y and nonnegative finite size.`): the symbol is not drawn and the rest of the map is (`geo-symbols-range`, `-negative`). A symbol with no position (the far side) is not drawn.

- the **radius** is `16 · √(size / the greatest size)` when `size` is set, else **4**; the symbol is a circle, fill `#337DB7` at opacity 0.65, a white outline 1 wide; its item is named `x, y` (the two numbers as written) and has the circle's bounds;
- with `size`, a **scale**, the item `Symbol area scale` with the bounds `(x₀ + 30, y₀ + 2, 320, 36)`: three circles of the same fill at `(x₀ + 50 + 100 i, y₀ + 20)` for `i = 0, 1, 2`, of the sizes `greatest / 4`, `greatest / 2` and `greatest` (radius by the same rule), each with its size written
  (five significant digits) at `(x + 22, y + 4)`, size 11. When no size is positive the greatest size is taken as 1.

## 8. What the verifier checks

The verifier (the `geo` rules of `projection-rules.ts`) reports `DDN-GEO-MARK`, and for the data marks the same record problems as the drawing: for symbols `DDN-GEO-COORDINATE` (not finite, or outside the range unless `cartesian`) and `DDN-GEO-SIZE`; for a choropleth `DDN-GEO-REGION` (no key or a repeated key) and
`DDN-GEO-VALUE`. It reads the fields **as the drawing does** (section 1). A map with no `geography` is *incomplete*. The verifier does **not** read the GeoJSON (it may be supplied by the host), so the errors of section 5, the unmatched warnings and an unavailable geography are found by the drawing only.

**Examples in the gallery** (`examples/basics`): `136-map-islands` (outlines with a graticule on the Equal Earth projection), `137-map-choropleth-inline` (a choropleth with a unit, from GeoJSON written in the file), `138-map-symbols-sized` (sized symbols with the area scale) and `139-map-floor-plan` (a plan in plain coordinates with sized symbols). They
carry their geography in the file, so the checks of the apps do not depend on a supplied file. `map-diagnostics.test.mjs` runs the verifier and the drawing on the same source and `map-diagnostics.browser.mjs` checks the three utilities.

## 9. Worked examples

All come from the conformance cases `geo-*`, tested by `rendering-maps.test.mjs`, which writes the projections out from section 2. The map area is (32, 58, 896, 590).

1. **Outlines in Mercator** (`geo-outline`; A: longitude −20 to 10, latitude 10 to 35; B: 20 to 60 and −20 to 10; C: a triangle): the fitted points span longitude −60° to 60° (`U` from −π/3 to π/3, 2.0944 wide) and latitude −40° to 35° (`V` from `−ln tan(62.5°)` = −0.6527
   to `−ln tan(25°)` = 0.7633, 1.4157 high). `fit = min(816 / 2.0944, 480 / 1.4157) = min(389.6, 339.04) = 339.04`: the height decides, so the map is 710.09 wide and 480 high, its top edge at `58 + 30 + (590 − 100 − 480) / 2 = 93` and its bottom at 573, and longitude −60° is drawn at
   `32 + (896 − 710.09) / 2 = 124.954`. Feature A is `M361.651,254.863 L539.174,254.863 L539.174,93 L361.651,93 L361.651,254.863 Z`, white with a `#8DA0B8` outline; the caption is `mercator; 3 geographic features; outlines are geographic boundaries.` at (48, 668).
2. **A hole** (`geo-hole`): two rings in one path, `fill-rule: evenodd`.
3. **The antimeridian** (`geo-antimeridian`, equirectangular): the ring from 170° to −170° becomes two paths in one item, one at each edge of the map (x 48 to 72 and 888 to 912).
4. **The globe** (`geo-hidden`): the near polygon is drawn; the far one gives an item with an empty path; (`geo-invisible`) with only the far polygon the map is the message `No supplied geometry is visible in this projection.`
5. **A plan** (`geo-cartesian`): the rectangle 400 by 250 fills 768 by 480 (`fit = min(816 / 1, 480 / 0.625)`, the coordinates divided by 400): from (96, 93) to (864, 573); the caption says `cartesian; 2 x/y features (y up); outlines are drawn shapes.`
6. **A choropleth** (`geo-choropleth`; A 10, B 30, C 20): the domain is 10 to 30, A is the first ramp colour, B the last and C the middle; the legend swatches start at (96, 66); `geo-choropleth-one`: one value 10 widens the domain to 9.5 → 10.5.
7. **Symbols** (`geo-symbols-size`; 400, 100, 25): the radii are 16, 8 and 4; the scale shows 100, 200, 400 (`greatest / 4`, `/ 2`, `greatest`) with its circles centred at x = 82, 182, 282 (y = 78) and the numbers at x = 104, 204, 304 (y = 82).

## Open points for the owner's review

1. **A feature's item has the bounds of the whole map**, so every region overlaps every other for selection and the status of a click; the bounds should be the feature's own box. Change?
2. **The globe cannot be turned and Albers has fixed parallels and meridian**: orthographic is always centred on (0°, 0°), and Albers uses the parallels of the United States on the meridian 0°. Add `center` and `parallels` settings?
3. **A feature that is entirely hidden still has an item with an empty path** (`geo-hidden`). Leave it out?
4. **A line on the globe is not cut at the horizon but stops at its last visible vertex**, and a ring is clipped by bisection: a long edge can end a little short of the horizon. Intended?
5. **The domain of a choropleth includes records that match no feature** (`geo-choropleth-gaps`: Z with 5 lowers the scale), and a feature without a record is white, not distinguished from a value that is the lowest. Exclude the unmatched, and use a hatch or a grey for "no data"?
6. **A choropleth with one value is widened to ±0.5** (`9.5 → 10.5`), as the charts do; and a single point on a map is fitted in a plane widened by 0.5 *plane units*, which are radians for Mercator and a unit globe for the globe, so the zoom is not the same across projections. Keep?
7. **The ramp is blue only, with no legend for missing data and no choice of colours** (the matrix heatmap has `colors`, `scale` and thresholds). Offer the same encodings?
8. **The legend text reads `low → high unit`** and the symbol scale gives sizes only, without the field's name. Add the name of the field?
9. **A symbol error stops that symbol only, but a choropleth error replaces the whole map.** Make them alike?
10. **The verifier does not read the GeoJSON** (it may be supplied by the host), so a ring that is not closed is found only when the map is drawn. Check the geography when it is written in the file?
