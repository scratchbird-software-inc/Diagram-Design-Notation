# Rendering: multi-touch attribution record

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`attributionRecord` in `graph-profiles.ts`, with the shares, the credit and the checks in `profiles/src/attribution.ts`) and the conformance cases whose names
begin `attribution-` (cases 1884 to 1919). It applies to the profile `attribution.record@1`, whose rules are in `standard/codex/ATTRIBUTION-RULES.md`. An attribution record shows, for each **journey**
(the touches of one customer before one conversion), its **value** and its **touches** (each with a **channel** and, when written, a **day**) as a chain of chips, and under the journeys a table of the **credit** that each channel receives
under the **attribution models the author names**. The picture records what was written and does **only the allocation arithmetic**: it never says which model is right, never claims that a channel caused a conversion and defines no tracking method.
Every size is a fixed number or the label estimate of `rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the picture is written under it.

## 1. The input

In a view of `attribution.record@1`:

- The view options `attribution_models` (text: a comma-separated list; each word is trimmed; an empty part is ignored), `position_first` and `position_last` (numbers), `decay_half_life` (a number) and `value_unit` (text, trimmed, optional).
  The model words are `first`, `last`, `linear`, `position` and `decay`, **written exactly so** (lower case). A word that is not one of these, and a word listed again, is **not read**: it is written under the table (section 7). With no readable word there is no table.
- An element with the role `container` is a **journey**; its title is the label, `x_attribution.value` its value (a number that is not negative; when it is not written the value is **1** and is drawn as `(default)`) and the optional `x_attribution.note` is listed in the notes (section 7).
  Journeys are taken in the order written. A journey with a kind other than `journey` is still a journey; its kind is drawn as `Kind not read: kind` under its label. A value that is negative or not a number is **not read**: the journey is drawn, with `value not read: ` and the text as written, and gives no credit.
- An element with the role `object` is a **touch** when its `x_attribution.kind` is `touch` or is not written. It belongs to the first journey that lists it as a member. The touches of a journey are **in the order written**: the first written is the first touch and the last written is the last touch. A touch has `x_attribution.channel` (text, trimmed, otherwise **exactly as written**: `Email` and `email` are two channels),
  `x_attribution.day` (a number that is not negative: the days before the conversion; written as it was written) and an optional `x_attribution.note`.
  An object with another kind, an object that no journey lists, and an object listed by an object are **not counted**; they are written under the table (section 7). A touch with no channel is drawn with the channel `(no channel written)`.
- An element with the role `note` is a **note of the drawing** (section 8).

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text.

## 3. The shares, the credit and the totals

**The share** of each touch of a journey under a model (the shares of a journey add up to 100%), with `n` touches numbered from the first:

| Model | Share of touch k |
|---|---|
| `first` | 1 for the first touch, 0 for the others |
| `last` | 1 for the last touch, 0 for the others |
| `linear` | 1 / n |
| `position` | the first touch `position_first / 100`, the last touch `position_last / 100`, each middle touch `(100 - position_first - position_last) / (n - 2) / 100`. With **one touch** the share is 1. With **two touches** there is no middle: the shares are `position_first / (position_first + position_last)` and `position_last / (position_first + position_last)` (when both weights are 0: one half each) |
| `decay` | the weight of a touch is `2 ^ (-day / decay_half_life)` (a touch that is `decay_half_life` days earlier has half the weight); the share is its weight divided by the sum of the weights of the journey |

**The credit** of a touch is its share times the value of the journey. **The credit of a channel** under a model is the sum, over all journeys, of the credits of its touches (a channel touched twice in one journey adds both).
**The total** of a model is the sum of the values of the journeys **that gave credit under it**: a journey gives credit when its value is read and it has at least one touch (and, under `decay`, every touch has a readable `day`). A journey that cannot be worked out under `decay` is left out of that column only.
**A number is written** rounded to two decimals, a half rounded up (`floor(x x 100 + 0.5 + 0.000000001) / 100`), without trailing zeros: `23.33`, `28`, `97.29`. **The percent** of a cell is its credit divided by the total of its column, rounded to the nearest whole percent, a half rounded up (`floor(100 x credit / total + 0.5 + 0.000000001)`); with a total of 0 there is no percent (`n/a`).
The text of a cell is `credit (percent%)`, for example `23.33 (33%)`. The arithmetic is done with ordinary double-precision numbers; only the written values above are specified, so two programs agree on them.
**The channels** are in the order of first appearance over all journeys in the order written, with the touches of a journey in the order written; **the models** are in the order listed. **The caption** is `j journeys, t touches, m models` (`1 journey`, `1 touch`, `1 model`), j being the number of journeys, t the number of counted touches and m the number of readable, distinct model words (a model that is left out for its missing settings still counts).

**Worked numbers** (case `attribution-worked`): one journey of value 70 with three touches, Display ad 14 days, Email 7 days and Paid search 0 days before the conversion. `linear` gives 1/3 each: 23.33, 23.33 and 23.33 (33% each). `position` with 40 and 20 gives the first touch 40%, the last 20% and the middle touch the rest, 40%: **28, 28 and 14** (40%, 40%, 20%).
`decay` with a half-life of 7 days has the weights 2^(-14/7) = 1/4, 2^(-7/7) = 1/2 and 2^0 = 1, which add up to 7/4, so the shares are 1/7, 2/7 and 4/7 and the credit is **10, 20 and 40** (14%, 29%, 57%).
Every column adds up to the value 70.
Further numbers (case `attribution-full`): five journeys worth 120, 80, 200, 150 and 60 (610 in all); under `linear` Email has 40 + 20 + 30 + 30 = 120, written `120 (20%)`; under `position` (40 and 30) Email has 36 + 12 + 15 + 40/70 x 60 = 97.29. A journey of two touches (case `attribution-position-two`, value 60, weights 40 and 30) gives 34.29 and 25.71.

## 4. The sizes of the journeys

- A **label cell** holds the title (13 bold), under it the **value text** and, if the kind is not read, the `Kind not read: kind` text (both 11). The value text is `value `, the value written as in section 3, then a space and the unit when one is written, then ` (default)` when the value was not written; or `value not read: ` and the text as written.
  `jW = max(120, 12 + max(widest(each title, 13), widest(each value text, 11), widest(each Kind-not-read text, 11)))`.
- A **chip** holds the channel (12, bold, centred) and under it the day text (11, centred): `day d` with `d` as written, `day not read: d` for a day that is negative or not a number, nothing when no day is written. `chipW = max(84, 12 + max(widest(each channel, 12), widest(each day text, 11)))`: **one width for every chip**.
  The text of a chip is wrapped at `chipW - 12`; a chip is `max(32, 12 + 15 x (lines of the channel) + 14 x (lines of the day text))` high.
- **The chain**: at most **ten chips to a line**, in the order written, left to right and then down. A line of chips is as high as its highest chip and the chips of a line are centred on it. `chain` is the largest number of chips in a line of any journey (at least 1, at most 10);
  `chainW = 12 + chain x chipW + (chain - 1) x 28`, the gap between two chips of a line being 28. `rowW = jW + chainW`.

## 5. The caption and the rows

- The **caption** stands on top: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6) at `x = 32`, `y = 64`, `28` high and `whole(caption, 13) + 16` wide, the text at 13 bold, 8 from the left, baseline 19 down. Everything else starts at `y = 64 + 28 + 16 = 108`.
- A **journey row** is `max(titleH, areaH)` high, `titleH = max(32, 12 + 17 x (lines of the title at jW - 12, size 13) + 14 x (lines of the value text and of the Kind-not-read text at jW - 12, size 11))` and
  `areaH = 12 + (the sum of the heights of the lines of chips) + 8 x (number of lines of chips - 1)`, or `12 + 14` for a journey with no touch. Rows follow each other with a gap of 6, in the order written.
  The label cell has the fill `#f1f5f9` (outline `#cbd5e1`, radius 4); the chain area to its right is `chainW` wide with the fill `#ffffff` and the same outline. The title is 6 from the left, baseline `6 + 13` below the top, 17 between lines; the value text is under it, baseline `6 + 17 x (title lines) + 11` and 14 between lines. A journey with no touch has the words `no touches` (11) in the chain area.
