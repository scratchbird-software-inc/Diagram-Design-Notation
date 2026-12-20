# Spaghetti diagram (`spag.diagram@1`)

Catalogue entry C070, "Spaghetti diagrams" ("Spaghetti paths over a calibrated 2D layout, visits, path length and comparison of alternatives").
`spag.diagram@1` draws **the paths that people, materials or documents travelled over a layout** (a floor plan or a yard) **as the author drew them**: the **places** the path stops at, the **steps** between them, the **length** of each path computed from the author's calibration, and a **table** that sets the alternatives side by side (for example "current" and "proposed").
It records **the paths the author drew**. It **never measures real movement**, does **no indoor positioning**, **never optimises a route**, **never claims a physical distance without the author's calibration**, never names the longest or shortest alternative, and never computes a difference or a percentage between alternatives.
The catalogue entry excludes "indoor positioning, automatic route optimisation or uncalibrated physical-distance claims", and so does this profile.

## The elements

| Item | Drawn as |
|---|---|
| `object` with `kind` `place` | A **place**: a rounded box with the title inside, at the position the author gave |
| `connect` with the relation role `assoc` and `kind` `step` | A **step**: a straight arrow from one place to another, with its order number in a small circle on the line |
| `note` | A note of the drawing. It stands to the right. It is not a place |

No role was added. `object` is a plain box and `assoc` a plain line that claims nothing; the arrowhead and the number are drawn by this profile, which is why `assoc` is used and not a relation that says what moves. A step is written **from** the place the path leaves **to** the place it reaches.

**Placement.** A place is written at the position the author gives with the ordinary element position and size that every view already supports: `position.x` and `position.y` are the **top-left corner** of the place in drawing units, `size.width` and `size.height` its size (**140 by 56** when not written). The profile adds no placement of its own. Both coordinates are needed for a position. A place with no position is **still drawn**, in a row under the plan (left to right, in the order written), and **no length is measured for a step that touches it**.

## Settings

The view options, written under `projection.options` of the view. They are prefixed because `unit`, `scale`, `baseline` and `columns` are names that belong to other profiles.

| Option | Meaning |
|---|---|
| `spag_scale` | A number above 0: **how many of the unit one drawing unit stands for**, for example `0.05` for 0.05 m per drawing unit. It is the author's **calibration** of the plan. When it is absent **no real length is computed or drawn**: lengths stay in drawing units and are marked *uncalibrated*. It may also be written as text that reads as a number |
| `spag_unit` | Text: the name of the length unit as written, for example `m`. Drawn after every real length. Needs `spag_scale` |
| `spag_note` | Text, optional: drawn as written under the title |

On a place (`metadata.x_spag`): `kind` (`place`, optional). The title of the element is the place name.

On a step (`metadata.x_spag`):

| Field | Meaning |
|---|---|
| `kind` | `step` (optional). Any other word is an error and the step is not drawn |
| `path` | Text: the **name of the alternative** the step belongs to, for example `current`. Names are compared ignoring capital letters and extra spaces. A step with no `path` belongs to the **unnamed alternative**, written `(unnamed)` |
| `order` | A **whole number** that orders the steps within their alternative. A step with no `order` takes its position among the steps of its alternative in the order written, counted from 1. Steps are sorted by that number; a tie keeps the order written |
| `note` | Text, drawn as written under the table |

## Alternatives and styles

The alternatives are the distinct names of `path`, in the order their first step is written. Each takes the next entry of a **fixed sequence of six line styles** (the seventh starts again at the first):

| Alternative | Line | Colour |
|---|---|---|
| 1st | solid | `#337DB7` |
| 2nd | dashed (`8 5`) | `#34976E` |
| 3rd | dotted (`2 4`) | `#AC6538` |
| 4th | dash-dot (`10 4 2 4`) | `#8259B1` |
| 5th | long dash (`16 6`) | `#967421` |
| 6th | dash-dot-dot (`10 4 2 4 2 4`) | `#347D8E` |

The colours are the first six of the shared theme-safe palette (the one the charts and the burndown chart use). The line style carries the difference as well, so the picture does not depend on colour.

## The computed values (the only ones)

For each alternative, in the order written:

| Value | Meaning |
|---|---|
| Steps | The number of its steps that are read (see the checks) |
| Places | The number of **distinct places** its steps start or end at |
| Length | The **sum over its steps of the straight-line distance between the centres of the two places**, in drawing units, **times `spag_scale`** when it is written, shown **rounded to 2 decimals with the trailing zeros removed**, followed by the unit when `spag_unit` is written. With no usable `spag_scale` it is written `n drawing units (uncalibrated)` |

The **centre** of a place is its position plus half of its size (the size written, or 140 by 56). The drawn box can grow taller or wider about this centre to hold its title; the centre does not move. A step with an end that has no position is **not measured**: the length covers the other steps and the table adds `(k steps not measured)`; when no step is measured it reads `not measured`.

The caption reads `p places, a alternatives, s steps` (`1 place`, `1 alternative`, `1 step`): p counts the places, a the alternatives and s the steps that are read.

**Nothing else is computed.** The longest and the shortest alternative are not named, no difference or percentage is computed or drawn, and nothing is called optimal.

## What is drawn

From the top: the note (`spag_note`), the **plan** (a frame just large enough to hold the places and 16 around them, at least 360 by 200), the line *No place is written* or *No step is written* when that is the case, the **legend** (a sample of each line style and the alternative name), the **table** (alternative, steps, places, length), the text that has no place in the picture, and the caption; notes stand to the right.

A step is a **straight line between the facing edges of its two places**, ending in a filled arrowhead, with its order number in a small circle at the middle of the line. **Several steps between the same two places (in either direction) are drawn side by side, 20 drawing units apart**, centred on the line between the centres, in the order they are written.

Every authored text is drawn. What has no place in the picture is written under the table: an object of another kind, a step that is not read, a step between two places at the same position, the notes of the steps, and the places with no position.

## Checks

| Code | Severity | When |
|---|---|---|
| `DDN-SPAG-SCALE` | error | `spag_scale` is written but is not a finite number above 0 |
| `DDN-SPAG-SCALE` | warning | `spag_scale` is written with no `spag_unit`, or `spag_unit` with no `spag_scale` |
| `DDN-SPAG-KIND` | error | an object with a kind other than `place`, or a step with a kind other than `step` |
| `DDN-SPAG-STEP` | error | an `order` that is not a whole number, a step whose end is not a place, a step from a place to itself |
| `DDN-SPAG-ORDER` | warning | two steps of one alternative with the same written `order`, or a broken path: one step ends at a place and the next step in order does not start there ("path is broken between steps n and n+1") |
| `DDN-SPAG-DUPLICATE` | warning | two places with the same title, ignoring capital letters, or the same step twice (the same alternative, the same two places and the same order, next to each other in order) |
| `DDN-SPAG-EMPTY` | warning | no place at all, or places but no step |

A step with a wrong `kind`, an end that is not a place or the same place at both ends is **not drawn and not counted**; it is written under the table. A step whose `order` is not a whole number is still drawn and counted, as if it had no order.

There is **no diagnostic about the number of alternatives**, and none about uncalibrated lengths beyond the wording of the table.

## Not included in this version

Indoor positioning or tracking data import, curved paths or paths routed around obstacles, automatic route optimisation, distance claims without calibration, time or speed, heat maps, and comparing alternatives numerically.

The exact drawing arithmetic is in [the rendering chapter](../presentation/rendering-spaghetti.md).
