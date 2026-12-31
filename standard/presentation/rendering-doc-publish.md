# Rendering: conditional publication

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code
(`docPublish` in `presentation/src/doc-publish.ts`, with the matrix, the table, the blocks, the lists and the checks in `profiles/src/doc-publish.ts`) and the conformance cases whose names
begin `publish-`. It applies to the profile `doc.publish@1`, whose rules are in `standard/codex/DOC-PUBLISH-RULES.md`. A conditional publication plan shows **a matrix of the topics by output profile** (in or out, with the words of the rule that decided each cell),
**a table of the profiles** and, for each profile, **its resolved topics, the required topics it would lose and the references it would leave unresolved**. **It is a document structure only: nothing is run, published, sent, graded or certified by the picture, a reference to another topic or diagram is authored text drawn as written and is never resolved, opened or run, and no audience is inferred.** Every size is a fixed number or the label estimate of
`rendering-labels.md`, section 2. **Every authored text is drawn**: a text that has no place in the matrix or a table is written in a list under it.

## 1. The input

In a view of `doc.publish@1` (there are no view options):

- An element with the role `container` is an **output profile**; its title is the profile as the author words it (a profile with no title is drawn `Profile k`, k counting the profiles from 1 in the order written). Its parts, all optional text: `x_publish.audiences` and `x_publish.variants` (words separated by `;`), `x_publish.policy` (`fail` or `omit`, matched ignoring capital letters and extra spaces and drawn in lower case; another word is drawn `not read: ` and the word as written) and `x_publish.note` (listed in the notes). Profiles are taken in the order written; **only the first 6 are drawn**, the others are written under the tables (section 6).
- An element with the role `object` whose `x_publish.kind` is `topic` or is not written is a **topic** (a topic with no title is drawn `Topic k`, k counting the topics from 1 in the order written, those with another kind not counted). Its parts, all optional: `required` (`yes` or `no`, ignoring capital letters; absent means optional; another word is drawn `not read: ` and the word, and the topic is taken as optional), `for` and `variant` (words separated by `;`) and `note`. **Only the first 40 are drawn.** An object with another kind is not drawn as a topic; it is written under the tables.
- A connector with the relation role `assoc` is a **reference** when its kind is `ref` or is not written. It **counts** when it goes **from a topic to another topic** (any other end, or the same topic at both ends, is written under the tables) and both topics are drawn. The same pair twice counts once, and the second is written under the tables. `x_publish.note` is its link text, listed in the references.
- An element with the role `note` is a **note of the drawing** (section 7).
- **A list of words** is the text split at each `;`, each part trimmed and each run of white space made one space; an empty part and a part equal (ignoring capital letters) to an earlier one are left out. A word is drawn as first written.

The **frame** is the view's content area; its top left is (frame.x, frame.y), (0, 0) in the conformance cases. All numbers below are relative to it. The picture starts at `x = 32` and `y = 64`. A view with no element draws nothing, not even the caption.

## 2. Counting text

A string at size s is `estimate = (sum of a factor per character) x s + 8` (0.65 for most characters, 0.4 for a space, `i`, `l`, `.`, `,`, `'`, `:`, `;`, 0.9 for `M`, `W`, `@`, `#`, `%`, and 1.0 for a
character outside Latin). Wrapping breaks a text at white space: a word is added to the line while the estimate of the line is no more than the limit; a word is never split. `widest(text, s)` is the estimate of the widest word. `whole(text, s)` is the estimate of the whole text. Both are rounded up to a whole number.

## 3. The values

**In or out.** For a topic T and a profile P: the audience matches when T has no `for` word, or one of T's `for` words equals (ignoring capital letters and extra spaces) one of P's `audiences`; the variant matches when T has no `variant` word, or one of them equals one of P's `variants`. **T is in P when both match, and out otherwise.** A profile with no `variants` therefore keeps only topics that write no variant word.
**The cell** of T in P is:

| Result | Text |
|---|---|
| in | `in: ` + (`all audiences` when T has no `for` word, else `audience ` and the words of T's `for` that match, in T's order, joined by `, `) + `; ` + (`all variants`, else `variant ` and the matching words) |
| out | `out: ` + the failed parts, `no audience match` and/or `no variant match`, joined by `; `, and `; required topic lost` added when T is required |

