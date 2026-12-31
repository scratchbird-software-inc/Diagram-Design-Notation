# Rendering: decision history

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`decisionHistory` in `decision-history.ts`, with the decisions, the counts and the checks in `profiles/src/decision.ts`) and the conformance cases whose names
begin `decision-`. It applies to the profile `decision.history@1`, whose rules are in `standard/codex/DECISION-HISTORY-RULES.md`. A decision history shows **decisions** in the order the author wrote them, each with its **status**, its **date** and its **question**,
its **alternatives** (the chosen one marked), its **rationale**, its **evidence** as chips, its **changes made** as a numbered list and its **approvals** as a small table, **supersession arrows** from a newer decision to the older one it replaces, a **table** of the decisions with their counts, and a few **plain checks** of the structure.
The picture records what was written and counts it: it **runs nothing, publishes nothing, signs nothing, grades nothing and certifies nothing**, and it produces and checks no signature, hash or timestamp. A reference to another diagram, file or page is only text drawn as a chip: it is **never resolved, opened or run**.
The picture always says, in one fixed line under its caption: **A file you can edit is a record, not legal proof.** Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2.
**Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `decision.history@1` (it has no options of its own):

- An element with the role `container` is a **decision**. Decisions are taken **in the order written**, at most 20, and stand one under the other in that order; they are numbered D1, D2, ... in that order. Its title is the decision (`no title` when it has none), `x_decision.date` is its date as text (drawn as written, never parsed or compared), `x_decision.status` is one of `proposed`, `accepted`, `rejected`, `superseded` (lower case, written exactly so), `x_decision.question` the question and `x_decision.rationale` an optional reason. An optional `x_decision.note` is listed in the notes (section 8). **Every decision is drawn**, whatever is wrong with it.
- An element with the role `object` that a decision lists as a member (the first decision that lists it holds it) is **read** by its `x_decision.kind`:
  - `alternative`: its title is the option (`no text` when it has none), `x_decision.reason` its reason (`reason not written`), and `x_decision.chosen` is `yes` or `no`; an alternative with `yes` is **marked chosen**. Any other word is not read: the alternative is drawn unmarked and written under the picture.
  - `approval`: its title is the approver, `x_decision.role` and `x_decision.date` are text; a cell with no text reads `not written`.
  - `evidence` and `change`: its title is the text; one with no text is not drawn and is written under the picture.
  Each kind is taken **in the order written**; **at most 6 alternatives, 6 approvals, 8 evidence chips and 8 changes are drawn** in a decision, the rest are written under the picture (the limit counts the elements of the kind, drawn or not).
- An element with the role `assoc` (a connector) **from decision A to decision B** is a **supersession**: A supersedes B (A is the newer). It is **read** when both ends are drawn decisions, they are two different decisions, its `x_decision.kind` is `supersedes` or is not written, no earlier supersession has the same ordered pair, and fewer than 24 are read; otherwise it is **not drawn** and is written under the picture. An optional `x_decision.note` is listed in the notes.
- An object with another kind, an object with no kind, an object that no decision lists, a decision inside a decision and an object inside an object are **not read as such**; they are written under the picture (section 8). A decision inside a decision is read as a decision of its own, after the outer one.
- An element with the role `note` is a **note of the drawing** (section 9).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The counts and the checks

| Value | Is |
|---|---|
| d, a, p, s | the number of decisions, of alternatives, of approvals and of supersessions that are drawn |
| the status counts | for each of `proposed`, `accepted`, `rejected`, `superseded`, the number of drawn decisions with that word; a decision with no status or with another word is counted in none |
| a count of a decision | its alternatives, approvals, evidence chips and changes that are drawn |
| the chosen alternative | the titles of its alternatives marked chosen, joined by `, ` (`none` when no one is) |
| Supersedes | the numbers of the older decisions this decision supersedes, `D1, D3`, in the order the supersessions are written (`none`) |
| Superseded by | the numbers of the newer decisions that supersede it (`none`) |

