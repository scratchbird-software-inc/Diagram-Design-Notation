# Rendering: rack elevations

**Status: diagram-family chapter 7 of the rendering specification, written for the owner's review.** It is generated from, and
checked against, the reference code (`network.rack` in `graph-glyphs.ts`, `node-dimensions.ts` and `graph-profiles.ts`) and the
conformance cases whose names begin `rack-`. It applies to the profile `network.rack@1`. A **rack** is drawn as a tall frame with a
numbered scale of **units** (1U slots) from the bottom; each **device** that declares its unit is pinned across that unit.

## 1. What is drawn

The elements are the ones of the profile `network.rack@1`: an element of the role `network.rack` (the rack), and devices (roles
`network.server` and `network.switch`; `network.bus` is also in the palette and is a plain bus line, `rendering-roles.md`). A relation
`network.attaches` is an ordinary connector. Elements are laid out as in any other profile with the standard layout
(`rendering-layout.md`, section 10), and then each device that has a unit and a rack is moved onto the rack (section 3).

## 2. The rack

A rack is always **300 wide and 560 high**, whatever its title or its units. It is drawn, in this order:

1. the **frame**: a rectangle of its size, filled `#f8fafc`, stroked in the role's colour, 2 wide;
2. the **scale**: `units` = `x_rack.units` (a number; 42 if it is absent), but at most 100 for the drawing. The height of one unit is
   `u = (560 − 30) / units`; the bottom of the frame is the bottom of unit 1 and the top 30 of the frame is left free for the title.
   For `i` from 1 to `units`:
   - a **line** from `(x + 25, y + 560 − i × u)` to `(x + 290, y + 560 − i × u)`, `#cbd5e1`, 0.5 wide (the top of unit i);
   - the **number** `i`, size 9, at `(x + 4, y + 560 − (i − 0.5) × u)`, starting there;
3. the **title**, at `(x + 10, y + 20)`, size 14, starting there.

`x` and `y` are the rack's own position. The rack takes part in the layout like any element.

## 3. The devices

A device is **pinned onto a rack** when it has `x_rack.unit` (a number other than 0) and a rack. Its rack is, in order of
preference:

1. the rack that is the `scope` of the region (group) of the view that has the device as a member;
2. the first rack, in the order of the view, that lists the device among its `members`.

Then, with `units` the rack's `x_rack.units` (42 if absent; here **not** limited to 100) and `u = (rack height − 30) / units`:

| | |
| --- | --- |
| x | rack x + 32 |
| y | rack y + rack height − `u × unit` |
| width | rack width − 45 (255) |
| height | `max(8, u)` |

so the device fills unit number `unit` counted from the bottom, a little to the right of the scale. A device with no unit, or no
rack, stays where the layout put it and has its ordinary size. A unit above `units` is not refused: the device stands above the
rack.

A device is drawn as a card of its role in that box (`rendering-card.md`); a **server** and a **switch** have besides the three short bars at the foot
(`(x + 10, y + h − 12 − 8k)` to `(x + 44, …)`, k = 0, 1, 2, in the stroke colour) and three green dots 4 wide
(`#16a34a`, at `(x + w − 16, y + h − 16 − 8k)`).

The **group** (region) of the rack is drawn as for any group (`group-titles.md`): its frame is the box of its members and its scope
grown by 30 to the left and right, 40 above and 30 below (the rack and its devices, so a device above the rack grows the frame).

## 4. Worked examples

All come from the conformance cases `rack-*`, tested by `rendering-rack.test.mjs`. The view's final shift moves everything right by
18 and down by 40, so that the group frame (30 to the left and 40 above the rack) is at x = 20, y = 64; the numbers below are the
final ones.

1. **A rack of four units** (`rack-empty`): the rack is at (50, 104), 300 by 560; `u = 530 / 4 = 132.5`; the lines are at
   y = 104 + 560 − 132.5 i, i.e. 531.5, 399, 266.5 and 134, the numbers at y = 597.75 … ; the frame of the group is
   (20, 64, 360, 630).
2. **Two devices** (`rack-two`): unit 1 is at y = 531.5 and unit 3 at y = 266.5, both 255 by 132.5 at x = 82.
3. **The top unit** (`rack-top`): unit 4 is at y = 134.
4. **A tall rack** (`rack-big`): 42 units, `u = 12.619`, unit 20 at y = 411.619.
5. **No unit** (`rack-no-unit`): the device is an ordinary 248 by 72 card below the rack, and the group frame grows to hold it.
6. **Above the rack** (`rack-over`): unit 6 of 4: the device is 2 units above the top of the rack and the frame grows upward.
7. **No units** (`rack-default`): the scale has 42 lines.

## Open points for the owner

1. **The scale stops at 100 units but the devices do not**: a rack of more than 100 units has a scale that is shorter than the unit a
   device uses.
2. **A device has one unit.** A 2U server cannot be drawn tall; `x_rack` has no `height` in units, so every device is one unit high.
3. **A unit above the rack is accepted** and drawn above it, with no warning.
4. **The rack is fixed at 300 by 560** whatever its content; the bus (`network.bus`) is a fixed 640 by 30 bar and is not placed on
   the rack.
5. **Two devices in one unit** are drawn on top of each other.
