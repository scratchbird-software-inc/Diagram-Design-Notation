# Symbol presentation

The owner's 24 October 2026 correction extends the unreleased `sbnd_v1.00`
contract. Electrical and other supported notations use their own symbols; an
image symbol does not acquire an SBN card merely because its semantic role has a
card presentation. This is presentation, not a new electrical semantic profile
or a circuit simulator. Native UML symbols retain their existing glyphs.

| Property | Values | Standard default |
| --- | --- | --- |
| `symbol.mode` | `auto`, `card`, `box`, `image`, `text` | `auto` |
| `symbol.shape` | `rectangle`, `rounded`, `ellipse`, `circle`, `diamond`, `hexagon`, `parallelogram`, `trapezoid`, `cylinder`, `document`, `triangle`, `cloud`, `actor`, or `null` | `null` |
| `symbol.like` | a role id such as `flow.decision`, or `null` | `null` |
| `symbol.image` | asset reference or `null` | `null` |
| `symbol.label` | `auto`, `none`, `inside`, `top`, `bottom`, `left`, `right`, `top-left`, `top-right`, `bottom-left`, `bottom-right` | `auto` |
| `symbol.label_gap` | nonnegative logical pixels | `6` |

All six properties are available on shared element definitions and individual
appearances, and in their existing scoped default rules. File settings override
eligible CSS, which overrides versioned defaults; occurrence settings override
shared definition settings. Existing `with` notation is sufficient:

```text
asset ComputerImage as resource from "assets/computer.svg"
    with
        media_type "image/svg+xml"
        intrinsic_size
            width 120
            height 80
element Workstation as object
    with
        symbol.image ComputerImage
        symbol.label bottom-right
view Infrastructure as sbn@1
    use Workstation
```

`auto` uses standalone imagery when `symbol.image` resolves to an asset. It also
recognizes the existing artwork declaration (`metadata.x_icon` on a definition,
with its `background.image` asset). Artwork from `electrical-common@1` defaults
to hidden captions; other standalone image symbols default to a bottom caption.
A background image without that artwork declaration remains a background.
Explicit `symbol.image null` disables inherited imagery and this artwork
fallback; the standard omitted null does not disable the fallback.

`card` explicitly chooses the role's normal presentation. `image` requires a
resolved image asset; a missing or unavailable image produces an actionable
diagnostic instead of silently substituting a generic card. `text` displays the
existing text/note body without a border or opaque background. Its normal
relationships can associate the note with other elements. These modes neither
change semantic identity nor create new relationships.

Image symbols have no card frame, paper, shadow, card metadata or automatic
status chrome. A selected symbol may still have editor selection affordances.
The intrinsic image aspect ratio is preserved. Existing `asset.intrinsic_size`
provides portable dimensions for browser and headless output; when omitted the
browser may discover dimensions from a loaded image, with a square provisional
fallback. Set intrinsic dimensions for deterministic layout before loading.
An explicit appearance size is a fit envelope; connectors use the fitted symbol
body boundary rather than the envelope or outside caption. Transparent margins
inside a supplied image remain part of that image's coordinate extent; tightly
cropped SVG artwork gives precise connections.

Outside labels occupy the eight compass positions relative to that body;
`inside` centers the caption within it. `none` suppresses visible caption text
while preserving the accessible name, selection identity and inspector title.
Caption bounds participate in layout and export bounds, not connector docking.
Label positions apply to standalone image and text presentations. Native/card
presentations retain their profile label conventions; setting these fields does
not relocate their titles. Relations retain their own labels and routing controls.

The compact designer **Symbol & label** form edits the selected occurrence or
shared definition, selects existing image assets, offers each name position and
a gap slider, and applies the staged settings as one authorized, undoable edit.
An untouched form does not materialize default values. Each setting can return
to inheritance independently. The read-only viewer has no editing controls.

P06643–P06650 bind these properties in the codex. CSS names are
`--sbn-symbol-mode`, `--sbn-symbol-image`, `--sbn-symbol-label` and
`--sbn-symbol-label-gap`; selectors remain scoped by method/profile/role.

## Small elements, named shapes and "in the style of" (owner, 7 December 2026)

An SBN element normally draws as a card (a role's presentation, with its type badge and menu), which needs room. Diagrams from
other tools, and many hand-drawn ones, use small plain shapes, shapes without names and shapes with no card at all. Three
additions let a file say that exactly, so every program draws the same picture.

### Box mode

`symbol.mode box` draws the element as a plain labelled shape: no card, no badge, no menu, no checkbox. Setting `symbol.shape`
or `symbol.like` while `symbol.mode` is `auto` also gives a box (declared artwork, `symbol.image`, still wins in `auto`).

- **Size.** The box is exactly the element's `size` (width and height, in logical pixels). With no size it is **120 x 60**. The
  smallest it can be is **8 x 8**; a `min_size` the author wrote overrides that, but the standard's default `min_size` (40 x 40)
  does not apply to a box. `max_size` applies as for other elements.
- **Position.** `position` is the top-left corner, as everywhere else.
- **Paint.** Fill is `symbol.fill` (default `#edf3fb`), outline is `symbol.color` (default `#42689f`), outline width is
  `symbol.width` (default 1.5). Text colour is `text.color`.
- **Connectors** attach to the box's bounding rectangle, whatever the shape. (A diamond's connectors meet the rectangle that
  contains the diamond, not its slanted sides.)

### Named shapes (`symbol.shape`)