**The table of a profile**: `Audiences` and `Variants` are its words joined by `; ` (`not written` for no audience, `none` for no variant), `Policy` is the word (`not written`, or `not read: ` and the word), `Topics in` is `i of t` (i topics in, t topics drawn), `Required lost` is the number of required topics that are out and `Unresolved references` is the number of counted references whose **source is in** the profile and whose **target is out** of it (a reference whose source is out is not part of that profile).
**The block of a profile** has these lines: `Topics (i of t): ` and the titles of the topics that are in, joined by `; ` in the order written (`none` when no topic is in); `Required topics lost: ` and the titles joined by `; ` (`none`); then `Reference problems: none`, or one line for each unresolved reference in the order written: `Reference problem: A refers to B, which is out. Policy P: ` followed by `error.` (policy `fail`), `the reference is dropped, a warning.` (policy `omit`) or `policy not read, a warning.` (the policy is missing or not read; P is then `not written` or `not read: ` and the word).
**The caption** is `t topics, p profiles, r references` (`1 topic`, `1 profile`, `1 reference`) where t and p are the numbers drawn and r the number of counted references.

| Table | Rows |
|---|---|
| Topics by profile | one row for each drawn topic, in the order written; columns `Topic`, `Required` (`required`, `optional` or `not read: ` and the word), `For`, `Variant` (the words joined by `; `, `all` when none), then one column for each drawn profile (its title) holding the cell |
| Profiles | one row for each drawn profile in the order written; columns `Profile`, `Audiences`, `Variants`, `Policy`, `Topics in`, `Required lost`, `Unresolved references` |

**Worked numbers** (case `publish-worked`). Web (audiences `customers`, variants `web`, policy `omit`) and Print (audiences `customers; installers`, variants `print`, policy `fail`); Safety notes (required), Getting started (for `customers`), Video walkthrough (for `customers`, variant `web`), Torque table (for `installers`, variant `print`); references Getting started to Safety notes and Video walkthrough to Getting started.
The caption is `4 topics, 2 profiles, 2 references`. **Video walkthrough**: audience matches both profiles; the variant `web` is one of Web's variants and not one of Print's, so the cells are `in: audience customers; variant web` and `out: no variant match`. **Torque table**: `installers` is not in Web's audiences and `print` is not in Web's variants, so Web's cell is `out: no audience match; no variant match`; Print keeps it (`in: audience installers; variant print`). Both profiles show `3 of 4`, `0` lost, `0` unresolved: in Web the sources Getting started and Video walkthrough are in and so are their targets; in Print the source Getting started is in and Safety notes is in (Video walkthrough, the other source, is out, so its reference is not examined there).

## 4. The caption and the tables

**The caption** stands at `x = 32`, `y = 64`: a rounded box (fill `#f8fafc`, outline `#94a3b8`, radius 6, 1 wide), 28 high and `whole(caption, 13) + 16` wide, the text at 13 semi-bold, 8 from the left, baseline 19 down.
Each table that has at least one row is drawn; the first starts after a gap of **16** from the end of the caption and the next after a gap of 16 from the end of the one above. A table is: a **heading** (15 bold, baseline 15 below its top, an item 19 high); the header row starts 21 below the top of the heading. **Topics by profile** is drawn first and **Profiles** second; a table with no row (no topic, or no profile) is not drawn.

- **The columns**: the cell texts are in size 12 and the header texts in size 11 (bold). A column is `max(64, 12 + max(widest of its texts), min(240, 12 + max(whole of its texts)))` wide: as wide as its widest text up to 240, never narrower than its widest word, never narrower than 64. The table is as wide as its columns together. Cells are wrapped at the column width minus 12, so a long cell breaks at white space and never inside a word.
- **The header row** is `max(24, 12 + 14 x (most lines in a header cell))` high. A header cell is a rounded rectangle (fill `#f1f5f9`, outline `#cbd5e1`, radius 4, 1 wide); its lines (11 bold) start 6 from the left, the first baseline `6 + 11` below the top of the row, 14 between lines.
- **A row** is `max(28, 12 + 15 x (most lines in a cell))` high; rows follow without a gap. A cell is a rounded rectangle (fill `#ffffff`, outline `#cbd5e1`, radius 4, 1 wide); its lines (12) start 6 from the left, the first baseline `6 + 12` below the top of the row, 15 between lines. The text is left aligned and is never centred. **No cell has a colour of its own**: in and out are told by the words, never by a colour alone.
- The heading, the header row and every row are separate items; a row is one item as wide as its table.

## 5. Reading the matrix

The first four columns say what the author wrote about the topic (its title, whether it is required, its `For` words and its `Variant` words). Each later column is one output profile. A cell begins with `in:` or `out:`, then gives the words that decided it, so a reader can check the rule with the table of the profiles in view. **A required topic that is out says `required topic lost` in its cell**, and the same topic is listed in `Required topics lost` in the block of that profile and is an error (`SBN-PUBLISH-LOSS`). The picture never decides that a profile is allowed to drop a required topic.

