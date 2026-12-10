# Symbol terminals

**Status: design and first step, for the owner's review (owner decisions 2026-12-08).** An element drawn as an icon (a standalone
symbol, such as an electrical gate or a resistor) has **terminals**: the points where a connector meets it. This chapter says
what a terminal is, where terminals are declared, and how a connector chooses one. It replaces rule 1 of
`rendering-attachment.md`, which said only that the symbol's own terminal geometry applies.

## 1. Terminals are data of the icon pack

The owner decided (2026-12-08) that terminals are **data**, not code. They are declared per icon in
`standard/codex/icon-terminals.json`, in the icon's own coordinate grid, and the renderer reads a table generated from that file
(`tooling/website/build-icon-terminals.mjs` writes `presentation/src/icon-terminals.ts`; a test fails if the table is out of date).

A **terminal** has:

| Field | Meaning |
| --- | --- |
| `id` | a name, unique within the icon: lower case letters, digits, `-` and `_`, beginning with a letter |
| `x`, `y` | its position in the icon's grid (the icon's `viewBox`, 24 by 24 for the bundled packs); 0 to the grid size |
| `side` | the side its wire leaves by: `north`, `south`, `west` or `east` |

An icon is keyed by its library and name (`electrical-common@1:gate-and`), as in `website/assets/icons/manifest.json`, and
has a `grid` (its width and height, which must equal its `viewBox`). A terminal's position on the drawn element is
`(x₀ + w · x / grid, y₀ + h · y / grid)` for the element's port box `(x₀, y₀, w, h)`; the wire leaves in the direction of the
side (`north` is `(0, −1)`, `south` `(0, 1)`, `west` `(−1, 0)`, `east` `(1, 0)`).

## 2. The bundled terminals

The electrical pack's 13 icons keep exactly the terminals the viewer used before (the numbers did not move; a test compares
them with the old values):

| Icon | Terminals (id: x, y, side) |
| --- | --- |
| `ground` | pin: 12, 4, north |
| `gate-and`, `gate-xor`, `op-amp` | in1: 1, 9, west · in2: 1, 15, west · out: 23, 12, east |
| `switch-no` | a: 1, 18, west · b: 23, 18, east |
| `transistor-npn` | base: 1, 12, west · collector: 18, 1, north · emitter: 18, 23, south |
| `battery`, `fuse`, `resistor`, `capacitor`, `inductor` | a: 1, 12, west · b: 23, 12, east |
| `diode`, `led` | anode: 1, 12, west · cathode: 23, 12, east (the triangle points at the bar, east: owner decision 2026-12-09) |

## 3. Choosing a terminal

For a connector end at an element that has terminals (rule 1 of the attachment chapter):

1. **Named.** The connector's appearance names a terminal with `route.source_terminal` (its first end) or
   `route.target_terminal` (its second end), a terminal id (lower case letters, digits, `-` and `_`, beginning with a letter). That
   terminal is used, whatever the side and the other element. A name the icon does not have is ignored, and the choice
   continues with rule 2 or 3.
2. **By side.** When the connector names a side (`route.source_side` or `route.target_side`) and the icon has terminals on that
   side, only those terminals are candidates, and the target point is the point at the connector's fraction along the element's
   box (`(x₀ + w·f, y₀ + h·f)`, `f` standard 0.5).
3. **Nearest.** Otherwise every terminal is a candidate, and the target point is the centre of the other element's box.

The chosen terminal is the candidate **nearest** the target point (straight-line distance); the first in the file's order wins a
tie. An icon with no terminals, or an element that is not an icon, attaches by the other rules of the attachment chapter.

## 4. What is decided and what comes next

**Decided and done in the first step:** terminals are data in a file; the electrical icons were moved into it without changing any point.

**Decided and done in the second step:** naming a terminal with `route.source_terminal` and `route.target_terminal` (registered in
the property catalogue and the schema, with the nearest rule as the default when none is named).

**Decided and done in the third step (proposed terminals, for the owner's review):** icons of the other packs have terminals,
found by library and name. Seven icons have them, read from the icons' drawing coordinates (the review page shows each on its
artwork):

| Icon | Terminals (id: x, y, side) |
| --- | --- |
| `pid-common@1:pump-centrifugal` | suction: 11, 2.5, north · discharge: 21.5, 13, east |
| `pid-common@1:valve-gate` | in: 4, 12, west · out: 20, 12, east · actuator: 12, 4, north |
| `pid-common@1:valve-control` | in: 4, 12, west · out: 20, 12, east · actuator: 12, 2, north |
| `pid-common@1:valve-relief` | in: 5, 12, west · out: 19, 12, east |
| `pid-common@1:tank-roof` | top: 12, 5, north · west: 5, 14.5, west · east: 19, 14.5, east · bottom: 12, 20, south |
| `pid-common@1:vessel-vertical` | top: 12, 2.2, north · west: 7, 12, west · east: 17, 12, east · bottom: 12, 21.8, south |
| `network-generic@1:load-balancer` | in: 12, 3.6, north · out1: 3.2, 18.5, west · out2: 20.8, 18.5, east |

The other icons are pictograms of devices or symbols with no defined connection point (a cloud, a server, a router, an
instrument bubble, a value-stream symbol); they attach by the box, as before. An element knows its icon by `iconKey`
(`library:name`) in its standalone presentation; the electrical pack's `electricalIcon` is kept.

**Decided, not yet built:**
- **Terminals declared by a third party's pack.** A pack other than the bundled ones would carry its terminals in its own
  manifest; how the page passes them to the renderer is part of the property step.

## Open points for the owner

1. **A battery's terminals** are still `a` and `b`. A polarised part named its ends `anode` and `cathode` (the owner decided that, with
   the anode first, for the diode and the LED, whose artwork has the triangle point at the bar). A battery or an electrolytic capacitor
   has a polarity too, but `anode` and `cathode` mean different ends while charging and discharging, so `positive` and `negative` may
   suit them better.
2. **Which side is `a`** for the parts that are not polarised: today `a` is the west terminal and `b` the east, by position only.
