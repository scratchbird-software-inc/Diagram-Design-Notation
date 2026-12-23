# Rendering: Chebotko logical models

**Status: diagram-family chapter, written for the owner's review.** It is generated from, and checked against, the reference code (`chebotkoCard` and the card drawing in `decorateNode` in
`graph-profiles.ts`) and the conformance cases whose names begin `chebtab-` (cases 1739 to 1747). It applies to the profile `chebotko.logical@1`. A table is drawn as a card: the card header of
`rendering-card.md` (an icon, `TBL` and the title), one row for each column, and, when the table names the queries it serves, the queries. **Every authored text is drawn whole**: the card is
as wide as its text needs and as high as what is drawn, and nothing is cut, hidden or left as an empty band.

## 1. The input

A table (role `table`) with its columns as members (role `field`, `content.parent` the table, `content.ordinal` the order): `properties.datatype`, `properties.key` (`partition` or `clustering`),
`properties.sort` (`asc` or `desc`, for a clustering column), `properties.shape` (`set`, `array` or `map`) and `metadata.x_member.static`. The queries the table serves are in the table's
`metadata.x_chebotko.queries`: a list of 1 to 24 non-empty texts, exactly as the author wrote them. **No query language is read, parsed or checked.** A table with no `queries` is reported as
incomplete in a review (`DDN-PROFILE-INCOMPLETE`, a warning; nothing in a draft). Its card has no queries part.

## 2. A row

The row of a column has two cells. The **name cell** holds `title: type`, where the type is `properties.datatype` (or `content.datatype`) and a collection shows its kind: `set<text>` for a set of text,
`list<text>` for `array`, `map<text>` for `map` (a type that already contains `<` is not wrapped again; with no type, the kind alone). The **marker cell** holds `K` (partition key), `C` and an arrow
(`C↓` for `sort desc`, `C↑` otherwise) for a clustering column, `S` for a static column, and nothing for the others. Both texts are size 12.

## 3. Sizes

With `e(text, 12)` the label estimate of `rendering-labels.md` section 2 (never narrower than the font):

- the **marker cell** is `M = max(44, e(widest marker) + 20)` wide;
- the **name cell** needs `N = max(e(name cell text) + 20)` over the rows;
- the **card width** is `W = max(280, N + M, e(word) + 42 for every word of every query)`, then widened by 20 at a time until every line of the title fits its part of the header (`e(line, 15)` not wider
  than the title width of `rendering-card.md`). The name cell is the card minus the marker cell, so the marker cell starts at `x + W - M`;
- the **header** is `H = max(59, 18 x title lines + 20)` high (59 for a one-line title, as for every card with a type tag);
- the **rows** are 22 high each, the first starting 5 below the header: the last row ends at `H + 22 n + 5` from the card's top;
- with no query the card is `H + 22 n + 15` high. With queries it is `H + 22 n + 5 + 8 + 14 + 15 x (number of query lines) + 4 x (number of queries - 1) + 8` high.

## 4. Drawing

The card, its header and its title as `rendering-card.md`. Each row is a box (width W, height 22) with a vertical line at the marker cell's left edge; the name text is at `x + 8`, the marker text at the marker cell's
left edge + 8, both on the baseline `y + 22` (`y` the top of the row's slot). The queries part is a line across the card at `rowsEnd + 8`, the word `QUERIES` (size 10, grey) at 8 from the left and 14
below the line, then each query as a bullet at 10 and its text at 24 from the left, wrapped at spaces to `W - 42`, lines 15 apart, 4 more between two queries; the first baseline is 29 below the line.

## 5. The view

The view is as wide as its cards need, and **at least as wide as its title** (the title text and 40: `rendering-foundations.md`); a long title is never cut.

## 6. Worked example (case `chebtab-keys`, recomputed by a test)

The table `videos_by_user` with the columns `user_id: uuid` (K), `day: date` (C down), `video_id: uuid` (C up), `title: text` and one query of 52 characters. The rows are `H + 22 x 4 + 5` from the top; the
card is 280 wide (the name cell, 280 - 44 = 236 wide, holds the widest text with room), and the query text wraps at `280 - 42 = 238`.

## Open points for the owner

1. **The drawn words** `TBL` and `QUERIES` are fixed English.
2. **Queries are plain text.** They are not linked to columns; whether a query's columns match the table is not checked.
3. **No cross-table lines.** Foreign keys across tables are an exclusion of the profile.
4. **The double line under the header** (the header's own rule and the top of the first row, 5 apart) is as the other card tables draw it.

`standard/conformance/cases.json` holds every case of this chapter (`chebtab-`, cases 1739 to 1747); `project/tests/ddn/verification/rendering-chebotko.test.mjs` recomputes the card from the text above.
