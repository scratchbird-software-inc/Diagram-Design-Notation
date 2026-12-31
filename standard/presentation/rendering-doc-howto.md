# Rendering: how-to guidance

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`docHowto` in `howto.ts`, with the goal, the steps, the alternatives, the counts and the checks in `profiles/src/howto.ts`) and the conformance cases whose names
begin `howto-`. It applies to the profile `doc.howto@1`, whose rules are in `standard/codex/DOC-HOWTO-RULES.md`. A how-to shows **one document as a page layout**: a **goal** banner, a **checklist of prerequisites**, the **procedure** as numbered steps (each with an
optional check line and an optional runbook chip) and the **alternatives** of a step as side branches with their own short steps, then **counts** that say how they were counted.
It is a **document structure**: the picture records what was written and counts it. **Nothing is run, ticked, graded, published or certified by it**: the boxes of the checklist are drawn empty and are not interactive, no state of a step is kept, and a runbook reference is authored text drawn as a chip, never resolved, opened or run.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `doc.howto@1` (it has no options of its own):

- An element with the role `object` that no container lists and whose `x_howto.kind` is `goal` is the **goal**; its title is the goal text. The first goal that has a text is the goal; a later goal, and a goal with no text, are **not read** and are written under the picture (section 9). An optional `x_howto.note` is listed in the notes.
- An element with the role `object` that no container lists and whose `x_howto.kind` is `prerequisite` is a **prerequisite**; its title is its text. They are taken **in the order written**. One with no text is not read and is written under the picture.
- An element with the role `object` that no container lists and whose `x_howto.kind` is `step` is a **step of the procedure**: `x_howto.order` (a whole number from 1 to 99 written in digits without a leading zero) is the number drawn, its title is the **action**, and the optional `x_howto.check` and `x_howto.runbook` are the check text and the runbook reference text. An optional `x_howto.note`.
  The steps are **sorted by order, ascending**; the numbers are not renumbered, so the orders 2, 5 and 9 are drawn as 2, 5 and 9. A step with no order, an order that is not read, or an order that an earlier step of the same list has, is **not read** and is written under the picture (the later step is the one left out). A step with no action is drawn with the words `no action written`.
- An element with the role `container` whose `x_howto.kind` is `alternative` is an **alternative**; its title is its name, `x_howto.step` is the order of the step of the procedure it is used instead of (a whole number from 1 to 99), `x_howto.use_when` is the text of the `Use instead when:` line, and an optional `x_howto.note`.
  Its steps are the elements with the role `object` and `x_howto.kind` `step` that it lists as members (the first container that lists an element holds it), with their own `order`, **in their own list** (the orders of an alternative are not compared with those of the procedure). They are sorted by order; **at most 5 are read**: the first 5 in ascending order, and the others are written under the picture.
  An alternative whose `step` is missing, is not read, or is **no step of the procedure that is read** is **not drawn**: it is written under the picture with its `use_when`, its note and its steps. A name that is missing is drawn as `no name written`, a `use_when` that is missing as `Use instead when: not written`, and an alternative with no steps as `no steps written`. Several alternatives of one step are taken in the order written.
- A container with another kind or no kind (it is not read; it is written under the picture with the steps it holds), an alternative inside an alternative (it is read as an alternative of its own), an object inside an object, a goal or a prerequisite held by an alternative, an object with another kind and an object with no kind are **not read** or are errors as the rules say; what is not read is written under the picture.
- An element with the role `note` is a **note of the drawing** (section 10).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The counts

| Value | Is |
|---|---|
| p | the prerequisites drawn |
| s | the steps of the procedure drawn |
| a | the alternatives drawn (attached to a step of the procedure) |
| Steps with a check | the steps of the procedure with a non-empty check text, written `n of s` |
| Steps with a runbook reference | the steps of the procedure with a non-empty runbook text, `n of s` |
| Steps with an alternative | the steps of the procedure that at least one alternative drawn is attached to, `n of s` (two alternatives on one step count it once) |
| Alternative steps | the steps drawn inside the alternatives drawn, summed |