- A **chip** is its own item: a rounded box (radius 6, outline `#cbd5e1`) with the fill `#c8e0f2` under a light theme and `#0a243c` under a theme marked dark; the text takes the ink of the theme, as all text does (the two fills keep it at 4.5 to 1 or more: dark ink on the light blue, the light ink of the dark themes on the deep blue). Chip k of a line is at `x = 32 + jW + 6 + k x (chipW + 28)`;
  the first line starts at `y = (the top of the row) + 6`, the next lines follow after a gap of 8. The channel lines have the baseline `6 + 12` below the top of the chip and 15 between lines, the day lines come after them with the baseline `6 + 15 x (channel lines) + 11` and 14 between lines.
- An **arrow** joins every chip of a line to the next in the same line, at the vertical middle of the line: the line from the right edge of the chip for 18 to the base of the head, the head a filled triangle 10 long and 5 to each side with its tip at the left edge of the next chip; colour `#475569` under a light theme and `#cbd5e1` under a dark one, 1.5 wide. There is no arrow from the end of a line to the start of the next line.

## 6. The credit table

It follows the last row after a gap of 16, and is drawn only when at least one model is drawn and at least one channel exists.

- **The heading** is the text `Credit by channel` (15 bold), followed by the unit in brackets when one is written, and under it, at size 11 and wrapped at `wide - 24`, the sentence *A channel is its name exactly as written: capital letters count, so Email and email are two channels.* It is `15 + 6 + 14 x (lines)` high, and a gap of 6 follows. `wide = max(rowW, tableW, whole(caption, 13) + 16, 360)`.
- **The columns**: `nameW = max(120, 12 + max(widest('Channel', 11), widest('Total', 13), widest(each channel, 13)))`, and for each model that is drawn one column of the width `colW = max(96, 12 + max(whole(each cell text, 12), whole(each total text, 12), whole(each journey count, 12), widest(each model word, 12), widest(each rule, 11)))`.
  `tableW = nameW + colW x (number of models drawn)`. The **rule** of a model is: `first: all credit to the first touch`, `last: all credit to the last touch`, `linear: equal shares`, `position: first P%, last Q%, the rest shared equally` (P and Q as numbers) and `decay: credit halves for every H days before the conversion` (H as a number).
  A model is **not drawn** (and a line says so, section 7) when it is `position` and the two weights are not both numbers from 0 to 100 with a sum of at most 100, or `decay` and the half-life is not a number above 0.
