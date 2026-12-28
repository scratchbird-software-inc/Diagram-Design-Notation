# BIM information requirements (`bim.requirements@1`)

Catalogue entry C156, "BIM information requirements" (already in the catalogue; this profile is the first to draw it). Its bounded wording is the authority: **IDS 1.0 requirement authoring and the display of traceable IFC validation results**, at the *requirement and exchange boundary*; excluded: **a new native IFC geometry or validation engine, arbitrary IFC editing, and complete browser-only checking**. Kind `process`, `bounded-proposal`; it keeps its element, relation, view, module and capability ids (VW07, VW16). No relation role is added: a facet is an element inside its specification and a result is an element that names its specification by its title, so that each can carry its own text and counts.
`bim.requirements@1` draws **what the author wrote as specifications** (the elements a model must have and the facts it must state about them) and **the results somebody else supplied** for them. It **checks no model, reads no IFC file and reads or writes no IDS file**. Every result is "supplied; not checked here": the picture says so and shows its arithmetic (passed = checked - failed). Where the wave 11 scope text goes beyond the catalogue wording, this file takes the narrower reading and says so below.

## The elements

| Item | Drawn as |
|---|---|
| The view | The caption, one block for each specification, the results table, the notes and anything not drawn |
| `container` with `kind` `spec` | A **specification**: a block with a header (title, IFC version, identifier, description) and two columns, **Applicability** and **Requirements**. Specifications stand **in the order written**, one under the other |
| `object` with `kind` `facet`, written **inside a specification** | A **facet**: a card in the column of its `side`, with its type word, its cardinality (requirement side only) and its parameters as label and text |
| `object` with `kind` `result`, written **outside every specification** | A **result**: a row of the results table |
| `note` | A note of the drawing. It stands to the right |

No role was added. A facet is held by its specification the way every `container` holds what is written inside it; **facets are drawn in the order written**. A specification inside a specification, an object inside an object, a facet outside every specification and a result inside a specification are errors.

## Settings