**The caption** is `d decisions, a alternatives, p approvals, s supersessions` (`1 decision`, `1 alternative`, `1 approval`, `1 supersession`).
**A supersession is on a cycle** when its older decision can reach its newer decision by following the supersessions that are read from newer to older (the older decision supersedes the newer one again, directly or through others). A chain, a diamond or a shortcut is not a cycle.
**The plain checks** are written in exactly these words, in the order of the decisions, then the cycle line; each is `D<number> <title>: <words>`:

| Words | Is written when |
|---|---|
| `no choice` | the status is `accepted` and no alternative is marked chosen |
| `no approval` | the status is `accepted` and the decision has no approval |
| `no successor` | the status is `superseded` and no decision supersedes it |
| `status words disagree (accepted, but superseded by D3, D4)` | the status is `accepted` and a decision supersedes it |
| `Supersession cycle: D1, D2, D3` | one line, last: the numbers of every decision at an end of a supersession on a cycle, in order |

Nothing else is derived: nothing is compared with a date, a clock, a signature or another file, and no score or verdict is drawn.

## 4. The cards

The decisions stand one under the other from `yC`, 16 apart. `yA = 92 + 12 = 104`: the fixed note `A file you can edit is a record, not legal proof.` (12 bold, baseline `yA + 12`, at `x = 32`, a line 15 high) stands under the caption strip (the strip is 28 high at `y = 64`). When a supersession is read, the line `An arrow runs from a decision to the older decision it supersedes.` (11, baseline `yA + 15 + 12 + 11`, 14 high) follows it. `yC = yA + 15 + 12`, plus `14 + 12` when that line is drawn.

