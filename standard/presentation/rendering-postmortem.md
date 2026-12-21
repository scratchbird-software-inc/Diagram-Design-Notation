# Rendering: postmortem record

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`pmRecord` in `graph-profiles.ts`, with the entries, the numbers, the Addresses, the caption and the checks in `profiles/src/pm.ts`) and the conformance cases whose names
begin `pm-` (cases 1489 to 1513). It applies to the profile `pm.record@1`, whose rules are in `standard/codex/PM-RULES.md`. A postmortem record lists what happened (the events), the contributing
factors the author names with their evidence, and the follow-up actions with the factors each addresses, **as the author wrote them**. The picture never infers a cause, never names a root cause, never assigns
blame and never says that a follow-up will prevent a recurrence. Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: rows and cards grow, nothing is cut.

## 1. The input

In a view of `pm.record@1`:

- The view options `pm_title`, `pm_incident`, `pm_summary`, `pm_impact` and `pm_note` (text, trimmed): section 5.
- An element with the role `object` is an **entry**, and its `x_pm.kind` says which: `event`, `factor` or `action`. The three kinds are drawn in three sections; inside a section the entries stand in the order written. An element with no kind or another kind is listed under a last heading (section 9); an unknown kind is an error and a missing kind is a warning while drafting and an error in a review. Its title is what happened (event), the contributing factor as the author states it (factor) or the follow-up action (action); the other fields (`time`, `source`, `category`, `evidence`, `owner`, `due`, `status`, `addresses`, `note`) are text, trimmed.
- An element with the role `note` is a **note of the drawing** (section 10). The profile has no relation; other connects are not drawn.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` (`left`) and `y = 64` (`top`).
A view with no element draws nothing.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split; a text with no words
has no line. `widest(text, s)` is the estimate of the widest word, rounded up to a whole number. `whole(text, s)` is the estimate of the whole text, rounded up to a whole number.

## 3. Numbers, addresses, statuses and the caption

- The **factor numbers** are the places of the factors in the order written, from 1 (`F1`, `F2`, ...). The **action numbers** are the places of the actions, from 1 (`A1`, `A2`, ...). Events are not numbered.
- `addresses` is split at every semicolon, each item trimmed, empty items dropped. An item **matches** the factor with the same title, **ignoring capital letters and spaces at both ends**; when two factors have the same title the first one is matched. The **Addresses cell** of an action holds the numbers of the matched factors, each once, in rising order, written `F1, F3`. An item that matches no factor is never drawn; an action that matches nothing has an empty cell.
- The **status** of an action is one of `open`, `in progress`, `done`, `dropped` (the **known** words, lowercase). Any other word (including `Done`) is an error; it is drawn as written in a grey chip and not counted. A missing status draws no chip.
- The **caption** is `e events, f factors, a actions: o open, p in progress, d done, x dropped`. The three counts are always written (`1 event`, `1 factor`, `1 action`); a status count of zero is left out of the list, and the colon and the list are left out when no action has a known status (`0 events, 0 factors, 0 actions`).

## 4. The width of the action table and of every section

The table has seven columns, left to right: **No.**, **Action**, **Owner**, **Due**, **Addresses**, **Status**, **Evidence**, at least `44, 220, 110, 90, 100, 112, 180` wide. Each is also at least `widest(heading, 11) + 12`.

- No.: `whole("A" + count of actions, 13) + 12`.
- Action: `widest(x, size) + 12` for the title (12) and the note (11).
- Owner, Due, Addresses, Evidence: `widest(word, 12) + 12` for every word the column holds (the Addresses text is the cell of section 3).
- Status: `whole(word, 11) + 26 + 12` for every status written (the chip, section 8).

`tableW` is the sum. The columns stand side by side from `left`, whether or not there is an action (an empty record still has the widths of the minimum). The **width of every section** is

`wide = max(tableW, 360, widest(title, 16) + 24, widest(x, 13) + 24 for the incident, the summary, the impact and the note, EV + 6 + widest of each event title (13), source line (11) and note (11), 52 + 8 + widest of each factor title (13), category (11), evidence line (12) and note (11))`

where `TW = max(90, 12 + widest(time, 12) of every event)` is the width of the time column and `EV = TW + 26`. The words `Source: ` and `Evidence: ` are part of the lines they begin.

## 5. The band

The band is drawn when any of the five options is written. It is `wide` wide at (left, top) and holds blocks in this order, a block being left out when its text is empty: the **title** (wrapped at `wide - 24`, size 16, bold 700, 20 per line), the **incident** (13, bold 600, 17 per line), the **summary** and the **impact** (each with a small heading `Summary` or `Impact`: 11, bold 700, opacity 0.75, 14 high, followed by the text at 13, 17 per line) and the **note** (13, 17 per line). Text starts 12 from `left`; the first baseline of a block of size s is `s` below its start (a heading's baseline is 11 below its start); blocks are 4 apart.

The height is `8 + the heights of the blocks + 4 per gap between blocks + 8`. It is a rounded rectangle (radius 8, fill `#eff6ff`, outline `#1d4ed8` 1.5 wide). `y` then stands at `top + height` (at `top` when there is no band).