**The caption** is `p prerequisites, s steps, a alternatives` (`1 prerequisite`, `1 step`, `1 alternative`). The counts are whole numbers written in digits and are the only derived texts, with their line `How this was counted` (section 7). Nothing is derived from the texts, the order or the runbook references, and nothing is compared or judged.

## 4. The main column

One width for the column: `colW = max(300, need)`, `need` being, over what is drawn, `24 + widest(goal, 13)` (the goal text, or `no goal written`; only when the goal banner is drawn), `44 + widest(each prerequisite, 12)`, and for each step `64 + max(widest(action, 12), widest(check line, 11), the width of the chip)`. The check line is `Check: ` and the text; the **chip** is the text `Runbook: ` and the reference, on **one line** (never wrapped), and its width is `whole(chip text, 11) + 12`. So no word is ever split.

- **The caption strip** is a rounded box (radius 6, outline `#94a3b8`, 1 wide, fill `#f8fafc`) at (32, 64), `whole(caption, 13) + 16` wide and 28 high, the caption (13, semi-bold) at 8 from its left, baseline 19 below its top.
- **The goal banner** is drawn when a goal is read, or when any step or prerequisite is read; `y = 108`. It is a rounded box (radius 8, outline `#94a3b8`, 1.5 wide, fill `#e2e8f0`; **dashed `4 3` when no goal is read**, with the text `no goal written`) `colW` wide and `12 + 14 + 4 + 17 x (lines of the goal text wrapped at colW - 24, size 13)` high. The word `Goal` (11, bold) is at `x = 44`, baseline `6 + 11` below the top; the goal text (13, bold) at `x = 44`, the first baseline `6 + 14 + 4 + 13` below the top, 17 between lines.
- **The checklist** follows after a gap of 16 when there is a prerequisite: the heading `Prerequisites` (13 bold; the box is 15 high, the baseline 13 below its top), then 6 below its bottom the rows, one for each prerequisite. A row is `6 + 15 x (lines of the text wrapped at colW - 44, size 12)` high and `colW` wide; its **box** is an empty square, 12 by 12 (outline `#64748b`, 1.5 wide, fill white), at `x = 44`, 3 below the top of the row; the text (12) at `x = 64`, the first baseline `3 + 12` below the top of the row, 15 between lines. **The box is only a drawing: nothing is ticked, nothing is stored.**
- **The procedure** follows after a gap of 16 when there is a step: the heading `Procedure` (13 bold, 15 high), then 6 below it the first row.

## 5. The steps and the alternatives