- **One width for every card**: `W = max(440, need)`, `need` being, for every decision: `24 + widest(title, 13)`; `24 + stampW + 8 + widest(date line, 11)`; `24 + widest(question line, 11)`; `24 + widest(rationale, 11)`; for each alternative `24 + 60 + max(widest(title, 12), widest(reason line, 11))`; for each evidence chip `24 + 16 + widest(text, 11)`; for each change `24 + 18 + widest(text, 11)`; and for each approval, for the three columns of the table (shares 0.40, 0.35 and 0.25 of the inner width), `24 + ceil((widest(cell, 11) + 12) / share)`. So no word is ever split. The card is at `x = 72` (`32 + 40`), `W` wide; `inner = W - 24`; text starts at `x0 = 72 + 12 = 84`.
- **A card** is a rounded box (radius 8, outline `#94a3b8`, 1.5 wide, fill `#f8fafc`) with a **stripe** at its left, a rectangle 6 wide from 1 below its top to 1 above its bottom, in the outline colour of the status. Heights are built from the top of the card, `cur` starting at 8:
  1. **The title** (13, bold) wrapped at `inner`, the first baseline `cur + 13`, 17 between lines; `cur` grows by 17 per line.
  2. **The stamp row**: a rounded box (radius 9, 1 wide) 18 high at `y = cur + 2`, `stampW = whole(stamp text, 11) + 16` wide, with the stamp text (11, bold) at `x0 + 8`, baseline `cur + 2 + 13`. The stamp text is the status word, or the word written followed by ` (not read)`, or `status not written`; a stamp that is not read is dashed (`4 3`) with a white fill. The **date line** `dated <date>` (or `no date`) is at `x0 + stampW + 8`, wrapped at `inner - stampW - 8`, size 11, 14 between lines, the first baseline as the stamp text's. `cur` grows by `max(22, 4 + 14 x lines) + 4`.
  3. **The question**: `Question: <text>` (or `Question not written`), 11, wrapped at `inner`, baseline `cur + 11`, 14 between lines; `cur` grows by `14 x lines + 6`.
  4. **A section** (each only when the decision has something for it, in this order) starts with its heading (11, bold, baseline `cur + 11`), after which `cur` grows by 16, and ends with `cur` growing by 6.
     - **Alternatives**: one row for each alternative, 6 apart (not after the last). The text is at `x0 + 60`, wrapped at `inner - 60`: the title (12; bold when chosen; `no text`), first baseline `row + 12`, 15 between lines, then the reason line `Reason: <text>` (11; `reason not written`), its first baseline `row + 15 x (lines of the title) + 11`, 14 between lines. The row is `max(16, 15 x (lines of the title) + 14 x (lines of the reason))` high. A **chosen** alternative has at `x0` a rounded box (radius 8, 52 wide, 16 high, 1 wide, accepted colours) with the word `chosen` (11, bold, centred at `x0 + 26`, baseline `row + 12`).
     - **Rationale**: the text, 11, wrapped at `inner`, baseline `cur + 11`, 14 between lines.
     - **Evidence**: chips, left to right in the order written, 6 apart. A chip is a rounded box (radius 11, outline `#cbd5e1`, 1 wide, fill `#f1f5f9`). A text with `whole(text, 11) + 16 <= inner` is one line and the chip is `whole(text, 11) + 16` wide; a longer one is wrapped at `inner - 16` and the chip is `inner` wide. A chip is `8 + 14 x lines` high, its text at `chip x + 8`, first baseline 4 + 11 below its top. A chip that does not fit in the rest of the row (`x + width > inner`, when it is not the first in its row) starts a new row 6 below the highest chip of the row above. The section ends under the last row.
     - **Changes made**: a numbered line for each change, in the order written: `1.` at `x0` and the text at `x0 + 18`, 11, wrapped at `inner - 18`, baseline `cur + 11`, 14 between lines; 2 between changes.
     - **Approvals**: a heading row 22 high with `Approver`, `Role` and `Date` (11, bold, 6 from the left of each cell, baseline 15), then one row for each approval, `max(24, 12 + 14 x (the most lines of its three cells))` high, each cell (11) wrapped at its width minus 12, at 6 from the left, first baseline `6 + 11`, 14 between lines (`not written` for an empty cell). The cells are `ceil(0.40 x inner)`, `ceil(0.35 x inner)` and the rest of `inner` wide; cell boxes are rounded (radius 4, 1 wide, outline `#cbd5e1`; the heading `#f1f5f9`, the rows `#ffffff`).
  5. **The height** of the card is `cur + 2`, or `14 + 8 x (the number of supersession ends on the card - 1) + 14` when that is more.
- **The number badges and the spine**: a rounded box (radius 6, 28 wide, 20 high, fill `#f1f5f9`, outline `#94a3b8`) at `x = 32`, `6` below the top of each card with its number (`D1`, 11 bold, centred at `x = 46`, baseline 14 below the top of the badge); when there is more than one decision a line 2 wide (`#cbd5e1`) at `x = 46` joins the first badge (from 26 below the top of the first card) to the last (6 below the top of the last card), behind the badges.
- **Colours of the status** (fill and outline of the stamp, outline of the stripe): `proposed` `#fef3c7`, `#d97706`; `accepted` `#dcfce7`, `#16a34a`; `rejected` `#fee2e2`, `#dc2626`; `superseded` `#e2e8f0`, `#94a3b8`. The word chosen has the accepted colours. The status is **always also written as text**, so no meaning rests on a colour. **Under a theme marked dark** the theme repairs white, the two palest greys and the ink; the fills no theme repairs take their deep form: `proposed` `#4a3410`, `accepted` `#1a3d2b`, `rejected` `#5b1f1f`, `superseded` `#16233a` (outlines unchanged), the heavy cells of the table `#16233a` instead of `#e2e8f0`, and the arrows `#93a8c1` instead of `#64748b`.

## 5. The supersessions

