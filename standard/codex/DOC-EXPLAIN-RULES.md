# Explanation (`doc.explain@1`)

Catalogue entry C126, "Explanations" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **explanatory documents connecting rationale, concepts, alternatives and evidence** ("Explanations linked to evidence and diagrams"); excluded: **automatic truthfulness, or a claim that a tutorial and an explanation are interchangeable**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (EL02, EL26, EL29, EL30, EL31; RL16, RL41, RL71; VW13). Where the wave 10 scope text goes beyond the catalogue wording, or says "proposal", this file takes the narrower reading and says so below.
`doc.explain@1` is a **document structure**: the picture is a page layout of authored text (a question, concepts, rationales, alternatives and evidence), plus plain counts and checks about the structure. It **runs, grades, proves, publishes and certifies nothing**. Every sentence is authored and drawn; no word is inferred. Every derived number is a count or a plain check that the picture says how it computed. A reference to a diagram is authored text (a file or view name) drawn as a chip; it is **never resolved, opened or run**. The header of the picture says what an explanation is for: **Explanation: why, not how**. A tutorial or a how-to is a different type; nothing here makes one of them an explanation.

## The elements

| Item | Drawn as |
|---|---|
| The view | The header, the blocks, the evidence chips, the evidence map, the checks, how it was computed, the notes and anything not drawn |
| `object` with `kind` `question` | The **question** (or topic) in the header; its optional `text` is a line of context under it. Exactly one is read |
| `object` with `kind` `concept` | A **concept** block: what something is |
| `object` with `kind` `rationale` | A **rationale** block, a claim: why a choice was made |
| `object` with `kind` `alternative` | An **alternative** block, a claim: what else could have been done |
| `object` with `kind` `evidence` | An **evidence chip**: id, statement, source and optionally a diagram chip |
| `assoc` with `kind` `supports` | A **link**: the evidence item supports the claim. Drawn as the chip standing beside the claim, and as a mark in the evidence map |
| `note` | A note of the drawing. It stands to the right |

**Narrower readings.** (1) The scope text names the question "text" and the four kinds of section; here the question is an **element** with the kind `question` (not a view option, so no new view property exists), and there are **five kinds** in all: the question and the four of the scope text. (2) The scope text says links tie "rationale or alternatives to evidence"; here a link goes **from the evidence item to the claim it supports** (the kind word `supports` reads "evidence supports claim"), and only a rationale or an alternative is a claim. (3) The evidence map is the scope text's "claims by evidence" and nothing more: it marks which evidence is linked to which claim; it does not weigh, count in favour or against, or rank. (4) A link that **refutes** is not in version 1. (5) No relation role is added: `assoc` is used because it is a plain line that claims nothing; the profile draws the link as a chip and a mark.

## Settings

The view has **no options of its own**: the order of the blocks is the order written, and everything else is on the elements.
On an element (`metadata.x_explain`): `kind` (one of the fixed words `question`, `concept`, `rationale`, `alternative`, `evidence`, written in lower case). `text` (the body of a block; for the question an optional line of context). `note` (listed in the Notes).
On a concept, rationale or alternative: the **title** is the heading and `text` is the body.
On an evidence item: the **title** is the statement; `id` (text or a number, **unique in the view** ignoring capital letters); `source` (text: where the evidence comes from); `diagram` (optional text: the name of a diagram; drawn as a dashed chip, never opened).
On a link (`connect ... as assoc`, `metadata.x_explain`): `kind` (`supports`, optional) and an optional `note`. A link goes **from an evidence item to a rationale or an alternative**; there is one link for each pair; one evidence item may support several claims and a claim may have several evidence items.

## The derived values (the only ones)

