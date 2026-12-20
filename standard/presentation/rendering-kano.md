# Rendering: Kano model

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`kanoModel` in `graph-profiles.ts`, with the table, the categories, the counts and the checks in `profiles/src/kano.ts`) and the conformance cases whose names
begin `kano-` (cases 1246 to 1270). It applies to the profile `kano.model@1`, whose rules are in `standard/codex/KANO-RULES.md`. A Kano model record shows, for each **feature**,
how many responses fall in each of six **categories**. Each response is a pair of answers (how people feel if the feature is present, and if it is absent) and its category is looked up in the
**classification table the author wrote**. The picture records what was written: it never infers a preference from one answer, never recommends what to build, never applies a threshold or a coefficient, and does not define the survey.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.
**Responses are not drawn one by one.** They are drawn only as counts; the who and note texts of the responses are drawn as a list under the feature.

## 1. The input

In a view of `kano.model@1`:

- The view option `kano_table` (text, trimmed): the author's table (section 3).
- An element with the role `container` is a **feature**; its title is the feature name and its optional `x_kano.note` is drawn under the name. Features are taken in the order written. A feature with a kind other than `feature` is still a feature; its kind is drawn as `Kind not read: kind` under its note.
- An element with the role `object` is a **response** when its `x_kano.kind` is `response` or is not written. It belongs to the first feature that lists it as a member. It has `x_kano.functional`, `x_kano.dysfunctional`, optional `x_kano.who` and `x_kano.note`, and, when its element has a written title, that title. An object with another kind is **not a response** and is drawn under the panels (section 8). A response that no feature holds is **outside every feature** and is drawn under the panels (section 8).
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
is one empty line, which draws nothing. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text.

## 3. The table, the categories and the counts

- **The table text** is split at the commas (an empty part is ignored). Each part (trimmed) is split at its **last** equals sign: before it the pair, after it the category (trimmed). The pair is split at the slash into exactly two answers (trimmed). A part is **read** when the two answers are among `like`, `expect`, `neutral`, `tolerate`, `dislike` and the category is among `attractive`, `one-dimensional`, `must-be`, `indifferent`, `reverse`, `questionable`, all written exactly in lowercase. Any other part is **not read**. A cell (a pair) written twice keeps the **first** category; a second part with a **different** category is **written twice** and is not used; a second part with the same category is ignored.
- **The category of a response** is the category of its pair in the table, when both answers are among the five words; otherwise it has **no category**. A response with no category is counted in the number of responses and in no category.
- **The six counts** of a feature are the numbers of its responses whose category is, in this fixed order, `attractive`, `one-dimensional`, `must-be`, `indifferent`, `reverse`, `questionable`.
- **The most common category** of a feature: the text `no responses` when it has no response; `most common: none` when it has responses and none has a category; `most common: X` when exactly one category X has the highest count; otherwise `most common: tie`. It is a count, not advice.
- **The caption** is `f features, r responses` (`1 feature`, `1 response`), r being the number of responses written inside features.

## 4. The sizes

- `rowHeadW = ceil(max(whole('Dysfunctional', 11), whole(each answer, 11))) + 12`.
- `colW = max(64, ceil(max(whole(each category word, 11), whole(each answer, 11))) + 12)`. The table is `tableW = rowHeadW + 5 x colW` wide.
- `maxN` is the largest number of responses of a feature (all responses, classified or not); `unit = 360 / maxN` (0 when `maxN` is 0). A count c has the width `c x unit`.
- A **segment** (a category with at least one response) is `max(24, ceil(whole(number, 11)) + 8, c x unit)` wide. So no segment is narrower than 24, and a small count next to a big feature is wider than its share. The segments of a bar are placed left to right in the fixed order of the categories, each starting where the last one ended; categories with no response have none. `barLen` is their total width, which can be more than 360.
- `barArea = max(360, the longest barLen)`.
- `nameW = max(180, ceil(widest word among the feature names at 13, the feature notes at 11 and the Kind not read texts at 11))`.
- The **info column**: the lines `n responses` (13, bold), the most common text (13) and, when some response has no category, `not classified: k` (11). `infoW = max(96, ceil(widest of these lines))`.
- `panelW = 8 + nameW + 16 + barArea + 16 + infoW + 8`. `contentW = max(tableW, panelW)`. `limit = max(contentW, 360)` is the width of every block of text.