## 6. The sections

After the tables, each of these sections that has a line is drawn after a gap of 16: the heading (15 bold) and then one line for each entry, wrapped at `wide - 24` at size 11 (14 per line, 2 between entries), 12 from the left. `wide = max(the width of the widest table, whole(caption, 13) + 16, 360)`. A section is one item as wide as `wide`, `15 + 6 + (sum over the entries of 14 x lines + 2)` high.

| Heading | Entries, in the order written |
|---|---|
| How this was computed | the two fixed lines of the rule (the one rule, and `This is a plan that was written by hand: nothing is built, published, sent, graded or certified, and a reference is drawn as written and is never opened.`); drawn whenever a topic or a profile is drawn |
| one for each drawn profile (its title) | the lines of its block (section 3) |
| References | for each counted reference `A to B`, followed by `: ` and its link text when it has one |
| Notes | for each drawn topic in order `topic: note`; then for each drawn profile `profile: note` |
| Not drawn | in this order: `title, kind x: not a topic, not counted` for an object of another kind; `profile, profile number k: beyond the 6 profiles drawn, not drawn`; `topic, topic number k: beyond the 40 topics drawn, not drawn`; then, in the order written, one line for each reference that is not counted: `A to B, note text: ` followed by `kind x, not a reference, not counted`, `not from a topic to a topic, not counted`, `from a topic to itself, not counted`, `its source or its target is not drawn, not counted` or `written twice, counted once` (the note is written only when there is one; an end without a title is `Untitled`) |

**Everything the author wrote about a drawn topic or profile is drawn** in the matrix, a table or a list.

## 7. Notes of the drawing

A note element stands to the right of the widest block (`x = 32 + wide + 24`), 220 wide, from `y = 64`, stacked 20 apart.

## 8. Colours

Fills and outlines are the ones named above. **Under a theme marked dark** the fills `#ffffff`, `#f1f5f9` and `#f8fafc` are the surface colours of the theme and the text takes the ink of the theme, so every cell stays readable (4.5 to 1 or more); there is no other fill, so no cell has a colour of its own to repair.

## 9. The worked example

Case `publish-worked` (caption `4 topics, 2 profiles, 2 references`).
**The caption** is `whole(caption, 13) + 16 = 263 + 16 = 279` wide. **Topics by profile**: the heading is at `y = 108` (`64 + 28 + 16`), the header row at 129. The columns are Topic 144 (`Video walkthrough` is `whole = 132` at size 12, plus 12), Required 80 (`required` is 68), For 91 (`customers` is 79), Variant 68 (the header `Variant` is 56 at size 11, wider than any cell), and one column of **240** for each profile: the cell `in: audience customers; all variants` is 256 wide at size 12, which is over 240, so the column is 240 and the cell is wrapped at 228 into `in: audience customers; all` and `variants`. The table is 144 + 80 + 91 + 68 + 240 + 240 = **863** wide. The header row is 26 high (`12 + 14`) and the rows are 28, 42, 42 and 42 high (one line for Safety notes, two for the others), at `y = 155, 183, 225, 267`; the row of Video walkthrough has `out: no variant match` at `x = 661`, baseline 243, and `in: audience customers; variant` at `x = 421` with `web` on the second line (baseline 258).
**Profiles**: the heading is at `y = 325` (`309 + 16`) and the header row at 346. The columns are Profile 65, Audiences 169 (`customers; installers` is 157), Variants 75, Policy 64, Topics in 77, Required lost 105 and Unresolved references 165 (`Unresolved references` is 153 at size 11); the table is **720** wide. The rows are 28 high, at `y = 372` and `400`; the row of Print reads `Print`, `customers; installers`, `print`, `fail`, `3 of 4`, `0`, `0`.
**The sections**: `wide = max(863, 279, 360) = 863`. How this was computed starts at `y = 444` (`428 + 16`); each of its two lines is wrapped at 839 into two lines, so it is `15 + 6 + 2 x (14 x 2 + 2) = 81` high. The block of Web starts at `y = 541` and is `15 + 6 + 3 x (14 + 2) = 69` high; the block of Print at 626; References at 711 (two entries, `15 + 6 + 2 x 16 = 53` high). There are no notes and nothing is not drawn.
The test `project/tests/sbn/verification/rendering-doc-publish.test.mjs` recomputes these numbers from the cases, with a model written from this chapter, and finds every item in the committed scenes.
