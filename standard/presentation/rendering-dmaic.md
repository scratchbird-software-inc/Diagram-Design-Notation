# Rendering: DMAIC projects

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`dmaicProject` in `graph-profiles.ts`, with the placing in `profiles/src/dmaic.ts`) and the conformance cases whose names begin
`dmaic-` (cases 723 to 737). It applies to the profile `dmaic.project@1`, whose rules are in `standard/codex/DMAIC-RULES.md`. A DMAIC
project is a row of five chevrons over five columns; there is no search, and every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2.

## 1. The input

In a view of `dmaic.project@1`:

- An element with the role `container` and `x_dmaic.phase` set to `define`, `measure`, `analyze`, `improve` or `control` is **that
  phase**. The five phases are always drawn left to right in that order, whatever order the containers are written in. A phase that no
  container names is drawn as an empty phase. If two containers name the same phase, the first one in the source is the phase (it keeps
  the shape and the hit target, and its gate is the gate) and the entries of both are drawn in the one phase, the first container's
  entries first.
- An element with the role `object` that is a member of a phase (written indented under it) is an **entry** in that phase. The entries of
  a phase are in the order of its `members` list. An entry that is a member of two phases belongs to the first of them. An entry may set
  `x_dmaic.note` (text) and `x_dmaic.kind` (`artifact`, `measure`, `analysis`, `action` or `evidence`); when its kind is `measure` it may
  also set `x_dmaic.baseline` and `x_dmaic.target` (numbers) and `x_dmaic.unit` (text). The numbers and the unit are not read on any
  other kind.
- A phase container may set `x_dmaic.gate` (`open`, the default, or `passed`) and `x_dmaic.gate_note` (text). They are read on the first
  four phases; the gate of Control is not read.
- An element with the role `object` that is in no phase (written at the top level, or under a container that cannot be a phase) is an
  **unplaced entry** (section 7).
- An element with the role `note` is a **note** (section 7).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band keeps
the content at least 64 below the top of the view, so the picture starts at `frame.y + 64`. Every other number below is added to that
start. The phase names, the kind words, the words `passed`, `open`, `None written`, `Baseline`, `Target` and the arrow `->` are fixed
English words and signs; a container's own title is not drawn.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label
estimate of `rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for
`M`, `W`, `@`, `#`, `%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are
added to the line while the estimate of the line, with a single space before each added word, is no more than the limit; a word that
would make it longer starts a new line. A word is never split, so a word wider than the limit stands alone on its line and is wider
than the limit. A text with no words is one empty line, which draws nothing.

A **number** is written as the shortest decimal that reads back as the same number (`8`, `12.5`, `1200.5`), with no sign unless it is
negative and no thousands separator.

## 3. The chevrons and the columns

The constants are: column width **COL = 220**, gap between columns **GAP = 96**, chevron height **56**, chevron point **20**, space
between a chevron and its column **10**, padding in a column **8**, gap between entries **8**, minimum height of a column **120**, minimum
height of an entry **36**.

- Phase number i (0 for Define, up to 4 for Control) has its left edge at `x = frame.x + 20 + i × 316` (316 = 220 + 96). The chevrons are
  all at `y = top = frame.y + 64`. The columns start at `colTop = top + 56 + 10 = frame.y + 130`.
- The **natural height** of a phase's column is `8 + (the entries' heights, summed, plus 8 between them; 36 when there are none) + 8`.
  The **column height** `colH` is the greatest of 120 and the natural heights of the five phases: **all five columns are equally high**.
- A **chevron** is the closed path through five points: `(x, top)`, `(x + 200, top)`, `(x + 220, top + 28)`, `(x + 200, top + 56)`,
  `(x, top + 56)`, 1.5 wide. The **column** is a rounded rectangle `(x, colTop, 220, colH)`, corner radius 8, 1.5 wide. Both are filled
  with the phase's pale colour and outlined in its strong colour:

| Phase | Number | Fill | Outline |
|---|---|---|---|
| define | 1 | `#eff6ff` | `#3b82f6` |
| measure | 2 | `#fffbeb` | `#d97706` |
| analyze | 3 | `#f5f3ff` | `#7c3aed` |
| improve | 4 | `#f0fdfa` | `#0d9488` |
| control | 5 | `#fdf2f8` | `#db2777` |

- The **title** (`Define`, `Measure`, `Analyze`, `Improve`, `Control`) is centred at `(x + 100, top + 34)`, size 16, weight 600. The
  hit target of the phase (its container) is `(x, top, 220, colTop + colH − top)`.
- A phase with **no entries** shows a dashed box `(x + 8, colTop + 8, 204, 36)`, no fill, outline `#94a3b8`, 1 wide, dash `4 3`, corner
  radius 4, holding the text `None written` centred at `(x + 110, colTop + 8 + 23)`, size 12, opacity 0.7. A phase with no container is
  drawn the same way.

## 4. The entries