All are counts of what is written.
**The caption** reads `s sections, e evidence items, l links` (`1 section`, `1 evidence item`, `1 link`): s the concepts, rationales and alternatives that are read (the question is not counted), e the evidence items that are read, l the links that are read.
**For each claim** (a rationale or an alternative): the number of evidence items linked to it (the last column of the evidence map).
**For each evidence item**: the number of claims it is linked to (the last row of the evidence map). *Worked number: an item linked to a rationale and to an alternative has 2 claims.*
**The total of the map** is the number of links read (the sum of the last column and also of the last row).
**The checks**: the claims with **no evidence linked** (each is also written in its block as `No evidence linked`), and the evidence linked to **no claim** (each is drawn under the blocks). These are plain counts and lists; **the picture states what is linked, not whether it is true**.
A link is **read** when its `kind` is `supports` or not written, it goes from an evidence item that is read to a rationale or an alternative that is read, and no earlier link joins the same pair. A link that is not read is drawn nowhere and is written under the picture.
**Authored text that no part of the picture uses is never lost.** A field that a kind does not use (the `id`, `source` and `diagram` of a question, a concept, a rationale or an alternative; the `text` of an evidence item) is written under the picture as `Not used by a concept, heading: source: A book`; for an element that is not read, every field is listed after its text, in brackets; the **title of a link** is listed with its note in the notes (`Link from to: title: note`). None of this is a diagnostic: it is the picture saying where the text went.

## The checks (diagnostics)

| Code | Level | Meaning |
|---|---|---|
| `DDN-EXPLAIN-KIND` | error | a kind that is not `question`, `concept`, `rationale`, `alternative` or `evidence` (the element is not read and is listed with its text) |
| `DDN-EXPLAIN-KIND` | draft warning, review error | an element with no kind (not read, listed) |
| `DDN-EXPLAIN-QUESTION` | draft warning, review error | no question; a question with no title (it is not read as the question and is listed) |
| `DDN-EXPLAIN-QUESTION` | error | a second question (only the first is read; the second is listed) |
| `DDN-EXPLAIN-SECTION` | draft warning, review error | a concept, rationale or alternative with no title (it is left out and listed) or no text (it is drawn with the words `text not written`) |
| `DDN-EXPLAIN-EVIDENCE` | draft warning, review error | an evidence item with no `id`, no statement (title) or no `source` (the chip says `no id`, `no statement` or `source not written`) |
| `DDN-EXPLAIN-EVIDENCE` | error | two evidence items with the same `id` ignoring capital letters (both are drawn) |
| `DDN-EXPLAIN-LINK` | error | a link `kind` other than `supports`; a link written from a claim to evidence (the wrong way round); a link that ends at a concept or at the question; a link between two claims or between two evidence items; a link whose end is an element that is not read (including one past the limit). Each such link is not read and is listed |
| `DDN-EXPLAIN-LINK` | warning | the same link written twice (the second is not read and is listed) |
| `DDN-EXPLAIN-LIMIT` | error | more than 30 sections or more than 20 evidence items (the first 30 and the first 20 in the order written are read; the others are not read and are listed with their text) |
| `DDN-EXPLAIN-OUTSIDE` | error | an element written inside another element (the inner one is not read and is listed) |
| `DDN-EXPLAIN-EMPTY` | warning | no concept, rationale or alternative |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about whether an explanation is true, complete, well argued or persuasive, about the size of a text or about a claim that has no evidence: that is said in the picture, in the claim's block and in the checks, and is not a defect.

## Not in version 1

Automatic truthfulness or any grade, score, ranking or weighing of evidence (excluded by the catalogue); treating a tutorial and an explanation as interchangeable (excluded by the catalogue; the header says why, not how); links that refute, contradict or qualify; several questions or several explanations in one picture; sub-sections and sections inside sections; images, code or formatting inside a text (a text is plain words); resolving, opening, rendering or checking the diagram an evidence item names; links from a claim to another claim or from a concept to anything; dates, authors, versions or approval of an explanation or of its evidence; publishing or exporting anything.

The picture and its arithmetic are in `standard/presentation/rendering-doc-explain.md`.
