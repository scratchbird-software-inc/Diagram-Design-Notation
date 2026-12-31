# Reference documentation (`doc.reference@1`)

Catalogue entry C125, "Reference documentation" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **reference documentation generated from selected model, schema or rule metadata plus authored explanation**; excluded: **treating the internal debug form of SBN as a public stable reference contract**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids. No relation role is added: an entry belongs to its section the way every `container` holds what is written inside it.
`doc.reference@1` draws **a reference sheet that the author wrote or pasted**: sections, and in each section entries with a name, a type word, a definition and the optional default, constraint and since. **It reads nothing automatically from a schema, a program or a database: the metadata is what the author wrote.** (The catalogue says "generated from selected model, schema or rule metadata". A diagram file holds metadata that somebody wrote or pasted; a program that makes such a file from a schema is a converter outside this type, and what it writes is then "what the author wrote". The type never reads anything itself, never calls anything and never checks an entry against the thing it describes.) It does not say that an entry is right, complete or current.
It is a **document structure**: nothing is run, published, graded or certified by the picture.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, the contents table, one sheet for each section, the line that says how the numbers were computed, the notes and anything not drawn |
| `container` with `kind` `section` | A **section**: a sheet with a heading band (the section title and the count of its entries) and a table of its entries. Sections stand **one under the other in the order written** |
| `object` with `kind` `entry`, written **inside a section** | An **entry**: a row of the sheet with the cells Name (the title), Type, Definition, Default, Constraint and Since |
| `note` | A note of the drawing. It stands to the right |

No role was added. A section with no title is drawn with the heading `no title`.

## Settings

**On the view** (`projection.options`):

| Option | Meaning |
|---|---|
| `include` | Text: the **names of the entries to draw, separated by `;`**, matched ignoring capital letters and extra spaces, over every section (the same name in two sections selects both entries; two entries of one name are both selected). **Absent, or only separators and spaces: every entry is drawn** and the picture says nothing about a selection. When it names entries the caption says `n of m entries selected`, each section count reads `k of t`, and entries that are not named are not drawn. A name that is no entry is an error (`SBN-REFDOC-OPTION`) and is listed under the picture; the names that are entries are still selected. |
| `order` | `authored` (the default: the entries of each section as written) or `alphabetical` (the entries of each section sorted by name; see below). The sections always stand in the order written. Anything else is an error and the order written is used. |

`order` is an option that already exists for other diagram types as a list of keys with a direction; for this type it is one word. Its schema now accepts both a list and one text; nothing else about the older use changes.
On a section (`metadata.x_refdoc`): `kind` (`section`, optional) and `note` (text, listed in the Notes).
On an entry: `kind` (`entry`), the **title** (the name), `type` (the **type word**: any one authored text such as `text`, `number`, `switch` or `command`; this type has no fixed list because a reference may describe anything), `definition` (text), and the optional `default`, `constraint` and `since` (text, or a number: drawn as written, so `0` and `14.5` are drawn `0` and `14.5`) and `note` (text, listed in the Notes).

## The derived values (the only ones)

**Counts.** For each section: the **entries** it holds (all that were read; with a selection `k of t`, k selected and t read), the **entries with no definition** among the drawn entries, and the **repeated names** among the drawn entries. For all sections the sums of those. A name is repeated when an **earlier entry of the same section** has the same name ignoring capital letters and extra spaces (an entry with no name is never repeated). The same name in two different sections is not a repeat.
**Alphabetical order.** The entries of a section are sorted by their names folded to lower case with extra spaces taken out, compared character by character (by code unit); entries whose folded names are the same, and entries with no name (which come first), stay in the order written.
**The caption** reads `s sections, e entries, order authored` (`1 section`, `1 entry`) or, with a selection, `s sections, n of m entries selected, order alphabetical`: s the sections written, m the entries read, n the entries drawn.
Nothing here is read from a schema, a program or a database, and nothing compares an entry to anything. **The limit:** at most 120 entries are read (in the order written, section by section); the rest are an error, are not drawn and are listed under the picture by section and name.

## The checks

| Code | Level | Meaning |
|---|---|---|
| `SBN-REFDOC-SECTION` | error | a kind other than `section` on a container |
| `SBN-REFDOC-SECTION` | draft warning, review error | a section with no title (it is drawn as `no title`) |
| `SBN-REFDOC-KIND` | error | an element inside a section with a kind other than `entry`; an element outside every section with a kind other than `entry` (not read, listed under the picture) |
| `SBN-REFDOC-KIND` | draft warning, review error | an element with no kind: inside a section it is read as an entry; outside every section it is not read |
| `SBN-REFDOC-ENTRY` | draft warning, review error | an entry with no name (the title) or no `type` |
| `SBN-REFDOC-DEFINITION` | draft warning, review error | an entry with no `definition` (it is drawn as `no definition` and counted in the contents table) |
| `SBN-REFDOC-DUPLICATE` | error | two entries of one section with the same name ignoring capital letters and extra spaces (both are drawn; the later one says `duplicate name`) |
| `SBN-REFDOC-OPTION` | error | an `order` that is not `authored` or `alphabetical`; an `include` that is not text; a name in `include` that is no entry |
| `SBN-REFDOC-OUTSIDE` | error | a section inside a section; an entry inside an entry; an entry outside every section |
| `SBN-REFDOC-LIMIT` | error | more than 120 entries (the others are not drawn and are listed) |
| `SBN-REFDOC-EMPTY` | warning | no section; a section with no entry |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about whether a definition is true, clear, current or long: the text is the author's.

## What the picture says about itself

A line under the sheets says how the numbers were computed (entries counted as written, what a repeated name is, that nothing is read from a schema or a program and that nothing says an entry is right or complete; with a selection and with alphabetical order a sentence each). The picture never says that the sheet matches a program or a schema.
The checks are listed in the table above with their codes and the words of the meaning; the exact words of each message are the strings in `profiles/src/refdoc.ts`, and the words drawn in the cells (`no name`, `no type`, `no definition`, `duplicate name`, `no entry`, `no entry selected`, `no title`) and the lines under the picture are written in the rendering chapter, section 9.

## Not in version 1

Reading, importing or generating anything from a schema, a program, a database or another file (use a converter outside the type and write what it produced); links from one entry to another; search; the versions of an entry; entries nested in entries; sections nested in sections; several columns that the author names (the six columns are fixed); sorting sections; sorting by anything but the name; a selection by section or by type (select entries by name); treating the internal debug form of SBN as a reference.
**Where this file is narrower than the scope text of wave 10:** the scope text says "a type word" without a list: here it is any authored text. It says the order option is `authored|alphabetical`: here it is exactly those two words, matched ignoring capital letters, and the existing ordering list of other types is not read by this type. It says "duplicate names within a section (error)": here the later of two such entries is marked `duplicate name` and the contents table counts it. "A contents strip with counts" is a table (a strip of numbers would not name its sections). A duplicate is decided over every entry read, before the selection; the counts of the contents table are over the drawn entries.

The picture and its arithmetic are in `standard/presentation/rendering-doc-reference.md`.