An entry is a box `(x + 8, y, 204, height)` filled `#ffffff`, outlined `#94a3b8`, 1 wide, inside its column. The first entry is at
`y = colTop + 8`; the next starts at `y + height + 8`. The limit for text inside an entry is `204 − 2 × 10 = 184`, and the left edge of its
text is `x0 = x + 8 + 10`. The entry is drawn from the top down, the **cursor** `c` starting at `entry y + 10`:

1. **Kind** (when the entry has one). A **badge**: a rounded rectangle `(x0, c, bw, 16)` with corner radius 8, 1 wide, with the kind word
   centred at `(x0 + bw / 2, c + 12)`, size 10, weight 700. Its width is `bw = estimate(word, 10) + 10`. The fill and the outline are:

| Kind | Fill | Outline |
|---|---|---|
| artifact | `#f1f5f9` | `#475569` |
| measure | `#fffbeb` | `#b45309` |
| analysis | `#f5f3ff` | `#6d28d9` |
| action | `#f0fdfa` | `#0f766e` |
| evidence | `#fef9c3` | `#a16207` |

   An entry of kind `evidence` also has the **evidence mark**, a small magnifier: the ellipse `(x0 + bw + 6, c + 1, 10, 10)`, 1.5 wide, filled
   and outlined like the badge, and the handle, a line from `(x0 + bw + 6 + 8.5, c + 9.5)` to `(x0 + bw + 6 + 13, c + 14)`, 1.5 wide, in
   the outline colour. Then `c = c + 16 + 4`. An entry with no kind, or a kind that is not one of the five, has no badge and no space.
2. **Title**, wrapped at size 13 to 184, `t` lines: line k is at `(x0, c + 13 + 17 × k)`. Then `c = c + 17 × t`.
3. **Note** (when there is one), wrapped at size 11 to 184, `n` lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11, opacity 0.7.
   Then `c = c + 4 + 14 × n`.
4. **Figures** (kind `measure`, when there is a number). The text is `b -> t` when both `baseline` and `target` are numbers, `Baseline b`
   when only the baseline is, `Target t` when only the target is (numbers by section 2), followed by a space and the unit when there is
   one. A value that is not a number is not drawn; a unit with no number draws nothing. The text is wrapped at size 12 to 184, `f` lines,
   starting at `fy = c + 6`: line k is at `(x0, fy + 13 + 14 × k)`, size 12, weight 600, opacity 0.9. Then `c = fy + 14 × f + 4`.

The **height** of the entry is `max(36, c + 10 − entry y)`. Nothing is calculated from the numbers: no difference, no percentage, no mark.

## 5. The gates

The gate at the end of a phase is drawn in the gap after it, for the first four phases. With `cx = x + 220 + 48` (the middle of the gap)
and `my = top + 28` (the middle of the chevrons):

- The **marker** is the circle `(cx − 11, my − 11, 22, 22)`, 2 wide. When the gate is `passed` it is filled and outlined `#15803d` and carries
  a tick of two white lines, 2.5 wide: `(cx − 5, my)` to `(cx − 1.5, my + 4)` and `(cx − 1.5, my + 4)` to `(cx + 5, my − 4)`. When it is
  `open` it is filled `#ffffff` and outlined `#64748b`, with no tick.
- The **word** `passed` or `open` is centred at `(cx, my + 26)`, size 11, weight 700.
- The **note** (`gate_note`), when there is one, is wrapped at size 11 to `96 − 8 = 88`, `g` lines: line k is centred at `(cx, my + 41 + 14 × k)`,
  size 11, opacity 0.8.
- The hit target of the gate is `(x + 220, top, 96, gateBottom − top)`, with `gateBottom = my + 41 + 14 × (g − 1) + 4` when there is a note and
  `my + 30` when there is none.

The gate says what the team wrote. It is not checked against the entries, apart from the two warnings of the rules file, and the drawing is
the same with or without them.

## 6. Colours and themes

The **colours** are the pale fills of the profile; a night or high-contrast theme maps a pale fill to its dark equivalent, and text takes the
view's text colour, so the shapes carry the meaning and the words carry the rest.

## 7. Unplaced entries and notes

The **bottom** of the picture is the greater of `colTop + colH` and the bottom of every gate. An entry in no phase is listed under the picture.
The k-th such entry (from 0, in the order written) is at `y = bottom + 28 + 22 × k`: a small square `(x0, y − 10, 10, 10)` with no fill and
outline `#94a3b8`, 1.2 wide, and the title followed by a space and `(no phase)` at `(x0 + 16, y)`, size 13, with `x0 = frame.x + 20`. A
container that is not a phase (it names none, an unknown one, or a second container for a phase) is listed after them in the same way, with a
red square (`#dc2626`) and the title followed by a space and the text `(no phase set)`, `(not a DMAIC phase)` or `(a second <phase> phase)`.

A note stands at `x = frame.x + 20 + 4 × 316 + 220 + 24 = frame.x + 1528`, `y = top`, 220 wide and as high as the note (its own height, 80 when
it has none), the next note 20 below.