Each supersession is a **bracket in a gutter at the right of the cards**: an arrow from the newer decision to the older one. The brackets are numbered k = 0, 1, ... in order of their **span** (the difference of the numbers of the two decisions), the shortest first, equal spans in the order written. With L brackets the gutter is `22 x L + 2` wide (0 when L is 0). `R = 72 + W` is the right edge of the cards; the lane of bracket k is the line `lx = R + 16 + 22 x k`.
The **ends** on one card are numbered 0, 1, ... in the order of the brackets (a bracket with both its ends on cards gives one end to each); an end is at `y = top of the card + 14 + 8 x its number`, on the right edge of the card.
Bracket k leaves the newer decision at `yf`, goes right to `lx`, up or down to the `yt` of the older decision, and left to 10 from the card, where a head (a filled triangle 10 long and 8 wide) points left, its tip on the right edge of the older card: the path `M R,yf H lx V yt H R+10`, 1.5 wide, in `#64748b`. A bracket **on a cycle** is drawn dashed (`4 3`) in `#dc2626`; the checks name the decisions. A bracket may cross another bracket; nothing is routed around anything.

## 6. The table

It stands at `x = 32`, `yT = (the bottom of the last card) + 24`. The heading `Decisions at a glance` (13 bold, baseline 13 below `yT`, the box is 15 high) is followed, 6 below it, by the table.

- **The columns** are `No.`, `Decision`, `Status`, `Alternatives`, `Chosen`, `Approvals`, `Evidence`, `Changes`, `Supersedes` and `Superseded by`. **Each column has its own width**: `max(minimum, 12 + max(widest(heading, 11), widest(each cell of the column, 12)))`, the minimums being 44, 140, 80, 56, 100, 56, 56, 56, 80 and 80. `tw` is the sum. A cell of the table is a rounded box (radius 4, 1 wide, outline `#cbd5e1`; the heading cells `#f1f5f9`, the others `#ffffff`).
- **The heading row** is `hT = max(24, 12 + 14 x (the most lines of a heading wrapped at its width - 12, size 11))` high; each heading (11, bold) is at 6 from the left of its cell, first baseline `6 + 11`, 14 between lines.
- **A row** is `max(28, 12 + 15 x (the most lines of a cell wrapped at its width - 12, size 12))` high, one for each decision (`D1`, the title or `no title`, the stamp text, the counts, the chosen titles or `none`, `Supersedes`, `Superseded by`) and then the row `All decisions`, which holds the sums of the four counts (`Alternatives`, `Approvals`, `Evidence`, `Changes`) and nothing else. Text cells (12) are at 6 from the left, first baseline `6 + 12`, 15 between lines; the count cells (`Alternatives`, `Approvals`, `Evidence`, `Changes`) are centred at the middle of the cell, baseline `height / 2 + 4`. The cells of the last row are bold with the fill `#e2e8f0`, the outline `#94a3b8` and 1.5 wide.
- Under the last row, 8 below, the **status counts**: `Status: a proposed, b accepted, c rejected, d superseded` (12 bold, baseline 12 below its top), wrapped at `max(tw, 360) - 12`.

## 7. The items

The caption, the fixed note, the line about the arrows (when drawn), the spine with the badges, each card, each bracket (in the order of the lanes), the heading of the table, the heading row, each row of the table and the status counts are separate items, in this order, then the lists of section 8, so a program can find each by its bounds.

## 8. How it was computed, the checks, the notes and what is not drawn

Under the status counts, a **list** of sections in one form: after a gap of 16, an optional heading (15 bold), then one line for each entry, wrapped at `wide - 24`, size 11, 2 between lines (a heading is followed by 6 and its lines are at `x = 44`; a list with no heading has its lines at `x = 32`). In this order:

