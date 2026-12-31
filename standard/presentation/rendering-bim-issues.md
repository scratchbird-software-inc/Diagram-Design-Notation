# Rendering: BIM issue coordination

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`bimIssues` in `bim-issues.ts`, with the counts, the order, the days and the checks in `profiles/src/bcf.ts`) and the conformance cases whose names
begin `bcf-`. It applies to the profile `bim.issues@1`, whose rules are in `standard/codex/BIM-ISSUES-RULES.md`. An issue record shows **the topics the author wrote** grouped by the **status the author named**, and for each topic the **comments** in the
order of their time, the **referenced components**, the **viewpoints** and the **attachments**, with a **report of the unsupported content**. It is the record of the issues **as written**: it **reads no BCF package, writes none, reads no geometry, finds no clash, edits no model and has no built-in status, priority or type word**.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `bim.issues@1` there are no view options.

- An element with the role `container` is a **topic**; its title is its name (a topic with no title is drawn with its identifier, as every element is; a model built another way may have none, and it is then drawn as `no title`), and `x_bcf.status`, `x_bcf.priority`, `x_bcf.topic_type`, `x_bcf.assigned_to`, `x_bcf.creator`, `x_bcf.created` and `x_bcf.due` are text. Topics are taken **in the order written** and numbered **T1, T2, ...** in that order. At most **40** are drawn as cards (section 7); the items of every topic stand in the tables.
- An element with the role `object` that a topic lists as a member (the first topic that lists it holds it) and whose `x_bcf.kind` is `comment` is a **comment**: its title is the text, `x_bcf.author` the author, `x_bcf.at` a time. With the kind `component` it is a **referenced component**: its title is the name, `x_bcf.ifc_guid` the GUID. With the kind `viewpoint` it is a **viewpoint**: `x_bcf.snapshot` is a file name, its title (optional) a label and `x_bcf.note` an optional note. With the kind `attachment` it is an **attachment**: `x_bcf.file` is a file name, `x_bcf.supported` is `yes` or `no`, `x_bcf.reason` is text, its title (optional) a label. Items are taken in the order written. **Every one that a topic holds is drawn**, whatever is wrong with it.
- A field is read only on the kind that has it: `author` and `at` on a comment, `ifc_guid` on a component, `snapshot` and `note` on a viewpoint, `file`, `supported` and `reason` on an attachment. **A field written on another kind is not read and is written under the picture with its value** (section 6).
- An object that no topic lists, an object inside an object, a topic inside a topic (it is read as a topic of its own, after the outer one), an object with another kind and an object with no kind are **not read as items**; they are written under the picture (section 7).
- An element with the role `note` is a **note of the drawing** (section 8).

A **time** is `YYYY-MM-DD`, `YYYY-MM-DDThh:mm` or `YYYY-MM-DDThh:mm:ss`: four digits for the year (1000 to 9999), two for each other part, a real calendar date (the leap rule: a year divisible by 4, except a year divisible by 100 that is not divisible by 400, has 29 days in February), an hour from 00 to 23, minutes and seconds from 00 to 59, **no zone**. A time that does not read is still drawn, as written.
The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The derived values

- **The counts.** The number of topics (all of them, also those over the limit of 40 cards), and of their comments, components, viewpoints and attachments. **The caption** reads `t topics, c comments, k components, v viewpoints, a attachments` (`1 topic`, `1 comment`, `1 component`, `1 viewpoint`, `1 attachment`). A card ends with a line that gives the same four counts for its topic, `c comments, k components, v viewpoints, a attachments`.
- **The bands.** Two topics are in one band when their status words are the same after the capital letters are made small and runs of white space are made one space; the band is named by the status **as the first of its topics wrote it** (trimmed at both ends). Bands stand in the **order in which their statuses first appear**; the topics with **no status** form the band `No status written`, which stands **last**. Inside a band the topics keep the order written. The heading of a band reads `status: n topics` (`1 topic`).
- **The order of the comments.** A time is turned into `YYYY-MM-DDThh:mm:ss` (a missing time of day, or missing seconds, is 00); two times are ordered as that text. The comments of one topic are ordered **earliest first**; comments with the same time keep the order written; a comment whose time is missing or does not read stands **after all the others, in the order written**. The topics themselves stay in the order written, so the table of comments lists topic T1's comments, then T2's, and so on.
- **The days.** For a topic: the number of days from the **date** of `created` to the date of `due` (the time of day is not used; the days are counted on the calendar, so a leap day counts). It may be zero or **negative**, is written `n days` (`1 day`, `-1 day`, `0 days`) and is **never judged**. When either time is missing or does not read the line says `not computed`.
- **In topics.** For a component with a GUID: the number of topics that hold a component with the same GUID, compared exactly as written. A component with no GUID has `-`.
No number is added over topics or averaged.

## 4. The cards