A shape is drawn inside the box's bounds. Write the bounds as x, y, w, h; the centre is cx = x + w/2, cy = y + h/2. Three
clearances shrink on small boxes: **slant** i = min(20, w/4); **cap** c = min(12, h/4); **wave** k = min(10, h/4).

| Shape | Outline (all coordinates in logical pixels) | Label area (where the label is fitted) |
| --- | --- | --- |
| `rectangle` | the rectangle x, y, w, h | inset 4 on every side |
| `rounded` | the rectangle with corner radius min(12, w/2, h/2), each corner a quadratic curve through the corner point | inset 6 on every side |
| `ellipse` | the ellipse inscribed in x, y, w, h | the centred rectangle w x 0.7071 by h x 0.7071 |
| `circle` | the circle of diameter s = min(w, h), centred on cx, cy | the centred square s x 0.7071 |
| `diamond` | the polygon (cx, y), (x+w, cy), (cx, y+h), (x, cy) | the centred rectangle w/2 by h/2 |
| `hexagon` | the polygon (x+i, y), (x+w-i, y), (x+w, cy), (x+w-i, y+h), (x+i, y+h), (x, cy) | inset i+2 left and right, 4 top and bottom |
| `parallelogram` | the polygon (x+i, y), (x+w, y), (x+w-i, y+h), (x, y+h) | inset i+2 left and right, 4 top and bottom |
| `trapezoid` | the polygon (x+i, y), (x+w-i, y), (x+w, y+h), (x, y+h) | inset i+2 left and right, 4 top and bottom |
| `cylinder` | the body path M x,y+c C x,y-c/3 x+w,y-c/3 x+w,y+c V y+h-c C x+w,y+h+c/3 x,y+h+c/3 x,y+h-c Z, then the cap, the ellipse x, y, w by 2c | inset 4 left and right, 2c+2 top, c+2 bottom |
| `document` | M x,y H x+w V y+h-k C x+0.66w,y+h-2.6k x+0.4w,y+h+k x,y+h-0.8k Z | inset 4 left, right and top, k+4 bottom |
| `triangle` | the polygon (cx, y), (x+w, y+h), (x, y+h) | the rectangle x+w/4, y+h/2, w/2 by h/2-4 |
| `cloud` | the cubic path in the unit square M.25,.8 C.05,.8 .05,.5 .22,.5 C.2,.25 .45,.15 .55,.3 C.65,.1 .95,.2 .85,.5 C1,.55 1,.8 .8,.8 Z, each point (u, v) drawn at (x + u w, y + v h) | x + 0.2w, y + 0.3h, 0.6w by 0.45h |
| `actor` | a head (circle of radius r = min(16, h/6) centred at (cx, y+r+5)), a body line from the neck (cx, y+2r+5) to (cx, y+0.65h), arms from (cx-a, ya) to (cx+a, ya) where a = min(24, w/2) and ya = max(y+2r+10, y+0.4h), and two legs from (cx, y+0.65h) to (cx ± 0.6a, y+h) | none: an actor's label is always drawn below |

### The label

The label is the element's title (see "No text" below). In a box it is drawn like this:

1. If the shape has a label area and `symbol.label` is `auto` or `inside`, the label is **fitted**: starting at the element's
   font size (`style.font_size`, default 16) and counting down in whole pixels to `text.min_font` (default 8), wrap the label on
   spaces and line breaks into lines no wider than the area, and take the first size at which every word fits the width and the
   lines, each 1.25 times the size high, fit the area's height. The lines are centred horizontally and vertically in the area;
   the baseline of a line is its top plus the font size.
2. If no size fits, `auto` draws the label **below** the box instead (gap `symbol.label_gap`, default 6), and `inside` draws one
   line at `text.min_font`, cut to the width with a closing ellipsis.
3. `symbol.label none` draws no label; any other `symbol.label` value places the label outside the box as for image symbols.

### In the style of another role (`symbol.like`)

`symbol.like flow.decision` draws the element with the glyph of the named role (here a diamond with the decision's title
placement), at the box's size and paint. The element keeps its own role and meaning: it is not a decision, it looks like one.
The glyph of the named role is the one that role has in the element's view. If the role is unknown, the element is drawn as a
`rectangle` and a warning (`symbol-like-unknown`) is reported. If `symbol.shape` is also set, `symbol.like` is used and a
warning (`symbol-like-and-shape`) is reported.

### No text

An element's drawn text is its **title**. A title that is given, even an empty one, is what is drawn, and **an empty title draws
no text**. The element's name (its identifier) is drawn only when **no title is given at all**. Lists, search and accessible names
still use the name when the title is empty, so an element with no visible text can still be found and announced. An area (a
group) with no name draws its frame and no title.

### Worked example

A circle, 160 x 90, with the title "Circle shape", at position (350, 20), `symbol.label auto`:

1. The diameter is s = min(160, 90) = 90, centred on (350 + 80, 20 + 45) = (430, 65): the circle runs from x = 385 to 475 and
   y = 20 to 110.
2. The label area is the centred square 90 x 0.7071 = 63.6 on a side: x = 398.2 to 461.8, y = 33.2 to 96.8.
3. At 16 pixels "Circle shape" is wider than 63.6, so it wraps to "Circle" / "shape" (two lines, 2 x 16 x 1.25 = 40 high, which fits
   63.6). Each line is centred on x = 430; the block is centred on y = 65, so its top is 45 and the first baseline is 45 + 16 = 61.

The same file drawn by any program that follows these rules gives the same outline and the same label placement (the widths
come from the program's text measurement, which the rendering specification defines).