- **The heading row** is `max(32, 12 + 15 + 14 x (the most lines of a rule at colW - 12, size 11))` high: the cell `Channel` (11 bold, 6 from the left, baseline `6 + 11`) and for each model a cell with the model word (12 bold, centred, baseline `6 + 12`) and under it the rule (11, centred, baseline `6 + 15 + 11` and 14 between lines).
  The fill is `#f1f5f9`, the outline `#cbd5e1`, radius 4.
- **A channel row** is `max(32, 12 + 17 x (lines of the channel at nameW - 12, size 13))` high; the channel cell has the fill `#f1f5f9` and the name (13, semi-bold, baseline `6 + 13`, 17 between lines); each credit cell is a white box (outline `#cbd5e1`) with the text `credit (percent%)` (12, centred, baseline `height / 2 + 4`).
- **The total row** is `max(46, 12 + 17 x (lines of 'Total' at nameW - 12))` high, the fill `#f1f5f9`; the cell reads `total (100%)` (`n/a` instead of 100% when the total is 0) at size 12 with baseline `height / 2 - 2` and under it the number of journeys that gave credit, `1 journey` or `n journeys`, at size 11 with baseline `height / 2 + 13`. The label is `Total` (13 bold).

## 7. The notes and what is not drawn

- **Notes** (a list after a gap of 16, the heading `Notes` at 15 bold, then one line, wrapped at `wide - 24`, size 11, for each, 2 between lines): for each journey in order, `title: note` when it has a note, then `title, touch k (channel): note` for each touch note of the journey in the order written (k counts from 1; the channel is `(no channel written)` when none).
- **Not drawn** (a list in the same form, the heading `Not drawn`), in this order: `title (kind written: kind)` for each object of another kind; `Model not read: word` for an unknown model word and `Model listed twice: word` for a repeated one; `Outside every journey: title, channel c` for each touch no journey lists;
  `No attribution model is written: no credit is drawn` when no model is readable; then for each model in the order listed `Model left out: position (its weights are missing or not read)` or `Model left out: decay (its half-life is missing or not read)`, and for each journey left out of the decay column `Left out of decay: title (a day is missing or not read)`.

## 8. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 9. The worked example

Case `attribution-worked` (caption `1 journey, 3 touches, 3 models`, unit `USD`): `jW = 120` (the title `Order` is 51 wide and `value 70 USD` is 86 wide as a whole, 41 as its widest word), `chipW = 84` (the widest word is `Display`, 57, plus 12 is 69, under the minimum). Three chips make `chain = 3` and `chainW = 12 + 3 x 84 + 2 x 28 = 320`, `rowW = 440`.
The chips are 56, 41 and 56 high (`Display ad` is two lines, `Email` one, `Paid search` two; each with a day line), so the line of chips is 56 high and `areaH = 12 + 56 = 68`; `titleH = 12 + 17 + 14 = 43`; the row is 68 high at `y = 108`.
The three models are drawn: `colW = 103` (the widest cell text is `23.33 (33%)`: `estimate = (8 x 0.65 + 0.4 + 0.4 + 0.9) x 12 + 8 = 90.8`, which is 91 rounded up, plus 12 is 103), `nameW = 120`, `tableW = 120 + 3 x 103 = 429`, `wide = max(440, 429, 252, 360) = 440`.
The table heading stands at `y = 108 + 68 + 16 = 192`; the sentence wraps to two lines at 416, so the heading is `15 + 6 + 28 = 49` high and the heading row stands at `y = 192 + 49 + 6 = 247`. The rules `position: first 40%, last 20%, the rest shared equally` and `decay: credit halves for every 7 days before the conversion` are six lines each at width 91, so the heading row is `12 + 15 + 6 x 14 = 111` high. The channel rows are 32 high and stand at `y = 358`, 390 and 422; the total row stands at `y = 454` and is 46 high.
The `linear` cell of `Display ad` is at `x = 32 + 120 = 152`, `y = 358`, 103 wide, with the text `23.33 (33%)` centred at `x = 203.5`, baseline `358 + 16 + 4 = 378`. The `decay` cell of `Paid search` reads `40 (57%)`. The test `project/tests/ddn/verification/rendering-attribution.test.mjs` recomputes these numbers from the cases and finds them in the committed scenes.
