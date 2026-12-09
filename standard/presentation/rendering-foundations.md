# Rendering foundations

**Status: first part of the rendering specification, written for the owner's review.** It is generated from, and checked
against, the reference viewer. The goal of the whole specification is that two programs with no shared code draw the same
graphic from the same DDN. This part covers what every later part relies on: the coordinate system, the scene a viewer
draws, how each drawing primitive becomes pixels, and what a viewer must decide before it can draw any text.

## 1. Coordinates

- The drawing space is **logical pixels**. The x axis points right and the **y axis points down**. Angles are in degrees and
  turn clockwise on screen (the direction of a positive SVG `rotate`).
- At a zoom of 1, one logical pixel is one CSS pixel (1/96 inch). A zoom of `z` draws every length `z` times larger. A
  point of type size is 4/3 of a logical pixel, so 6 pt is 8 logical pixels at zoom 1.
- The scene's bounds (x, y, width, height) are the viewBox of the output. Nothing is drawn outside them.
- Every length in the scene (positions, sizes, stroke widths, font sizes) is in logical pixels, and scales with the zoom
  together, except where a part of this specification says otherwise (for example a tile's legibility floor).

## 2. The scene

The result of laying out a view is a **scene**: an ordered list of **items**. An item is one element, relation, group, view
frame or note, and has:

| Part | Meaning |
| --- | --- |
| `occurrence` | A stable identity of this drawn occurrence (an element appearing twice has two). |
| `layer` | A name used to group items for tools: `views`, `frames`, `relations`, `content`, `annotations`, others by profile. It does **not** change the drawing order. |
| `bounds` | The item's box. Used for hit testing and routing, not for painting. |
| `transform` | Six numbers `[a b c d e f]`; the identity unless a profile sets it. |
| `clip` | An optional box; everything the item draws is cut to it. |
| `primitives` | The ordered drawing instructions of the item (section 3). |

**Drawing order:** items are drawn in the order of the list, each item's primitives in their own order, later over earlier.
A viewer must not reorder.

## 3. Primitives

There are four kinds. Each carries a `paint`: a set of the SVG presentation attributes named below, written exactly as SVG
writes them. Any other paint key is not drawn.

**Paint keys that are drawn:** `fill`, `fill-rule`, `stroke`, `stroke-width`, `stroke-dasharray`, `stroke-linecap`,
`stroke-linejoin`, `opacity`, `fill-opacity`, `stroke-opacity`, `rx`, `ry`. A value that contains `url(`, `expression(`,
`<` or `>` is replaced by `none`.

| Kind | Drawn as |
| --- | --- |
| `path` | An SVG `path` with the data `d`. |
| `rect` | An SVG `rect` at the bounds, **with a corner radius of 4** unless the paint gives `rx` and `ry`. |
| `ellipse` | An SVG `ellipse` inscribed in the bounds: centre (x + w/2, y + h/2), radii (w/2, h/2). |
| `text` | An SVG `text` element holding one `tspan` per run (section 4). |
| `image` | An SVG `image` in the bounds, `preserveAspectRatio` `xMidYMid meet` (scaled to fit, centred, aspect kept). A missing asset is drawn as a grey box (`#e5e7eb`, outline `#94a3b8`). |

Fill and stroke default to the SVG defaults (a path with no `fill` is filled black; a primitive with no `stroke` has no
outline). The profiles always state both.

## 4. Text

A `text` primitive has runs. Each **run** has the text, a position (x, y), a **font key** and a style.

- **(x, y) is the left end of the baseline** for `text-anchor start`, the centre of the baseline for `middle`, and the right
  end for `end`.
- **Style keys that are drawn:** `font-size` (logical pixels, default 16), `font-weight`, `font-style`, `font-variant`,
  `text-decoration`, `text-anchor`, `fill`, `opacity`.
- **`rotate`** (degrees): the first run's value turns the whole text about that run's own (x, y), as SVG
  `transform="rotate(a x y)"`.
- A run whose text contains the line break U+2028 is drawn one line per piece, each line 1.25 times the font size below the
  one before it.
- Text is **never wrapped by the viewer**: the layout has already chosen the lines, and each line is its own run.

### 4.1 The font and the measurement (owner decision 2026-12-07: option A)

Layout depends on how wide text is: a card's width, where a label breaks and where a connector label sits all follow from
measured widths. So the font and the measurement are fixed by this specification, not left to the computer.

**The standard font.** The font key `sans`, the default for all diagram text, is **Inter**, from the font files bundled with
DDN: `Inter-Variable.woff2` (upright) and `Inter-VariableItalic.woff2` (italic), release `353b61b9f4430d5f420d56605a6e7993e0941470`
of https://github.com/rsms/inter, SIL Open Font License 1.1. The files are identified by their SHA-256 in
`project/ddn/assets/fonts/manifest.json`; a program must use those exact files. `serif`, `mono` and `handwriting` are Source
Serif 4, JetBrains Mono and Caveat from the same manifest. A diagram that names another font draws and measures with it, and
is outside this guarantee.

**Variable font axes.** The weight axis (`wght`) is set from the run's `font-weight` (400 normal, 700 bold, other values as
given, 100 to 900). The optical-size axis (`opsz`, Inter's own range 14 to 32) is **automatic**
(owner decision 2026-12-07): it equals the font size in logical pixels, held to the range 14 to 32. A glyph's width therefore
changes a little with the size it is drawn at, and a program must interpolate the font's variations (the `HVAR` and `gvar`
tables) for the weight and the optical size at that size. The italic file is used for
`font-style italic` and `oblique`.

