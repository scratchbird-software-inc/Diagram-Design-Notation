# Topic maps (`doc.topicmap@1`)

Catalogue entry C128, "Reusable topics and document maps" (it already existed; this profile is the first to draw it). Kind `process`, decision GO, bounded proposal; the view contract is VW13, the one the entry lists. Use: "Reusable topic maps with cycle checking". Included: "Native reusable topics, inclusion maps, ordering, cross-references and scoped publication composition". Excluded: "DITA conformance, arbitrary DITA import/export and an XSL-FO publishing stack".
`doc.topicmap@1` draws **the composed outline of one root map**: topics written once, maps that include topics or other maps in an order the author gave, and cross-references from topic to topic. It records **what the author wrote** and counts it. It is a **document structure**: nothing is published, converted, graded, run or certified by the picture, a cross-reference is **authored text drawn as a chip** (it is never resolved, opened or followed), and **the picture does not say DITA**: no DITA element, map type, key, filter or file is read or written.

**Narrower readings chosen** (the catalogue wording is the authority; where the scope proposal left a choice, the narrower reading is written here): "scoped publication composition" is only the choice of the root map (the view option `root`) and the outline composed from it; there are no filters, conditions, profiling attributes or output formats. "Ordering" is the whole-number `order` of an include. "Cycle checking" is the check described below. A topic has one body text (plain text, no markup is read). Several roots are never drawn together: one view draws one root.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the outline of the root map, the cycles, the two tables, the lists |
| `container` with `kind` `map` | A **map**: a heading row of the outline where it is first reached, and the rows of the order table |
| `object` with `kind` `topic` | A **topic**: a row of the outline where it is first reached (its number, title, id, body, "also in n maps" and cross-reference chips), a row of the reuse table |
| `assoc` with `kind` `include` | An **include**: from a map to a topic or a map, with an `order`; one row of the order table and one place in the outline (the picture draws no line) |
| `assoc` with `kind` `xref` | A **cross-reference**: from a topic to a different topic, with a link text; a chip under its topic in the outline |
| `note` | A note of the drawing. It stands to the right |

No role was added. `assoc` is used for both connectors because it is the plain line that claims nothing; the two kinds are told apart by `x_topicmap.kind`. **Nothing is read from writing one element inside another** (an element written inside a map or a topic is an error). The maps, the topics and the connectors are taken **in the order written**.
All parts are written on the element itself (`metadata.x_topicmap`):

| On | Part | Meaning |
|---|---|---|
| a map | `kind` | `map` (optional on a container) |
| | `id` | the id word of the map (see below) |
| | `note` | a note: text |
| a topic | `kind` | `topic` (optional on an object) |
| | `id` | the id word of the topic |
| | `body` | the body of the topic: text |
| | `note` | a note: text |
| a connector | `kind` | `include` or `xref` (required: a connector with no kind is not counted) |
| | `order` | on an include: a whole number from 1 to 9999, written as a number or as a text of at most 4 digits (`2`, `"02"`) |
| | `link` | on a cross-reference: the link text |
| | `note` | a note: text |

**An id word** is one word of letters, digits, points, hyphens and underscores, starting with a letter or a digit, at most 40 characters (`start`, `no-power`, `A1.2`). It is matched ignoring capital letters, and **no two elements of the view** (maps and topics together) may have the same id word.
**The view option `root`** (text, optional) is the id word of the map whose outline is drawn. **Default root**: the first map, in the order written, that no other map includes; when every map is included by another map, the first map. A map that includes itself does not count as including itself for this rule. A `root` that is no map's id word (a topic's id, or an unknown word) is an error and the default root is used.
**Limits**: at most **30 maps** and **120 topics** are read (the first ones, in the order written; each one beyond is written under Not counted, with its parts, and the connectors that end at it are written there too); the outline has at most **6 levels** (see below).
Texts are trimmed. Titles are compared ignoring capital letters and extra spaces. A map or a topic with **no title** is drawn `Map k` or `Topic k` (k counting the counted maps, or topics, from 1 in the order written).

## The outline

The outline is built from the root map by following its includes, **depth first**:

1. The **includes of a map are taken in the order of their `order`**: smaller first; **equal numbers in the order written**; an include whose order is missing or not read comes **after all the others**, in the order written.
2. The root is the first row and has no number. The includes of a map are numbered 1, 2, 3 in that order, and the includes of the map numbered 2 are numbered 2.1, 2.2, and so on (the number of a map is the number of its row).
3. A **topic** that is reached for the first time is **shown in full** (its number, title, id, body, the words `also in n maps`, and one chip for each cross-reference that starts at it). A topic that is reached again is a **reuse line** that says where it was shown.
4. A **map** that is reached for the first time is shown (number, title, id) and its includes follow, one level deeper. A map reached again is a **reuse line** and its includes are not repeated. A map that is **already above on the same path** (it includes itself through other maps) is a **cycle line** and is not followed.
5. The outline has **at most 6 levels**: the number of a row has at most 6 parts. A map whose number has 6 parts is shown, and its includes are **not followed**: a line says so (`Title is not expanded: the outline has at most 6 levels`), and what was not reached is listed under Not in this outline.

**Cycles.** The maps are also followed in a second pass that has no depth limit: the root first, then every map in the order written, each map once, through the same ordered includes. An include to a map that is on the current path of that pass **closes a cycle**; the cycle is the maps of the path from that map on, then the map again, and its words are `A includes B includes C includes A` (`Loop includes Loop` for a map that includes itself). Each closing include gives one line of the list **Cycles** and one error. This finds a cycle that the root does not reach, too.

## What is derived

Only these. Nothing else is computed from what was written.