## 5. The heading, the table and the key

- **The heading** is a block at (32, 64), `limit` wide: the line `Classification table` (13, bold, baseline 13 below the top of the block, wrapped at `limit`), then the explanation (11, opacity 0.8): `Rows: the functional answer (how it feels if the feature is present). Columns: the dysfunctional answer (how it feels if the feature is absent).`; with no `kano_table` written the text is `No kano_table is written, so no cell is filled. Rows: the functional answer. Columns: the dysfunctional answer.` Each title line is 17 high and each explanation line 14. `headH` is their total.
- **The grid** starts at `gridTop = 64 + headH + 8`, at x = 32. It is `tableW` wide and 200 high: a heading row 40 high, then five rows 28 high. Every cell is a rounded rectangle (radius 4, outline `#cbd5e1` 1 wide). The corner cell is `rowHeadW` wide with `Dysfunctional` (11, bold, right-aligned 6 from the cell's right edge, baseline 17 below the top) and `Functional` (11, bold, 6 from the left, baseline 32 below the top). The five column cells (each `colW` wide) hold the answers in the fixed order (11, bold, centred, baseline 20 + 11/3 below the top). The five row cells hold the answers (11, bold, 6 from the left, baseline 14 + 11/3 below the row top). The 25 cells hold the category word (11, centred, baseline 14 + 11/3 below the row top) of the pair when the table has it, filled with the pale colour of the category; a pair not in the table is a **blank** white cell. The row is the functional answer, the column the dysfunctional answer.
- The pale colours are `#dcfce7` attractive, `#eff6ff` one-dimensional, `#fef2f2` must-be, `#f1f5f9` indifferent, `#fef3c7` reverse and `#f5f3ff` questionable; the strong colours (outline of a segment, 2 wide) are `#15803d`, `#1d4ed8`, `#b91c1c`, `#64748b`, `#a16207` and `#7e22ce`. The pale fills are light enough for the night theme to turn them into its own background; the strong outlines are kept, and the words and numbers are text, so no meaning is carried by colour alone.
- **The key** starts at `keyTop = gridTop + 200 + 16`. A first line `Bar colours, in this order:` (11, opacity 0.8, baseline 11 below `keyTop`) is followed on the same line by a swatch (12 x 12, pale fill, strong outline 2 wide) and the category word (11) for each category: the first at 8 after the end of the first text, each next one 14 after the end of the last word; an item that would end beyond `32 + limit` starts a new line 18 lower at x = 32. Under the last line, 6 below its row of 14, come the lines of the text `Each bar counts the responses of a feature in these categories, left to right; a category with no response is left out of the bar. A segment is at least 24 wide. All bars use one scale: the feature with the most responses is 360 wide.` (11, opacity 0.8, wrapped at `limit`, 14 per line).

## 6. The panels

The panels start at `keyTop + keyH + 16`, one under the other with 16 between them, each `panelW` wide. For the feature number k:

- **Left column** (x = 32 + 8): the name (13, bold, wrapped at `nameW`, 17 per line, baseline 13 below the first line's top); then, 4 below the name, the note lines and the `Kind not read` lines (11, opacity 0.8, wrapped at `nameW`, 14 per line). `leftH` is their total with the 4.
- **Middle column** (x = `barX = 32 + 8 + nameW + 16`): the bar (section 7), 24 high; under it, 6 below the bar, the six counts as the text `attractive 4, one-dimensional 3, ...` (all six words, zeros included, 11, wrapped at `barArea`, 14 per line). `midH = 24 + 6 + 14 x lines`.
- **Right column** (x = `barX + barArea + 16`): `n responses` (13, bold), the most common text (13), 17 per line; the `not classified: k` line (11, opacity 0.8), 34 below the top of the column. `rightH = 17 x min(2, lines) + (14 when there are three)`.
- `topH = max(leftH, midH, rightH, 24)`. Under the columns, 8 below them, the **list**: for each response in the order written, when it has no category the line `Not classified, who: functional/dysfunctional` (who, else the title, else `a response`; a word missing is `-`), then the line `title - who: note` made of the parts that are written (a title, then `who: note` with the parts that are written joined by `: `, joined by ` - `); a response with none of these draws no line. Lines are 11, opacity 0.8, wrapped at `panelW - 16`, 14 per line. A text longer than a line wraps; nothing is cut.
- The panel is `8 + topH + (8 + 14 x lines when there is a list) + 8` high, a rounded rectangle (radius 8, `#f8fafc`, outline `#cbd5e1` 1 wide), its top at the running y; texts are placed from `ty = y + 8`.

## 7. The bar

The bar of a feature is one item at (`barX`, `ty`), `max(1, barLen)` wide and 24 high: a vertical rule 1 wide at `barX` (colour `#94a3b8`, from `ty` to `ty + 24`) so that an empty bar still shows where it begins, then for each segment a rectangle (pale fill of the category, strong outline 2 wide) at `barX + x`, `ty`, the segment width and 24, and its number (11, bold, centred, baseline 24 / 2 + 11 / 3 below `ty`).

## 8. Under the panels, the caption and the notes

- **Under the panels**, 16 below the last panel, as one block of lines (11, opacity 0.8, wrapped at `limit`, 14 per line), in this order: `Table part not read: part` for each part not read; `Table cell written twice, not used: part`; `Outside every feature, title - who: note: functional/dysfunctional` (the parts written, `-` for a missing word) for each response no feature holds; `Not a response, title: kind word` for each object of another kind. When there is none, no block is drawn.
- **The caption** is a rounded rectangle (radius 6, `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `whole(caption, 13) + 16` wide, 24 below the last block, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand 24 to the right of the widest block, from the top of the picture, 220 wide, 20 apart.

## 9. A worked example: the full record (`kano-full`)

The table is the commonly published one, written out by the author (25 cells). With the sizes of section 4: `rowHeadW = 108`, `colW = 120`, `tableW = 708`. The pair `like/dislike` is in row `like`, column `dislike` and gives `one-dimensional`; `dislike/like` gives `reverse`.

Four features have 12, 15, 20 and 8 responses; `maxN = 20`, so `unit = 360 / 20 = 18`. The counts and the most common categories are:

| Feature | attractive | one-dimensional | must-be | indifferent | reverse | questionable | most common |
|---|---|---|---|---|---|---|---|
| Works without a connection | 4 | 3 | 2 | 1 | 1 | 1 | attractive |
| Password reset by email | 1 | 2 | 9 | 2 | 0 | 1 | must-be |
| Dark theme | 3 | 1 | 0 | 11 | 3 | 2 | indifferent |
| Share a list with a friend | 4 | 2 | 0 | 1 | 1 | 0 | attractive |

The bar of the first feature: 4 x 18 = 72, 3 x 18 = 54, 2 x 18 = 36, and the three single responses are 18 wide, so each is raised to the minimum 24: the segments start at 0, 72, 126, 162, 186 and 210 and the bar is 234 wide. The bar of the second feature: 24 (the single response, raised from 18), 36, 162, 36 and 24 (no reverse segment), 282 wide. The third: 54, 24 (raised from 18), 198, 54, 36, a bar of 366, which is more than 360 and so makes `barArea = 366`. Then `nameW = 180`, `infoW = 195`, `panelW = 8 + 180 + 16 + 366 + 16 + 195 + 8 = 789`.

The heading is 45 high (one title line and two explanation lines: 17 + 14 + 14), so the grid starts at y = 64 + 45 + 8 = 117 and ends at 317; the key starts at 333. The panels follow, 118, 74, 74 and 74 high (the first holds the feature note and a two-line list), and the caption stands 24 under the last panel: `4 features, 55 responses`. `rendering-kano.test.mjs` recomputes all of this from the conformance cases and compares it with the committed scenes.

## 10. Minimum width, one scale

`kano-large-count` has one feature with 120 responses next to two small ones. `unit = 360 / 120 = 3`. The large feature has segments of 180, 90 and 60, and 31 for the 10 indifferent responses (30 raised to 31, so that the bar is 361 wide, more than 360, and `barArea` is 361; the width of the number `10`, `ceil(whole("10", 11)) + 8`). The small feature with one response in each of three categories has three segments of 24, not 3: the minimum width protects the number inside. The bars stay on one scale, so the picture says that the small feature has few responses, while the minimum makes sure its counts can be read; the texts under the bars give the exact numbers.

## 11. The night theme

The pale fills become the background colour of the theme and the text takes the theme's ink; the strong outlines of the segments and of the key are kept. `kano-dark` is `kano-full` under the night theme and has the same geometry.
