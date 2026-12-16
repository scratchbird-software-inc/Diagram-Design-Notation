# Rendering: eight disciplines reports

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference
code (`eightdReport` in `graph-profiles.ts`, with the placing in `profiles/src/eightd.ts`) and the conformance cases whose names begin
`eightd-` (cases 738 to 753). It applies to the profile `eightd.report@1`, whose rules are in `standard/codex/EIGHTD-RULES.md`. An eight
disciplines report is a summary strip over eight panels in two rows of four; there is no search, and every size is a fixed number or the
label estimate of `rendering-labels.md`, section 2.

## 1. The input

In a view of `eightd.report@1`:

- An element with the role `container` and `x_eightd.discipline` set to `d1` to `d8` is **that discipline**. The eight panels are always
  drawn in that order (first row D1 to D4, second row D5 to D8), whatever order the containers are written in. A discipline that no
  container names is drawn as an empty panel with status open. If two containers name the same discipline, the first one in the source is
  the panel (it keeps the shape and the hit target, and its status is the status) and the entries of both are drawn in the one panel, the
  first container's entries first.
- A container may set `x_eightd.status`: `open` (the default), `active` or `done`.
- An element with the role `object` that is a member of a discipline (written indented under it) is an **entry** in that panel. The
  entries of a panel are in the order of its `members` list. An entry that is a member of two containers belongs to the first of them. An
  entry may set `x_eightd.note` (text), `x_eightd.owner` (text) and `x_eightd.kind` (`member`, `fact`, `containment`, `cause`, `action`,
  `validation` or `prevention`); when its kind is `cause` it may also set `x_eightd.verified` (`yes` or `no`, the default). `verified` is
  not read on any other kind.
- An element with the role `object` that is in no discipline is an **unplaced entry** (section 8). An element with the role `note` is a
  **note** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. The view's title band
keeps the content at least 64 below the top of the view, so the picture starts at `top = frame.y + 64`. Every other number below is added
to that start. The discipline names and descriptions, the kind words, `verified`, `not verified`, `Owner:`, `None written`, `of 8
disciplines done` and `causes verified` are fixed English words; a container's own title is not drawn.

## 2. Counting text