| Value | Rule |
|---|---|
| t, topics; m, maps | the number of counted topics (kind `topic` or not written) and of counted maps (a map with another kind is an error but is still counted) |
| i, includes | the number of counted includes: from a map to a topic or a map, the first of each pair (map, target) |
| x, cross-references | the number of counted cross-references: from a topic to a different topic |
| The caption | `t topics, m maps, i includes, x cross-references` (`1 topic`, `1 map`, `1 include`, `1 cross-reference`) |
| Uses of an element | the number of **different maps** that include it (a map that includes itself counts itself) |
| Also in n maps | uses minus 1, drawn when it is at least 1 (a topic or a map shown in full) |
| Where a chip's target is | the number of the row where the target is shown in full, or `not in this map` |

**Worked outline** (case `topicmap-worked`). Maps Book, Part one, Part two; topics Alpha, Beta, Gamma. Book includes Part one (1) and Part two (2); Part one includes Alpha (1) and Beta (2); Part two includes Alpha (1) and Gamma (2); Beta has a cross-reference `see also` to Gamma. The root is Book (nothing includes it). The outline reads: Book; **1** Part one; **1.1** Alpha (also in 1 map: Part two includes it too); **1.2** Beta with the chip `see also: Gamma (at 2.2)`; **2** Part two; **2.1** Alpha: reused, shown at 1.1; **2.2** Gamma. The caption is `3 topics, 3 maps, 6 includes, 1 cross-reference`. The reuse table gives Alpha 2 maps (Part one, Part two), Beta 1 and Gamma 1.

## The tables and lists

- **Cycles**: one line for each cycle found (above).
- **Order in each map**: for each counted map, in the order written, one row for each of its includes in the order of the outline (the map's title on the first row only): the `order` as written back (`2`; `not written`; `not read: five`), the title of what it includes and `topic` or `map`. A map that includes nothing has one row with its title and blank cells.
- **Reuse of topics**: one row for each counted topic in the order written: the title, the id (`not written`; `not read: two words`), the number of maps that include it and their titles in the order the maps were written.
- **Not in this outline**: every counted map and every counted topic the outline does not show in full, so that every authored text is drawn: `Map Title (id): not reached from the root.` and `Topic Title (id): body Cross-references: link text to Target; link text to Target. Not reached from the root.` (the last sentence is `Not included by any map.` for a topic no map includes; the cross-references part is left out when there is none).
- **Notes**: `title: note` for each map and then each topic that has one, then `Include of Target in Map: note` and `Cross-reference from Source to Target: note`.
- **Not counted**: everything written that is not in the tables: an element with another kind, an element beyond a limit, an include that does not run from a map to a topic or a map, a repeated include, a cross-reference that does not run from a topic to a different topic, a connector with no kind or with another kind, each with everything the author wrote about it; a link text written on an include and an order written on a cross-reference (they are read only on the other kind).
- **The picture draws every authored text**; a text with no place elsewhere is in one of these lists.

## The diagnostics

Prefix `SBN-TOPICMAP-`. **A missing value is a warning while drafting and an error in a review** (the mechanism `incomplete`); **only a wrong value is an error everywhere**. Nothing judges a topic, a map or a link text.

| Code | Error (wrong value) | Warning (always) | Missing value (a warning while drafting, an error in a review) |
|---|---|---|---|
| `SBN-TOPICMAP-KIND` | a map with a kind other than `map` (still counted); a topic with a kind other than `topic` (not counted); a connector with a kind other than `include` or `xref` (not counted) | | a connector with no kind (not counted) |
| `SBN-TOPICMAP-TITLE` | | | a map or a topic with no title |
| `SBN-TOPICMAP-ID` | an id that is not one word of the allowed characters; an id that two elements have | | a map or a topic with no id |
| `SBN-TOPICMAP-BODY` | | | a topic with no body |
| `SBN-TOPICMAP-INCLUDE` | an include that does not run from a map to a topic or a map (not counted) | a link text written on an include (listed, not read) | |
| `SBN-TOPICMAP-ORDER` | an order that is not a whole number from 1 to 9999 | two includes of one map with the same order (the order written decides) | an include with no order |
| `SBN-TOPICMAP-XREF` | a cross-reference that does not run from a topic to a different topic (not counted) | an order written on a cross-reference (listed, not read) | a cross-reference with no link text |
| `SBN-TOPICMAP-DUPLICATE` | | two maps, or two topics, with one title; the same element included twice in one map (the first is used); the same cross-reference (same ends, same link text) twice | |
| `SBN-TOPICMAP-CYCLE` | a map that includes itself through other maps, naming the cycle | | |
| `SBN-TOPICMAP-ROOT` | a root that is no map's id | | |
| `SBN-TOPICMAP-UNUSED` | | a topic that no map includes | |
| `SBN-TOPICMAP-TARGET` | | a cross-reference of a topic shown in the outline whose target is not shown (`target not in this map`) | |
| `SBN-TOPICMAP-LIMIT` | | more than 30 maps or 120 topics (the others are listed, not read); a map not expanded at the sixth level | |
| `SBN-TOPICMAP-OUTSIDE` | an element written inside a map or a topic (it is still counted as what its kind says) | | |
| `SBN-TOPICMAP-EMPTY` | | no map; no topic; a map that includes nothing | |

There is **no diagnostic** about the length of a body, the number of includes, the depth of a map that is within the limit, the words of a link text or a topic that is used many times.

## Not in version 1

The following are **not** drawn or computed and are not planned for this profile: DITA conformance, DITA import or export, any DITA element, map type, key, filter or conditional attribute; XSL-FO or any other publishing, printing or export of the outline; scoped publication by filters, audiences or conditions; following, opening or checking a link; resolving a cross-reference to another diagram; several roots drawn together; markup in a body; a title for an include; a different order for the same map in another outline; statuses, versions or owners of a topic; a score of reuse or any judgement of a map.
