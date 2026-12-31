# Geography and plain x/y geometry

Owner direction, 3 December 2026 (Phase 1, item 1.6). This governs how
`geo.outline@1`, `geo.symbols@1` and `geo.choropleth@1` draw supplied GeoJSON.
It describes what is drawn: shapes at coordinates. There is no geocoding,
routing, tiling, map-service request or spatial inference. Geography is
explicit local GeoJSON or a supplied asset.

## Projection methods (`projection.options.method`)

| Method | Coordinates | Notes |
|---|---|---|
| `mercator` (default) | longitude/latitude | Latitude limited to ±85.05112878° |
| `equirectangular` | longitude/latitude | |
| `albers` | longitude/latitude | Standard parallels 29.5° and 45.5° |
| `orthographic` | longitude/latitude | The far hemisphere is clipped |
| `equalEarth` | longitude/latitude | Šavrič et al. forward equations |
| `cartesian` | plain x/y | See below |

Geographic methods require longitude in −180…180 and latitude in −90…90.
Polygons and lines that cross the antimeridian are split there. A graticule
(`graticule true`) draws meridians and parallels.

## Cartesian

`cartesian` draws plain finite numbers in one unit, with no coordinate system:
floor plans, site layouts, rack and machine drawings, or spatial data stored
without a reference system.

- **y points up**, as in mathematics, GeoJSON planar data and spatial
  databases. A larger y is drawn higher on the page.
- Both axes use one scale, and the drawing is fitted to the frame, so a square
  stays square.
- There is no range check, wrapping, antimeridian handling or graticule.
- Source coordinates are kept exactly. For display only, coordinates are
  divided by the largest absolute value so that extents stay finite for values
  near the largest representable number.
- `geo.symbols@1` reads its symbol positions from data columns `x` and `y` by
  default (`longitude` and `latitude` under geographic methods).

## Geometry

Every method draws `Point`, `MultiPoint`, `LineString`, `MultiLineString`,
`Polygon`, `MultiPolygon` and `GeometryCollection`, inside `Feature` and
`FeatureCollection`.

- Points are small dots. Lines are stroked with no fill and need at least two
  coordinates. Polygon rings are closed with at least four coordinates.
- **Polygon holes use the even-odd rule**: an inner ring (a lake, a courtyard)
  is left unfilled.
- Collections may nest up to 32 levels. A feature's id (or `properties.name`)
  applies to every geometry inside it.
- At most 100,000 coordinates are drawn in one view.

The gallery example is `website/examples/basics/115-cartesian-floor-plan.sbnd`.