The caption (28 high, `whole(caption, 13) + 16` wide, at `y = 64`) is followed by the sentence
`Issue record as written; no geometry is read, no clash is detected and no package is read or written. Created to due is the number of days from the date of created to the date of due; the comments of a topic are in the order of their time.` (11, wrapped at 468, 14 between lines, the first baseline 11 below `y = 98`, 480 wide). The first band starts 16 below the sentence.

- **A band** is a heading, `status: n topics` (13, bold, the box 15 high and `whole(heading, 13)` wide, the baseline 13 below its top), and 6 below it the cards. The cards of a band stand **three in a row**, left to right in the order written, 8 apart, then the next row 8 below the tallest card of the row; **every card has one width** and **the cards of one row have the height of the tallest of that row**. The next band starts 16 below the last row.
- **The width of a card**: `cardW = max(220, 18 + needed)`, `needed` being, over every card drawn, the widest word of its parts: the head (12) and each other part (11). `textW = cardW - 18`.
- **The parts of a card** (the head is `T` followed by the number, a space and the title; the other parts follow in this order, each a line that is wrapped at `textW` if it is longer): `Priority: x`, `Type: x`, `Assigned to: x`, `Creator: x`, `Created: x`, `Due: x` (`not written` for a part that is missing), `Created to due: d` (section 3) and the line of the four counts.
- **A card** is a rounded box (radius 4, fill `#ffffff`, outline `#cbd5e1`, 1 wide) with a **stripe**, a rectangle 6 wide from 1 below its top to 1 above its bottom at its left edge, in `#0077b6`. The text is at 12 from the left of the card: the head first (12, bold), the first baseline `6 + 12` below its top, 15 between lines; then a gap of 4, then the other parts (11, 14 between lines). A card is `12 + 15 x (lines of the head) + 4 + 14 x (lines of the other parts)` high before it is made as tall as the tallest of its row. **The stripe has one colour for every card: no colour says anything about a status or a priority.**
- **Colours.** Text takes the ink of the theme (`#1f2933` under a light theme, `#f1f5fc` under a dark one) whatever colour is asked for. **Under a theme marked dark** the theme repairs the fills, the outlines and the ink of text; the stripe keeps its colour.

## 5. The tables

There are four, one under the other, each started 24 below the one before (the first 24 below the last band) at `x = 32`: `Comments by topic and time` (columns `Topic`, `Time`, `Author`, `Comment`), `Referenced components` (`Topic`, `IFC GUID`, `Name`, `In topics`), `Viewpoints` (`Topic`, `Viewpoint`, `Snapshot`, `Note`) and `Attachments` (`Topic`, `Attachment`, `File`, `Supported`, `Reason`).
The heading of a table is 13 bold (the box 15 high, the baseline 13 below its top) and 6 below it comes the table.