## 6. The Timeline

Every section begins with a **heading**: 16 below the end of the section before (none before the first block when there is no band), the text (15, bold 700) at `left` with its baseline 15 below the start. The heading takes `15 + 9 = 24`. A section with no entries has the words `none written` (12, opacity 0.75) at `left + 12`, baseline `15 + 9 + 14` below the start of the heading, and the heading takes `22` more.

An **event row** starts at `y` and is `max(28, 16 + 17 x titleLines + 14 x (sourceLines + noteLines), 16 + 15 x timeLines)` high. The **time** (12, bold 600, wrapped at `TW - 6`) is at `left`, baselines `8 + 12` below the top; the **title** (13, wrapped at `wide - EV - 6`, 17 per line) is at `left + EV`, first baseline `8 + 13` below the top; the **source** (`Source: ` + the text, 11, opacity 0.75, 14 per line) follows the title and the **note** (11, opacity 0.75) follows the source. Rows touch: the space is inside the rows.

The **dot** of an event is an ellipse 10 by 10, filled and outlined in the dot ink (section 11), its middle at `x = left + TW + 8` and `y = row top + 16`. The **rule** is one path from the middle of the first dot to the middle of the last, `M x,y1 V y2` (no fill, `#94a3b8`, 2 wide); a single event has no rule.

## 7. The factors

A factor is a **card**: a rounded rectangle (radius 6, fill `#f8fafc`, outline `#cbd5e1` 1 wide), `wide` wide, `max(28, 16 + 14 x categoryLines + 17 x titleLines + 15 x evidenceLines + 14 x noteLines)` high; cards are 8 apart. The number (`F1`, 13, bold 700) is 8 from the left and its baseline `8 + 13` below the top. The text starts 52 from `left` and is wrapped at `wide - 52 - 8`: the **category** (11, bold 700, opacity 0.75, 14 per line), the **factor text** (13, 17 per line), the **evidence line** (`Evidence: ` + the text, 12, 15 per line) and the **note** (11, opacity 0.75, 14 per line), the first baseline of each block being its size below its start (the card starts the text 8 below its top).

## 8. The actions

