# Vision aids in diagrams

This chapter describes what a conforming renderer does so that a diagram stays readable for people with low vision
or colour-vision differences. The reference implementation is:
- themes, the reader override and contrast repair: `themeInfo`, `contrastRatio` and the theme steps of
  `resolveProperties` in `project/ddn/packages/defaults/src/index.ts`;
- the high-contrast drawing step: `highContrast` in `project/ddn/packages/presentation/src/vision-aids.ts`;
- the SVG title and summary: `sceneSummary` in `project/ddn/packages/viewer/src/core.ts`.

## High-contrast themes

`high-contrast-light` and `high-contrast-dark` are registered themes (property `style.theme`). They set colours like
any theme. They also change the drawing after layout, without moving anything:

| | `high-contrast-light` | `high-contrast-dark` |
|---|---|---|
| Background and surface | `#ffffff` | `#000000` |
| Text (ink) | `#000000` | `#ffffff` |
| Lines and outlines | `#000000` | `#ffffff`, accents `#ffe600` |
| Line and outline widths | × 2 | × 2 |
| Chart series colours, in order | `#0072B2` `#C24A00` `#007A5A` `#A8458A` `#000000` `#8A6100` `#3D6E99` | `#56B4E9` `#E69F00` `#2FCB9C` `#F0E442` `#E58CC4` `#FF7A33` `#FFFFFF` |

- **Series colours.** These are a colour-blind-safe set (after Okabe and Ito). Each one reaches at least 4.5:1
  against the theme's surface. Series *n* uses colour *n* in place of the standard chart colour *n*.
- **Meaning without colour.** Each series also gets its own pattern, so series stay distinct without colour.
  - **Lines** (and the outlines of see-through filled series, such as radar and area series): dash styles, in order: solid, `8 4`, `2 3`, `10 3 2 3`, `4 4`, `12 6`, `6 2 1 2`.
  - **Bars:** hatching in the surface colour, 6 px apart, in order: none, 45°, −45°, horizontal, vertical,
    crossed diagonals, grid.
- **Other lines.** A line or outline with less than 7:1 contrast against the surface (such as a grey frame) is
  drawn in the theme's line colour.
- **Background lines.** A line drawn light on purpose (less than 3:1 against white, such as a grid line) keeps its
  width, so it does not compete with the drawing's own lines, which are doubled.
- **Text.** Any text that has less than 7:1 contrast against the theme's surface is drawn in the theme's ink.
- **Limits.**
  - Pie and donut slices and solid filled areas keep the series colours, with no hatching. Their labels carry the
    values.
  - The shaded side faces of 3-D bars keep their original shades.
  - A legend swatch is a filled square, so for line series it shows that series' hatching rather than its dash
    style. Each series still has its own pattern.

## Dark themes on drawn surfaces

Matrices, tables, canvases and panels paint their cells with fixed light colours. Under a theme marked dark (`dark`,
`night`, `high-contrast-dark`) a renderer maps those colours to the theme, after layout and before the
high-contrast step. Nothing moves.

| Colour in the drawing | Where | Becomes |
|---|---|---|
| Fill lighter than 0.97 | rectangles and paths | the theme's **surface** |
| Fill lighter than 0.85, up to 0.97 | rectangles and paths (a stripe, a header) | the theme's **background** |
| Text darker than 0.25 | text | the theme's **ink** |
| Line lighter than 0.6 | outlines and rules | the theme's **line colour** |

"Lighter" is relative luminance (WCAG 2): 0 is black and 1 is white. The rule applies only when the colour is `#rgb`
or `#rrggbb`. `none`, `transparent` and any other value are left alone. Mid-tone and dark colours are left alone too:
series colours, accents and a colour the file chose, such as a dark green cell. A pale colour the file chose, such as
a cell background of `#fef9c3`, is lighter than 0.85 and follows the table, so its text stays readable.

Other themes are not changed. Cases 625 to 630 of the conformance set draw this.

## Text contrast repair

Every item's text must reach 4.5:1 contrast (WCAG 2 AA, normal text) against the item's own fill. This applies in
every theme, and whenever both colours are `#rgb` or `#rrggbb`.

- **Repair.** If the text falls short, it is drawn in whichever of the theme's ink, black or white contrasts most
  with the fill. The fill is not changed.
- **Warning.** If the file set either colour itself (in the file or a stylesheet), the verifier warns with
  `DDN-CONTRAST-LOW`. The warning names both colours, the ratio and the colour used instead.

Because the repair is part of the drawing rules, every renderer gives the same result for the same file.

## The reader's display aid

A viewer may draw a file in a high-contrast theme for one reader. For example, the reference viewer does this
when the reader's display preference, or their computer (`prefers-contrast: more` or `forced-colors: active`),
asks for high contrast. It uses `high-contrast-dark` for a dark display and `high-contrast-light` otherwise.

- **Scope.** The reader's theme replaces the file's theme and its colours, including colours the file set itself.
  A reader who needs high contrast needs it most where a file chose its own colours.
- **Not part of the file.** The file is unchanged. Builds, published pictures and exports draw the file's own
  theme, unless the reader asks an export to include what is on screen.
- **Live.** When the setting changes, the drawing is redrawn at once.

## Screen readers

A rendered SVG has:
- a `<title>`: the titles of the views it shows;
- a `<desc>`: a summary listing how many items and connections it shows, then every item's label and every
  connection's label, each list in alphabetical order. Chart items' labels include their values.

Each item also keeps its own `<title>`. In the viewer, every item can be reached from the keyboard and has an
accessible role and label. The semantic outline lists the same items.