## 8. Worked examples, recomputed by a test

All come from the conformance cases `dmaic-*`, tested by `rendering-dmaic.test.mjs`, which recomputes every number below from this chapter,
not from the code.

1. **A complete project** (`dmaic-full`: two entries in each phase; Define, Measure and Analyze have passed gates with a note; Improve is open).
   - Define entry 1, `Project charter`, has the kind `artifact` and the note `Goal: cut late deliveries by a third`. The badge is `estimate('artifact', 10) + 10 =
     67.50` wide. The note's estimate at size 11 is `180.70` for `Goal: cut late deliveries by`, within 184, and `192.25` with ` a`, over, so it wraps into two lines. Height
     `10 + (16 + 4) + 17 + (4 + 14 × 2) + 10 = 89`. It is at (28, 138, 204, 89) with the badge word at (71.75, 160), the title at (38, 181) and the note at (38, 200) and (38, 214).
     Entry 2 is at y = 138 + 89 + 8 = 235, and also 89 high.
   - The natural height of Define is `8 + 89 + 8 + 89 + 8 = 202`; Measure is `8 + 98 + 8 + 74 + 8 = 196`; the others are lower. So `colH = 202` and all five columns are 202
     high; the chevrons are at y = 64 and the columns at y = 130, so the hit target of each phase is 268 high and the bottom of the picture is 332.
   - Measure entry 1, `Average delay per delivery`, has the kind `measure`, the baseline 12.5, the target 8 and the unit `min`. The title wraps at `Average delay per` (`141.90`;
     with ` delivery` it is `208.20`, over 184) into two lines. The figures text is `12.5 -> 8 min` (`94.40` at size 12, one line). Height
     `10 + 20 + 34 + (6 + 14 + 4) + 10 = 98`; the figures are at fy = 138 + 10 + 20 + 34 + 6 = 208, so the line is at (354, 221).
   - The kind `evidence` entries have the magnifier after the badge; the gates are at x = 240, 556 and 872, `passed` with their notes (`Sponsor reviewed, 4 March` wraps into
     `Sponsor`, `reviewed, 4` and `March` at 88), and the fourth, at x = 1188, is `open` with no note.
2. **Gates** (`dmaic-gates`): Define is `passed`; Measure and Analyze are `open`, and an open gate draws the word `open` and its note as written, like a passed one.
3. **A passed gate after an open one** (`dmaic-order`): drawn as written; the warning is in the rules.
4. **Measures** (`dmaic-measure`, `dmaic-measure-one`): `12.5 -> 8 min`, `40 -> 15` (no unit), `1200 -> 1200.5 boxes`; then `Baseline 12.5 min`, `Target 5`, and nothing for a unit
   alone (`points`). A baseline and target on an entry of another kind are not read.
5. **A target that is not a number** (`dmaic-error-number`): only `Baseline 12.5 min` is drawn.
6. **An empty phase** (`dmaic-empty-phase`): the Analyze column has the dashed `None written` box `(660, 138, 204, 36)` with its text at (762, 161).
7. **A container with no phase** (`dmaic-no-phase`): Improve is drawn empty, as in 6, and the container is listed under the picture with `(no phase set)`.
8. **Two containers for one phase** (`dmaic-duplicate-phase`): the entry of the second Measure container is stacked under the entries of the first.
9. **A passed gate with nothing to review** (`dmaic-no-evidence`): drawn like any passed gate.
10. **Kinds** (`dmaic-kinds`): the five badges and the magnifier; an entry with no kind starts its title at `c = entry y + 10`.
11. **An unplaced entry** (`dmaic-unplaced`): the bottom of the picture is 332, so `Loose entry (no phase)` is listed with its baseline at y = 332 + 28 = 360.
12. **A note** (`dmaic-note`): at x = 20 + 1264 + 220 + 24 = 1528, y = 64, 220 wide.
13. **Long text** (`dmaic-long-titles`): every text wraps at 184, the columns grow with the tallest phase, and a long gate note grows down the gap (its hit target grows with it).
14. **The night theme** (`dmaic-dark`): the same places as the light picture; only colours follow the theme.

## Open points for the owner

1. **Words in other languages.** The phase names, the kind words, `passed`, `open`, `None written`, `Baseline` and `Target` are fixed English words in the drawing. A reader's
   language is not yet applied to them. DDN has no general way to translate words drawn inside a picture (only the gantt chart's month names follow a `language` option, from a table
   of the standard); this is the same open point as for the SIPOC headings and the PDCA stage titles.
2. **The gate of Control.** A gate is drawn between two phases, so Control has no gate: its `gate` and `gate_note` are not read. Say if a closing review after Control is wanted.
3. **What a gate means.** The gate of a phase is the review at its end. Another reading, the review that lets a phase begin, would move every gate one place right and give Define a gate before it.
4. **Step order of entries.** The written order is the order of entries; there is no separate number to set.
5. **Not in this version:** statistical tests, capability indices, sigma levels, certification, several projects on one page, tollgate scheduling.