Text is never measured with the font. A string at size s is `estimate = (sum of a factor per character) × s + 8`, the label estimate of
`rendering-labels.md`, section 2 (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`,
`%`, and 1.0 for a character outside Latin). **Wrapping** breaks a text into lines at white space: words are added to the line while the
estimate of the line, with a single space before each added word, is no more than the limit; a word that would make it longer starts a
new line. A word is never split, so a word wider than the limit stands alone on its line and is wider than the limit. A text with no
words is one empty line, which draws nothing.

## 3. The summary strip

The strip is a rounded rectangle `(left, top, 1128, 32)` with `left = frame.x + 20`, corner radius 6, 1 wide, filled `#f8fafc`, outlined
`#94a3b8`. Its text is `n of 8 disciplines done`, where `n` is the number of disciplines whose status is `done` (a discipline with no
container is open), at `(left + 12, top + 21)`, size 14, weight 600. 1128 is `4 × 270 + 3 × 16`, the width of a row of panels.

## 4. The panels

The constants are: panel width **W = 270**, gap between panels in a row **16**, gap between the rows **16**, padding in a panel **10**,
header height **60**, extra header height for the cause count **22**, minimum panel height **120**, minimum height of an entry **36**,
gap between entries **8**.

- Discipline number i (0 for D1, up to 7 for D8) is in row `i div 4` and column `i mod 4`. Its left edge is `x = left + column × 286`
  (286 = 270 + 16). The first row starts at `rowTop = top + 32 + 12 = frame.y + 108` (the strip, then 12).
- The **header** of a panel is 60 high, and 82 high in D4 when D4 holds at least one entry of kind `cause` (the cause count, below). The
  entries of a panel start at `panel y + header`.
- The **natural height** of a panel is `header + (the entries' heights, summed, plus 8 between them; 36 when there are none) + 10`. The
  **row height** is the greatest of 120 and the natural heights of the four panels of the row: **all four panels of a row are equally
  high**. The second row starts at `rowTop + (height of the first row) + 16`.
- The **panel** is a rounded rectangle `(x, y, 270, row height)`, corner radius 8, 1.5 wide, filled with the discipline's pale colour and
  outlined in its strong colour. It is also the hit target of the discipline's container:

| Discipline | Fill | Outline |
|---|---|---|
| d1 | `#eff6ff` | `#3b82f6` |
| d2 | `#fef2f2` | `#dc2626` |
| d3 | `#fffbeb` | `#d97706` |
| d4 | `#f5f3ff` | `#7c3aed` |
| d5 | `#f0fdfa` | `#0d9488` |
| d6 | `#ecfeff` | `#0891b2` |
| d7 | `#f7fee7` | `#65a30d` |
| d8 | `#fdf2f8` | `#db2777` |

- The **number badge** is a rounded rectangle `(x + 10, y + 10, 36, 24)`, corner radius 6, 1.5 wide, filled `#ffffff` and outlined in the
  strong colour, with `D1` to `D8` centred at `(x + 28, y + 27)`, size 14, weight 700.
- The **name** is at `(x + 54, y + 27)`, size 15, weight 600: `Team`, `Problem`, `Containment`, `Causes`, `Corrective actions`,
  `Fix and validate`, `Prevention`, `Closure`.
- The **description** is at `(x + 10, y + 50)`, size 11, opacity 0.7, on one line (the longest, `How customers stay protected`, is
  `199.95` wide at size 11, inside the 250 of a panel): `Who is on the team`, `What went wrong`, `How customers stay protected`, `Why it
  happened`, `What will fix the causes`, `Proof that the fix works`, `How it will not come back`, `Review and close`.
- The **status marker** is the circle `(cx − 9, cy − 9, 18, 18)`, 2 wide, with `cx = x + 270 − 10 − 9 = x + 251` and `cy = y + 22`. When the
  status is `done` it is filled and outlined `#15803d` and carries a tick of two white lines, 2.5 wide: `(cx − 5, cy)` to `(cx − 1.5, cy + 4)`
  and `(cx − 1.5, cy + 4)` to `(cx + 5, cy − 4)`. Otherwise it is filled `#ffffff` and outlined `#64748b`; when the status is `active` it also
  carries the **left half** of the disc, the path `M cx,cy−9 A 9,9 0 0,0 cx,cy+9 Z`, filled and outlined `#64748b`, 1 wide. Open is an
  outlined circle, active a half-filled circle, done a filled circle with a tick.
- The **cause count**, D4 only and only when D4 holds at least one entry of kind `cause`: `k of m causes verified` (`1 of 1 cause verified`
  for one), where `m` is the number of those entries and `k` the number marked `verified yes`; at `(x + 10, y + 74)`, size 12, weight 600,
  opacity 0.9. Nothing else is derived.
- A panel with **no entries** shows a dashed box `(x + 10, y + header, 250, 36)`, no fill, outline `#94a3b8`, 1 wide, dash `4 3`, corner
  radius 4, holding the text `None written` centred at `(x + 135, y + header + 23)`, size 12, opacity 0.7. A discipline with no container is
  drawn the same way.

## 5. The entries

An entry is a box `(x + 10, y, 250, height)` filled `#ffffff`, outlined `#94a3b8`, 1 wide, inside its panel. The first entry is at
`y = panel y + header`; the next starts at `y + height + 8`. The limit for text inside an entry is `250 − 2 × 10 = 230`, and the left edge
of its text is `x0 = x + 10 + 10`. The entry is drawn from the top down, the **cursor** `c` starting at `entry y + 10`:

1. **Kind** (when the entry has one). A **badge**: a rounded rectangle `(x0, c, bw, 16)` with corner radius 8, 1 wide, with the kind word
   centred at `(x0 + bw / 2, c + 12)`, size 10, weight 700. Its width is `bw = estimate(word, 10) + 10`. The fill and the outline are:

| Kind | Fill | Outline |
|---|---|---|
| member | `#eff6ff` | `#1d4ed8` |
| fact | `#f1f5f9` | `#475569` |
| containment | `#fffbeb` | `#b45309` |
| cause | `#fef2f2` | `#b91c1c` |
| action | `#f0fdfa` | `#0f766e` |
| validation | `#ecfeff` | `#0e7490` |
| prevention | `#f7fee7` | `#4d7c0f` |

   An entry of kind `cause` also has the **verified mark** at the right end of the badge row: the circle `(mx − 6, my − 6, 12, 12)` with
   `mx = x0 + 230 − 6` and `my = c + 8`, 1.5 wide; when `verified` is `yes` it is filled and outlined `#15803d` with a tick of two white
   lines, 1.8 wide, `(mx − 3, my)` to `(mx − 1, my + 2.5)` and `(mx − 1, my + 2.5)` to `(mx + 3, my − 2.5)`; otherwise (`no`, or not
   written) it is filled `#ffffff` and outlined `#64748b`. The word `verified` or `not verified` is right-aligned at `(mx − 6 − 4, c + 12)`,
   size 10, weight 600, opacity 0.8. Then `c = c + 16 + 4`. An entry with no kind, or a kind that is not one of the seven, has no badge and no
   space.
2. **Title**, wrapped at size 13 to 230, `t` lines: line k is at `(x0, c + 13 + 17 × k)`. Then `c = c + 17 × t`.
3. **Note** (when there is one), wrapped at size 11 to 230, `n` lines: line k is at `(x0, c + 4 + 11 + 14 × k)`, size 11, opacity 0.7.
   Then `c = c + 4 + 14 × n`.
4. **Owner** (when there is one). The text is `Owner: ` followed by the owner as written, wrapped at size 11 to 230, `o` lines: line k is at
   `(x0, c + 4 + 11 + 14 × k)`, size 11, weight 600, opacity 0.85. Then `c = c + 4 + 14 × o`.

The **height** of the entry is `max(36, c + 10 − entry y)`. Nothing is calculated from an entry: no score, no mark of effective or not.

## 6. Colours and themes

The **colours** are the pale fills of the profile; a night or high-contrast theme maps a pale fill to its dark equivalent, and text takes
the view's text colour, so the shapes carry the meaning and the words carry the rest.

## 7. What the drawing does not say

The status markers, the verified marks and the two counts show what the team wrote. They are not checked against each other in the
picture: the six warnings of the rules file are diagnostics, and the drawing is the same with or without them. A report with every panel
done is a complete form, not an effective fix.

## 8. Unplaced entries and notes

The **bottom** of the picture is `rowTop + (first row height) + 16 + (second row height)`. An entry in no discipline is listed under the
picture. The k-th such entry (from 0, in the order written) is at `y = bottom + 28 + 22 × k`: a small square `(left, y − 10, 10, 10)` with no
fill and outline `#94a3b8`, 1.2 wide, and the title followed by a space and `(no discipline)` at `(left + 16, y)`, size 13. A container that
is not a panel (it names no discipline, an unknown one, or a second container for a discipline) is listed after them in the same way, with
a red square (`#dc2626`) and the title followed by a space and the text `(no discipline set)`, `(not a discipline)` or `(a second <d>)`.

A note stands at `x = left + 4 × 270 + 3 × 16 + 24 = frame.x + 1172`, `y = top`, 220 wide and as high as the note (its own height, 80 when it
has none), the next note 20 below.

## 9. Worked examples, recomputed by a test

All come from the conformance cases `eightd-*`, tested by `rendering-eight-disciplines.test.mjs`, which recomputes every number below from
this chapter, not from the code.

1. **A complete report** (`eightd-full`: D1, D2 and D3 done, D4 and D5 active, D6 to D8 open).
   - The strip is at (20, 64, 1128, 32) and says `3 of 8 disciplines done` at (32, 85). The first row starts at y = 108.
   - D1, entry 1, `Dana Reyes, quality lead`, has the kind `member` and the owner `Dana`. The badge is `57.00` wide (`estimate('member', 10) + 10 = 47 + 10`), so
     its word is at x = 40 + 28.5 = 68.5. The title is `188.05` wide at size 13, within 230, one line. The owner text `Owner: Dana` is one line. Height
     `10 + (16 + 4) + 17 + (4 + 14) + 10 = 75`; it is at (30, 168, 250, 75) with the badge word at (68.5, 190), the title at (40, 211) and the owner at (40, 230). Entry 2
     starts at y = 168 + 75 + 8 = 251 and is 57 high (no note, no owner: `10 + 20 + 17 + 10`).
   - D2 holds `Housings cracked at the side screw`: `225.10` at size 13 for `Housings cracked at the side` and `272.55` with ` screw`, over 230, so it wraps into two lines; with
     the note `14 of 600 units in one week` the height is `10 + 20 + 34 + 18 + 10 = 92`.
   - D4 holds two causes, so its header is 82 high and it says `1 of 2 causes verified` at (888, 182). The entries start at y = 108 + 82 = 190: the first (75 high, note
     `Tested at three settings`) has the filled tick and the word `verified` at (1112, 212); the second starts at y = 190 + 75 + 8 = 273, is 57 high, and has the outlined
     circle and `not verified`.
   - The natural height of D4 is `82 + 75 + 8 + 57 + 10 = 232`; D1 is `60 + 75 + 8 + 57 + 10 = 210`; D2 and D3 are `60 + 92 + 10 = 162`. So the first row is 232 high and all
     four panels are 232 high. The second row starts at y = 108 + 232 + 16 = 356 and is `60 + 75 + 10 = 145` high (D5; D6 and D8 show `None written`, D7 is 144). The bottom of the picture is 501.
   - D5 is at x = 20 and D6 at x = 306: the second row uses the same four columns as the first.
2. **Statuses** (`eightd-status`): D1 is done (filled, tick), D2 active (outlined with the left half filled), D3 open and D4 with no status (open, the default).
3. **Kinds** (`eightd-kinds`): the seven badges; an entry with no kind starts its title at `c = entry y + 10`; a note and an owner stand under the title.
4. **Causes** (`eightd-causes`): four causes, two of them `verified yes`: `2 of 4 causes verified`. `verified` on the member entry in D1 is not read and not drawn. A cause with no
   `verified` is drawn as `not verified`.
5. **The four warnings** (`eightd-cause-warning`, `eightd-validation`, `eightd-order`, `eightd-no-member`): drawn as written; the warnings are in the rules.
6. **An active panel with no entries** (`eightd-empty-active`): D3 shows the dashed `None written` box `(602, 168, 250, 36)` with its text at (727, 191); its status marker is active.
7. **A container with no discipline** (`eightd-no-discipline`): D5 is drawn empty, as in 6, and the container is listed under the picture with `(no discipline set)`; the entry it
   holds is listed as `Lower the torque limit (no discipline)`. The second row is now `max(120, 106, 106, 144, 106) = 144` high (D7), so the bottom of the picture is 500 and the entry's baseline is at y = 500 + 28 = 528.
8. **Two containers for one discipline** (`eightd-duplicate`): the entry of the second D4 container is stacked under the entries of the first, and the cause count counts it.
9. **An unknown discipline** (`eightd-unknown`): `d9` is not a panel; its entry and the container are listed under the picture, the entry first.
10. **An unplaced entry** (`eightd-unplaced`): `Loose entry (no discipline)` is listed with its baseline at y = 501 + 28 = 529.
11. **A note** (`eightd-note`): at x = 20 + 1080 + 48 + 24 = 1172, y = 64, 220 wide.
12. **Long text** (`eightd-long-titles`): every text wraps at 230, and both rows grow with their tallest panel.
13. **The night theme** (`eightd-dark`): the same places as the light picture; only colours follow the theme.

## Open points for the owner

1. **Words in other languages.** The discipline names and descriptions, the kind words, `verified`, `not verified`, `Owner:`, `None written` and the two counts are fixed
   English words in the drawing. A reader's language is not yet applied to them. DDN has no general way to translate words drawn inside a picture (only the gantt chart's month
   names follow a `language` option, from a table of the standard); this is the same open point as for the SIPOC headings, the PDCA stage titles and the DMAIC phase names.
2. **D6 name.** The sixth discipline is called `Fix and validate` (the catalogue says implementation and validation); a shorter name fits the panel header. Say if another is wanted.
3. **What the warnings do not claim.** A done D6 with a validation entry is still only what the team wrote: nothing here shows that the fix works.
4. **Order of entries.** The written order is the order of entries; there is no separate number to set.
5. **Not in this version:** a D0 emergency-response step, effectiveness statistics, sign-off workflow, cost, several reports on one page, automatic root-cause discovery.