**Text width.** The width of a string at a size and a weight is: the sum of the horizontal advance widths of its shaped glyphs, in the font's
units, times the size divided by the units per em, with the font's default OpenType features on (kerning and standard
ligatures) and no letter or word spacing. The string is shaped as one run in its own direction.

**Proof.** The conformance set carries, for each of the four fonts, the width of a fixed list of strings at 16 pixels in
weights 400 and 700, so a program can check its measurement before it lays anything out. **Where the files come from.** The font files are too large to be inside every single-file page, so a viewer loads them from the
font pack that sits beside it (`ddn-fonts.js`, as it does for every bundled font). A viewer that cannot load the files may
still draw with another font; it then is not conformant, and says so in its output (the reference viewer shows a notice).

## 5. Colour and theme

- A colour is written as the SVG/CSS colour the profile gives (`#rrggbb`, `#rrggbbaa`, a named colour). The viewer passes
  it through unchanged.
- **Diagram colours do not depend on the interface theme.** The interface (toolbar, panels) has its own six themes; the
  diagram keeps the colours its profile and the DDN give. The **paper** (the area behind the diagram) is the view's
  `background.color` when one is declared and is not `none` or `transparent`; otherwise the fill of the view's frame when
  that has one; otherwise `#ffffff`.
- A role's colours (fill, stroke, text) come from the role's contract in `standard/codex/role-contracts.json`, then the
  profile's defaults, then the properties on the view, the element and its appearance (the standard resolution order of
  `standard/` chapter on properties).

## 6. The conformance set

The conformance set is in `standard/conformance/` (see its `README.md`): 100 small DDN files and, for each, the scene the reference
code draws, so a program can compare its own output item by item, and `widths.json`, the width in Inter of every string the
cases measure, which is the proof of section 4.1. Further cases come with the chapters for the other diagram families.

## Open points for the owner

1. **`opsz` is automatic** (decided). It costs third parties the variable-font interpolation above; the conformance width
   tables exist to prove it.
2. Whether the `rect` corner radius of 4 (added by the viewer, not by the profiles) should stay as the standard or become an
   explicit paint value in every `rect` the profiles write.
3. Whether a diagram that declares no paper should follow a dark interface theme (today it stays white, as section 5 states).
4. **Implementation.** Option A needs the viewer to make Inter its default font, always load it, pin `opsz`, and show the
   notice when it cannot. The specification is written as if that is done; the code change is a separate pull request.
5. **The browser rounds text widths.** The viewer measures text with the browser's canvas. With text hinting on (the default of
   Chromium on Linux), the width of every string is a whole number of pixels (`Alpha` at 16 px, weight 600 is 45, but the sum of
   the font's advances is 44.492), so the viewer's layout depends on the user's browser and system settings and can differ by up
   to half a pixel per string from this specification and from the conformance widths. A fix would measure at a large size and
   scale (with the optical size fixed to the real size), or measure with the font's own tables; either is a change to the viewer.