The view has **no options of its own**.
On a specification (`metadata.x_ids`): `kind` (`spec`, optional); its **title** is its name (the scope text's `name` is the title: an element already has one, and results find the specification by it); `ifc_version`, one of the fixed words `IFC2X3`, `IFC4`, `IFC4X3` written exactly so; `identifier` (text, optional, unique among the specifications, compared ignoring capital letters); `description` (text, optional); `note` (text, listed in the Notes).
On a facet: `kind` (`facet`); `side` (`applicability` or `requirement`); `facet_type` (one of `entity`, `attribute`, `classification`, `property`, `material`, `partof`); the **parameters** (below); on the requirement side `cardinality` (one of `required`, `optional`, `prohibited`); an optional title (drawn as written under the head of the card, so a facet may be given a label) and an optional `note`.
On a result: `kind` (`result`); `spec` (the title of a specification, matched ignoring capital letters and extra spaces); `checker` (text: who or what supplied the result); `checked` and `failed` (whole numbers, not negative, written in digits); the **title** (optional text: which model or run the result is for) and an optional `note`.

### The parameters of a facet (the choice made here)

The scope text says the facet's own parameters are authored text pairs. Here a parameter is a **fixed text field on the facet**: the field is the label and what is written is the text, drawn as `label: text` and **never read, matched or looked up** (a value may be a word, a pattern or a number; the picture does not know). The fields a facet type uses are fixed (the IDS 1.0 names, with a space for each underscore when drawn):

| `facet_type` | Parameters, in the order drawn (`*` must be written) |
|---|---|
| `entity` | `name`*, `predefined_type` |
| `attribute` | `name`*, `value` |
| `classification` | `value`*, `system` |
| `property` | `property_set`*, `name`*, `value`, `data_type` |
| `material` | `value` |
| `partof` | `entity`*, `relation` |

A parameter that the facet type does not use (for example `system` on an `entity` facet) is an error: it is not drawn and is written under the picture.

## The derived values (the only ones)

**Counts.** The caption reads `s specifications, f facets, r results` (`1 specification`, `1 facet`, `1 result`): s the specifications drawn, f the facets drawn on cards, r the result rows drawn.
**Passed.** For each result row, `passed = checked - failed`. Nothing else is derived: no total over results (two results for one specification may be two models or two checkers, and are never added), no percentage and no verdict.
Results are **supplied, never computed**: the author or a checker wrote them. A specification with no result row says so in its block (`No result written for this specification`).

## The checks

| Code | Level | Meaning |
|---|---|---|
| `DDN-IDS-KIND` | error | a kind on a container that is not `spec`; an element inside a specification with a kind that is not `facet`; an element outside every specification with a kind that is not `result` |
| `DDN-IDS-KIND` | draft warning, review error | an element with no kind (inside a specification: facet needed; outside: result needed). The element is not read and is written under the picture |
| `DDN-IDS-SPEC` | error | an `ifc_version` that is not one of the three words; a second specification with the same `identifier` |
| `DDN-IDS-SPEC` | warning | two specifications with the same title ignoring capital letters (the second is left out); a specification with no requirement facet |
| `DDN-IDS-SPEC` | draft warning, review error | a specification with no title (left out), no `ifc_version`, or no applicability facet |
| `DDN-IDS-FACET` | error | a `side` or `facet_type` that is not one of the words (the facet is left out); a parameter the facet type does not use |
| `DDN-IDS-FACET` | draft warning, review error | a facet with no `side` or no `facet_type` (left out); a required parameter that is not written (drawn as `not written`) |
| `DDN-IDS-CARDINALITY` | error | a `cardinality` that is not one of the three words; any cardinality on an applicability facet (not drawn) |
| `DDN-IDS-CARDINALITY` | draft warning, review error | a requirement facet with no cardinality |
| `DDN-IDS-RESULT` | error | a `spec` that is not a specification drawn; a `checked` or `failed` that is not a whole number that is not negative; `failed` more than `checked` (each such result is left out and written under the picture) |
| `DDN-IDS-RESULT` | draft warning, review error | a result with no `spec`, no `checked` or no `failed` (left out); a result with no `checker` (drawn with `not written`) |
| `DDN-IDS-OUTSIDE` | error | a specification inside a specification; an object inside an object; a facet outside every specification; a result inside a specification |
| `DDN-IDS-LIMIT` | error | more than 20 specifications, more than 12 facets on one side of one specification, more than 60 results (the rest is written under the picture, never dropped silently) |
| `DDN-IDS-EMPTY` | warning | no specification |

**A missing value is a warning while the file is a draft and an error in a review; a wrong value is an error everywhere.** There is no diagnostic about whether a requirement is sensible, whether a model passes, or how many results there are.

## Not in version 1

Reading or writing IDS 1.0 XML (the scope text names import and export; this wave builds the authoring and the display only, and the converters are a separate piece of work); reading an IFC file, any geometry, and any check of a model against a specification (a result is text and numbers that someone else supplied); restrictions on a value (patterns, ranges, enumerations are written as plain text and are not interpreted); the `minOccurs`/`maxOccurs` form of cardinality, and the two IDS 1.0 cardinality words for the applicability side (an applicability facet has none here); IDS `instructions`, `author`, `date`, `purpose` and `milestone` fields; BCF issues (a different profile); closed managed jobs that run an external checker.
**Where this file is narrower than the scope text of wave 11:** the scope text lists `name` among a specification's attributes; here the title is the name. It says results carry a `note` and a `spec` name: the spec is matched by title, and a result for a specification that is not drawn is an error and is left out. It says "a note when a specification has no result": that is the line in the block, and it is not a diagnostic. It says nothing about several results for one specification: they are allowed and are never summed.

The picture and its arithmetic are in `standard/presentation/rendering-bim-requirements.md`.