**A row** is one step of the procedure and its alternatives. The **number** is a circle 28 across (outline `#94a3b8`, 1.5 wide, fill `#e2e8f0`) at `x = 32`, at the top of the row, with the order (12, bold, centred at `x = 46`, baseline 4 below the middle). The **card** is a rounded box (radius 6, outline `#cbd5e1`, 1.5 wide, fill white) at `x = 72` (`40` right of the column's left edge), `cardW = colW - 40` wide and `max(28, 12 + 15 x (lines of the action wrapped at cardW - 24, size 12) + (4 + 14 x lines of the check line wrapped at cardW - 24, size 11, when there is one) + (26 when there is a chip))` high. The action (12, semi-bold) is at `x = 84`, the first baseline `6 + 12` below the top of the card, 15 between lines; the check line (11) 4 below the action, first baseline 11 below its top, 14 between lines; the chip is a rounded box (radius 10, outline `#cbd5e1`, 1 wide, fill `#f1f5f9`) 6 below the text, `20` high, at `x = 84`, with its text (11) at `x = 90`, baseline 14 below its top.

**An alternative** is a rounded box (radius 6, outline `#94a3b8`, 1.5 wide, fill `#f8fafc`) at `altX = 32 + colW + 48`, `altW = max(240, need)` wide, `need` being, over every alternative drawn, `24 + widest(name, 12)`, `24 + widest('Use instead when: ' + the text, 11)`, `24 + widest('no steps written', 11)` and, for each of its steps, `24 + max(widest('n. action', 11), widest(check line, 11), the width of the chip)`. Inside, at `x = altX + 12`: the name (12, bold, wrapped at `altW - 24`, first baseline `6 + 12` below the top, 15 between lines), then 2 below the name the `Use instead when:` line (11, wrapped, first baseline 11 below its top, 14 between lines), then 4 below it the steps. A step of an alternative is the line `order. action` (11, wrapped at `altW - 24`, 14 between lines) followed by its check line (11) and, 4 below, its chip (20 high, at `x = altX + 12`, its text at `x = altX + 18`); the steps are 4 apart; with no steps the words `no steps written` (11) stand there. An alternative is `12 + 15 x (lines of the name) + 2 + 14 x (lines of the use-instead-when line) + 4 + the steps` high, the steps being their heights and 4 between them (14 when there are none).
The alternatives of a step stand **one under the other, 8 apart, in the order written, from the top of the row**.

**The rows.** The height of a row is the larger of the card and the stack of its alternatives (the heights and 8 between them; 0 with none). The first row starts at the top of the procedure; each next row starts **24** below the bottom of the one before. The procedure ends at the bottom of the last row.

## 6. The arrows

**The spine.** Between two rows a straight arrow runs down the middle of the number circles at `x = 46` from the bottom of the circle of the upper row (its top plus 28) to the top of the circle of the next row; the line (1.5 wide, `#64748b`) stops 10 short and a filled head (10 long, 8 wide) points down at the top of the next circle: `M46,ya L46,tip-10`. Its item is 8 wide (`x = 42`).
**The branch.** From the middle of the right edge of the card of a step (`x = 32 + colW`, 14 below the top of the row) to the left edge of each of its alternatives (14 below the top of that alternative) runs a **dashed** line (`4 3`, 1.5 wide, `#64748b`): `M(32 + colW),sy H(32 + colW + 24) V ey H(altX - 10)` with a filled head (10 long, 8 wide) pointing right at `altX`. With one alternative at the top of the row the two heights are the same and the line is straight. The branches of one step leave from one point.

## 7. The counts

After the procedure, 16 below it, when there is at least one step: the heading `Counts` (15 bold, baseline 15 below the top of the item), then 6 below it the lines (11), at `x = 44`, wrapped at `wide - 24`, 14 between the lines of one entry and 2 more between entries, in this order:
`Steps with a check: n of s`, `Steps with a runbook reference: n of s`, `Steps with an alternative: n of s`, `Alternative steps: n` and the line **`How this was counted: each number counts what is written here; a step has an alternative when an alternative names its number. Nothing is run, ticked or graded.`**
`wide = max(whole(caption, 13) + 16, 360, colW + 48 + altW)` (`colW` alone when no alternative is drawn). The item is `wide` wide.

## 8. The items

The caption, the goal banner, the heading of the checklist, each prerequisite row, the heading of the procedure, then for each row **the number and the card** (in the order of the rows), then the arrows of the spine, then for each alternative **the alternative and its branch** (in the order of the rows, then the order written), the counts, the notes and what is not drawn are separate items, so a program can find each by its bounds.

## 9. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines), in this order: `Goal: note`; for each prerequisite with a note `text: note`; for each step of the procedure in ascending order `Step n: note`; then, step by step, for each alternative drawn `name: note` and for each of its steps with a note `name, step n: note` (`Alternative` when it has no name).
- **Not drawn** (a list in the same form, the heading `Not drawn`): the lines the rules name, in the order they are found: a container not read (`Container not read (kind written: branch): title: note`, or `no kind written`) and, for each element it holds, `In the container not read: action; check: ...; runbook: ...; note: ...`; an element with no kind (`No kind written: title: note`) or another kind (`title (kind written: task)`); a goal or a prerequisite inside an alternative (`Inside an alternative, not read as a goal: title`); a goal left out (`Goal left out (a goal is already written): title`, `Goal with no text: note`); a prerequisite with no text (`Prerequisite with no text`); a step of the procedure left out (`Step left out (no order written): action; check: ...`, `Step left out (order not read: 2.5): ...`, `Step left out (same order as an earlier step: 2): ...`); an alternative left out (`Alternative left out (no step written): name (use instead when: text): note`, `(step not read: first)`, `(points at no step: 7)`), followed by `In the alternative left out: action; check: ...` for each step it held; and a step of an alternative left out (`Step left out (no order written) of the alternative name: ...`, the same for the order not read and the same order, and `Step left out (more than 5 in the alternative name): ...`).

## 10. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## Under a dark theme

The theme repairs white, the two palest greys and the ink; the fills no theme repairs take their deep form: the goal banner and the number circles `#16233a` instead of `#e2e8f0`, and the arrows and their heads `#93a8c1` instead of `#64748b`.

## 11. The worked example

Case `howto-worked`: the goal **Reset a password**, two prerequisites (The name of the account, A phone that can receive a code), three steps (1 Open the sign-in page; 2 Choose Forgot password, check `A code is sent`; 3 Type the code and a new password, runbook `password-rules`) and one alternative, **No phone**, used instead of step 2 when `You cannot receive a code`, with two steps (1 Call the help desk; 2 Give the account name, check `The desk confirms it`).
**The counts** (section 3): p = 2, s = 3, a = 1; caption `2 prerequisites, 3 steps, 1 alternative` (`whole(caption, 13) + 16 = 318` wide); steps with a check 1 of 3, with a runbook reference 1 of 3, with an alternative 1 of 3, alternative steps 2.
**The column**: the widest words are far under the minimum, so `colW = 300`, `cardW = 260`, the text of a card 236 wide; the alternative needs less than 240 so `altW = 240`, `altX = 32 + 300 + 48 = 380`; `wide = max(318, 360, 300 + 48 + 240) = 588`.
**The goal**: `Reset a password` is one line, so the banner at `y = 108` is `12 + 14 + 4 + 17 = 47` high; `Goal` at baseline 125, the text at baseline 145. **The checklist**: the heading at `y = 108 + 47 + 16 = 171` and the rows from `171 + 15 + 6 = 192`, each `6 + 15 = 21` high (192 and 213), the texts at baselines 207 and 228, x = 64; the boxes at (44, 195) and (44, 216). **The procedure**: the heading at `y = 234 + 16 = 250`, the first row at `250 + 21 = 271`.
**The cards**: step 1 `max(28, 12 + 15) = 28`; step 2 `12 + 15 + 4 + 14 = 45` (the check line `Check: A code is sent` fits in 236); step 3 has two action lines (`Type the code and a new` and `password`) and a chip, `12 + 30 + 26 = 68`. **The alternative**: the name `No phone` is one line, the line `Use instead when: You cannot receive a code` wraps into two (`Use instead when: You cannot` and `receive a code`), its first step is one line (14), its second a line and a check line (28), so it is `12 + 15 + 2 + 28 + 4 + (14 + 4 + 28) = 107` high. **The rows**: 28, `max(45, 107) = 107` and 68; they start at 271, `271 + 28 + 24 = 323` and `323 + 107 + 24 = 454`; the procedure ends at `454 + 68 = 522`.
**The arrows**: the spine after step 1 is `M46,299L46,313` (299 = 271 + 28, the next row at 323 less 10); after step 2 `M46,351L46,444`. The branch from step 2 starts at (332, 337) (the card's right edge, `323 + 14`), the alternative is at the same top, so `M332,337H356V337H370` and the head's tip is at (380, 337).
**The counts**: the heading at `y = 522 + 16 = 538`, its baseline 553; the four lines at baselines 570, 586, 602 and 618 and the line `How this was counted` (two lines at this width) at 634 and 648; the item is `15 + 6 + 4 x 16 + 30 = 115` high.
The test `project/tests/sbn/verification/rendering-doc-howto.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