- **The rows** are the comments (topic by topic, each topic's in the order of section 3), the components, the viewpoints and the attachments of every topic, in the order written. The first cell is the topic, `T` and its number (bold). The cells of a comment are its time (`not written` when missing), its author (`not written`) and its text (`no text`); of a component its GUID (`not written`), its name (`no name`) and `In topics` (section 3); of a viewpoint its title, its snapshot (`not written`) and its note; of an attachment its title, its file (`not written`), the word `yes` or `no` (a word that is written and is neither is written followed by ` (not read)`; one that is missing is `not written`) and its reason. A title, a note or a reason that is not written is an **empty cell**. A table with no row is its heading and `None written` (11, 14 high, the baseline 11 below its top) and nothing else.
- **The width of a column** is `max(56, 12 + widest, min(360, 12 + whole))` where `widest` is the widest word, and `whole` the whole text, over the cells of the column (size 12) and its heading (size 11), each the largest. A word is never split, so a long word makes the column wider than 360. `tw` is the sum of the widths.
- **The heading row** is `hT = max(24, 12 + 14 x (the most lines of a heading wrapped at its column width - 12, size 11))` high; each heading (11, bold) is at 6 from the left of its column, the first baseline `6 + 11` below the top, 14 between lines. Cells have the fill `#f1f5f9`, the outline `#cbd5e1`, radius 4, 1 wide.
- **A row** is `max(28, 12 + 15 x (the most lines of a cell wrapped at its column width - 12, size 12))` high. A cell (12, at 6 from the left of its column, the first baseline `6 + 12` below the top of the row, 15 between lines; the first column bold) has the fill `#ffffff`, the outline `#cbd5e1`, radius 4, 1 wide.
- **At most 200 rows** are drawn in each table (section 7).

## 6. The report and the lists

Each is a block started 24 below what stands above it, `wide` wide, with a heading (15, bold, baseline 15 below the top of the block) and, from 6 below the heading, one entry for each line, wrapped at `wide - 24` (size 11, at `x = 32 + 12`, the first baseline 11 below the top of the entry, 14 between lines, 2 between entries). A block is `15 + 6 + (for each entry, 14 x its lines + 2)` high. `wide = max(whole(caption, 13) + 16, 480, 360, the width of the widest band (the cards of its first row and the gaps), tw of each table)`.

- **Unsupported content** (drawn whenever there is a topic). The first entry is `Marked supported no: u of a attachments.` (`1 attachment`), u the attachments whose word is `no` and a all the attachments of every topic; then one entry for each such attachment, in the order written: `T3, file: reason` (`no file` and `no reason written` for what is missing). An attachment whose word is anything but `no` is not in it.
- **Not drawn** (a block with the heading `Not drawn`, only when there is a line), the lines in the order found: an object outside every topic (`Outside every topic, not read as comment: Stray comment`, without `as ...` when it has no kind), an element with no kind (`No kind written: name`) or another kind (`name (kind written: note)`), then, for each item in the order written, each field written on an item of a kind that does not read it (`T1, comment "Which one moves?": note is not a field of a comment (not read): the value`; the fields are looked at in the order `author`, `at`, `ifc_guid`, `snapshot`, `note`, `file`, `supported`, `reason`; `with no title` replaces the quoted title when it has none), then the topics over the limit (`Not drawn as a card (more than 40 topics): T41 title`), then the rows over the limit, table by table (`Not drawn (more than 200 comments): T1, time, author, text`; the same for components, viewpoints and attachments, with the parts of that table).

## 7. The limits

**At most 40 topics** are drawn as cards (the first 40 in the order written); each of the others is a line under the picture and **its items are drawn in the tables and counted like all others**. **At most 200 rows** are drawn in a table (the first 200 in the order of the table); each row over the limit is a line under the picture. The caption counts every item of every topic, **including the rows over the limit of 200**. Each limit is a warning.

## 8. The items

The caption, the sentence, then for each band its heading followed by its cards, the heading of each table followed by its heading row and each of its rows (or by `None written`), the report Unsupported content and the list Not drawn are separate items, in this order, so a program can find each by its bounds.

## 9. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 10. The worked example

Case `bcf-worked`: three topics. **T1 Duct meets the beam**, status `Open`, priority High, created `2026-03-09T10:15`, due `2026-03-20`, two comments written out of order (`2026-03-10T08:45` first, `2026-03-09T10:20` second), two components (a duct and a beam) and one viewpoint. **T2 Door too narrow**, status `open`, created `2026-03-11`, due `2026-03-08`, one comment, a component with the **same GUID as the duct** and one attachment marked `no`. **T3 Wrong grid label**, status `Closed`, created `2026-03-05`, no due, one comment and one attachment marked `yes`.
**The counts**: 3 topics; comments 2 + 1 + 1 = 4; components 2 + 1 + 0 = 3; viewpoints 1; attachments 0 + 1 + 1 = 2. The caption is `3 topics, 4 comments, 3 components, 1 viewpoint, 2 attachments` (`whole(caption, 13) + 16 = 496` wide).
**The bands**: `Open` and `open` are one band, named `Open` (the first spelling), holding T1 and T2; `Closed` holds T3. **The days**: T1 from 2026-03-09 to 2026-03-20 is **11 days**; T2 from 2026-03-11 to 2026-03-08 is **-3 days**; T3 has no due, so `not computed`. **The order**: T1's comments stand `2026-03-09T10:20` then `2026-03-10T08:45`. **In topics**: the duct's GUID is held by T1 and T2, so its two rows have **2**; the beam's has **1**.
**The sizes**: the sentence wraps to four lines (`y = 98`, 56 high), so the first band starts at `98 + 56 + 16 = 170`; `cardW = 220` (the widest word is far under 202). A card has a head of one line and nine other lines (the seven parts, and the line of counts, which wraps to two), so it is `12 + 15 + 4 + 14 x 9 = 157` high. The first band: heading at 170 (15 high), cards at `170 + 21 = 191` and x = 32 and 260; the second band starts at `191 + 157 + 16 = 364`, its card at 385; the last row ends at 542.
**The tables**: the first starts at `542 + 24 = 566`; its heading row at 587 is `hT = 12 + 14 = 26` high, the four columns are 56, 142 (`2026-03-09T10:20` is `whole = 130`, so `12 + 130`), 63 and 139 wide (`tw = 400`), and the four rows, each 28 high, start at 613, 641, 669 and 697; the next table starts at `725 + 24 = 749`. The components table starts at 749 (rows at 796, 824, 852, `tw = 427`), the viewpoints at `880 + 24 = 904` (one row at 951, `tw = 352`) and the attachments at `979 + 24 = 1003` (rows at 1050 and 1078, `tw = 469`); the report starts at `1106 + 24 = 1130`, is `15 + 6 + 16 + 16 = 53` high and says `Marked supported no: 1 of 2 attachments.` and `T2, run-07.nwd: A closed format`.
`wide = max(496, 480, 360, 2 x 220 + 8 = 448, 469) = 496`.
The test `project/tests/sbn/verification/rendering-bcf.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