- **The head** is one row of seven cells (rounded rectangles, radius 4, fill `#f1f5f9`, outline `#cbd5e1` 1 wide), `max(28, 12 + 14 x lines)` high, the heading (11, bold 700, 14 per line) 6 from the left of its cell, the first baseline `6 + 11` below its top.
- **An action row** starts where the head (or the previous row) ended. Its seven cells are rounded rectangles (radius 4, outline `#cbd5e1` 1 wide; fill `#f1f5f9` for No. and Action, `#ffffff` for the others) as wide as their columns. Texts are wrapped at the column width minus 12 and start 6 from the left of the cell: the number (`A1`, 13, bold 700; first baseline `6 + 13`), the action (12, 15 per line; first baseline `6 + 12`) with its note under it (11, opacity 0.75, 14 per line), the owner, the due text, the Addresses cell and the evidence (12, 15 per line; first baseline `6 + 12`).
- The **status chip** is a rounded rectangle at (cell left + 6, row top + 6), `whole(word, 11) + 26` wide and 20 high (radius 10, fill `#ffffff`, outline 1.5 wide), with a dot (an ellipse 8 by 8 at 6 right and 6 below the chip's top left, filled and outlined in the same colour) and the word (11, bold 700) 18 from the chip's left and 14 below its top. The colour is `#2563eb` for open, `#d97706` for in progress, `#16a34a` for done, `#64748b` for dropped and `#94a3b8` for any other word. The chip is white because a pale fill with light text would vanish under a dark theme.
- **The row height** is the largest of 28, `12 + 15 x titleLines + 14 x noteLines`, 32 when a status is written (the chip) and `12 + 15 x lines` for each of the text cells.

## 9. The last heading

When an element has no kind or an unknown kind, the heading `Kind missing or unknown` follows the actions. Each such element is one block of text (12, 15 per line, wrapped at `wide - 24`, from `left + 12`, first baseline `2 + 12` below its start): its title and `(kind written: the word)`, or `(no kind written)`. A block is `4 + 15 x lines` high. They are not counted in the caption.

## 10. The caption and the notes

- **The caption** (section 3) is a rounded rectangle (radius 6, fill `#f8fafc`, outline `#94a3b8` 1 wide), 28 high and `estimate(caption, 13) + 16` wide (the estimate **not** rounded up), 24 under the last block, at `left`, with the caption (13, bold 600) 8 from its left and 19 below its top.
- **Notes** stand `24` to the right of the sections (`left + wide + 24`), from `y = 64`, 220 wide, 20 apart.

## 11. The night theme

The night theme maps every fill lighter than 0.97 (relative luminance) to its surface colour and every other fill lighter than 0.85 to its background colour, every line lighter than 0.6 to its rule colour and dark text to its ink; mid-tones are kept. A dot filled with the theme's own ink would be mapped to the surface and vanish, so under a theme marked dark the **dots** are drawn with the **accent** of the theme (a mid-tone the mapping leaves alone) and under any other theme with the ink `#1e293b`. The rule and the chip outlines are mid-tones and the chips are white, so they stay readable in every theme. `pm-dark` is `pm-full` under the night theme and has the same geometry.

## 12. A worked example: `pm-worked`

The title `Slow shop`, the incident `INC-7`, a summary and an impact, three events, two factors (`No load test`, `Late alarm`) and three actions: `Add a load test` (open, addresses `No load test`), `Page sooner` (done, addresses `Late alarm; No load test`) and `Write steps` (in progress, addresses `late alarm`). Every column stays at its minimum except Status (`in progress` makes its chip `whole("in progress", 11) + 26 = 108` wide, so the column is `108 + 12 = 120`): the columns are `44, 220, 110, 90, 100, 120, 180` and `tableW = 864 = wide` (`TW = 90`, `EV = 116`).

The band holds the title (20), the incident (17), `Summary` and its text (14 + 17) and `Impact` and its text (14 + 17): `8 + 99 + 12 + 8 = 127` high at (32, 64), and ends at 191. The `Timeline` heading starts at `191 + 16 = 207` (its baseline at 222) and the first row at 231. Event 1 (title and source, one line each) is `16 + 17 + 14 = 47` high, with its dot's middle at `231 + 16 = 247`; event 2 (title, source and note) starts at 278, is `16 + 17 + 28 = 61` high, dot at 294; event 3 (title only) starts at 339, is 33 high, dot at 355; the Timeline ends at 372. The rule is `M 130,247 V 355` (130 = 32 + 90 + 8).

The `Contributing factors` heading starts at 388 and the first card at 412. Card F1 (category, title and evidence line) is `16 + 14 + 17 + 15 = 62` high; card F2 (no category) starts at 482 (412 + 62 + 8) and is 48 high; the section ends at 530. The `Follow-up actions` heading starts at 546, the head at 570 (28 high) and the rows at 598: row A1 is 32 high (the chip), row A2 is 42 high (its evidence `Alarm settings of 2 June` takes two lines), row A3 is 32 high; the table ends at 704. The Addresses cells are `F1`, `F1, F2` (`Late alarm` is F2 and `No load test` is F1, written in rising order) and `F2` (`late alarm` matches ignoring capitals). The caption is `3 events, 2 factors, 3 actions: 1 open, 1 in progress, 1 done`, at (32, 728), `estimate(caption, 13) + 16` wide. `rendering-postmortem.test.mjs` recomputes the columns, the band, the rows, dots, rule, cards, table cells, chips, Addresses cells and caption of this and of every other case of the profile from this chapter and finds each one in the committed scene.