- **How this was computed** (no heading): the fixed line `How this was computed: the caption and the table count what is written and drawn here, the status counts use the status words that are read, and the checks use only the structure of the decisions and the supersession arrows. Nothing is compared with a date, a clock, a signature or another file.`
- **Checks**: the plain checks of section 3, in their words, one line each; none when there is none.
- **Notes**: the note of each decision, `decision: note`, in order; then, decision by decision, for each alternative, approval, evidence chip or change that has a note, `decision, option: note`, `decision, approval name: note`, `decision, evidence text: note`, `decision, change text: note`; then for each supersession with a note `Supersession newer over older: note`.
- **Not drawn**: the lines the rules name, in the order they are found: an element with no kind or another kind, an element outside every decision (`Outside every decision, not read as alternative: text`), a decision beyond the limit of 20 (its title, then one line `In the decision left out (title), date: text` for each of its date, status, question, rationale and note that is written, then one line for each element it holds, with that element's other values), an element beyond a limit (`Beyond the limit of 6 (alternative of D): text`, followed by its other written values as `. Reason: text`, `. Role: text`, `. Date: text`, `. Chosen: text` and `. Note: text`), an evidence chip or a change with no text, an alternative whose `chosen` was not read, a decision that is not counted by status (`Not counted by status (status not written): D`), and a supersession left out (`Supersession left out: newer supersedes older`, its note after a colon).
  `wide = max(whole(caption, 13) + 16, whole(fixed note, 12), the width of the arrow line, 360, 40 + W + gutter, tw)`.

## 9. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 10. The worked example

Case `decision-worked`: three decisions, `Use a spreadsheet` (superseded, one alternative chosen, one approval), `Use a database` (accepted, two alternatives with `Database` chosen, two approvals, one evidence chip, one change) and `Add an export` (proposed, two alternatives, none chosen), and one supersession, `Use a database` over `Use a spreadsheet`. The caption is `3 decisions, 5 alternatives, 3 approvals, 1 supersession`.
**The counts** (section 3): status counts 1 proposed, 1 accepted, 0 rejected, 1 superseded; the last row of the table reads 5 alternatives, 3 approvals, 1 evidence chip and 1 change. D1 `Superseded by` D2; D2 `Supersedes` D1. No check is written: D1 is superseded and has a successor, D2 is accepted with a chosen alternative and approvals and nothing supersedes it.
**The sizes**: every need is under the minimum, so `W = 440`; `yA = 104` and, because a supersession is read, `yC = 104 + 15 + 12 + 14 + 12 = 157`. D1: the title is one line (`cur` 8 + 17 = 25), the stamp row adds `22 + 4` (51), the question adds `14 + 6` (71), the Alternatives heading 16 (87), one row of `15 + 14 = 29` (116), 6 (122), the Approvals heading 16 (138), the heading row 22 (160), one row of `max(24, 12 + 14) = 26` (186) and 6 (192): the card is `192 + 2 = 194` high. D2 is 371 high and D3, with two alternatives of 29 apart by 6 (`87 + 29 + 6 + 29 + 6 = 157`), `157 + 2 = 159`. The cards stand at `y = 157`, `157 + 194 + 16 = 367` and `367 + 371 + 16 = 754`; the last one ends at 913.
**The bracket**: one bracket, `R = 72 + 440 = 512`, `lx = 528`; D2 is the newer, so it leaves D2 at `yf = 367 + 14 = 381` and reaches D1 at `yt = 157 + 14 = 171`: the path `M512,381H528V171H522`, its item at `x = 512`, `y = 166`, 18 wide, 220 high.
**The table**: `yT = 913 + 24 = 937`; the columns are 44, 140, 98, 101, 106, 82, 75, 71, 92 and 92 wide (`Alternatives` needs `12 + 89 = 101`), `tw = 901`; `hT = 40` (`Superseded by` wraps in two lines); the first row starts at `937 + 15 + 6 + 40 = 998`; the rows are 42 (the title `Use a spreadsheet` wraps in two lines), 28, 28 and 28 high and the table ends at 1124; the status counts line `Status: 1 proposed, 1 accepted, 0 rejected, 1 superseded` has its baseline at `1124 + 8 + 12 = 1144`.
The test `project/tests/sbn/verification/rendering-decision.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
