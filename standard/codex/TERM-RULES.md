# Linked glossary (`term.glossary@1`)

Catalogue entry C094, "Linked terminology and definitions". C094 already existed; this profile is the first to draw it, and no catalogue entry was added or renumbered. `term.glossary@1` draws **one linked glossary**: the **terms** an author lists, each with its **preferred label**, **aliases**, **definition**, **scope** and **status**, and the **links** between terms (broader, narrower, related, replaced by) as the author wrote them. It records **what the author wrote**. Nothing in SBN decides what a word means, nothing judges a definition, nothing merges or equates two terms, nothing translates a label, and the glossary is not a multilingual terminology authority.

The existing role `term` ("Glossary term", used by the data-modelling profiles for a business word that stands in a model) is **not** used here: a term of this profile is an `object` with `x_term.kind term`, so that the glossary stands by itself and no other profile changes. The neighbouring profile `uaf.dictionary@1` lists the dictionary entries of an architecture and is not changed either.

## What this version covers, and what it does not

The catalogue entry includes "Terminology records with preferred labels, aliases, definitions, scope, status and related concepts" and excludes "A universal multilingual terminology authority or automatic equivalence". This version covers the **terms and their links as written**, the header band, the table, the outline of broader and narrower terms and the counts.

**Not in version 1:** multilingual labels or translation, automatic equivalence or mapping to other vocabularies, SKOS or RDF import or export, concept schemes and collections, versioning of terms, term approval workflows (the `status` word is only the author's own record: writing `approved` approves nothing), external authority lookup.

## The elements

| Item | Drawn as |
|---|---|
| The view | **The glossary**: the header band, the table of terms, the outline Broader and narrower and the caption |
| `object` element (`x_term.kind term`) | A **term**: a row of the table numbered T1, T2, T3 in the order written. Its title is the preferred label as written |
| `object` element with no kind or an unknown kind | Listed under a last heading, **Kind missing or unknown**; not counted |
| `note` | A note of the drawing. It stands to the right. It is not a term |

No role was added and the profile has no relation role: the links are written on the terms. A missing kind is a warning while the file is a draft and an error at review; an unknown kind is always an error.

## Settings

The view options, written under `projection.options` of the view. **Option names:** `term_record`, `term_scope` and `term_note` are prefixed; no existing option has any of these names, and neither the metadata family `x_term` nor the diagnostic prefix `SBN-TERM-` nor the profile prefix `term.` was in use. `x_term` was not in the list of removed metadata families either.

| Option | Type | Meaning |
|---|---|---|
| `term_record` | text | The name of the glossary as written, for example `Terms of the kitchen handbook`. Drawn in the header band. Required |
| `term_scope` | text | Optional. What field or project the glossary covers, as written. Drawn in the band as `Scope: ...`; never read or checked |
| `term_note` | text | Optional. A note as written, drawn in the band; never read or checked |

On a term (`metadata.x_term`), all optional text:

| Field | Meaning |
|---|---|
| `kind` | `term` (an element with another kind or none is listed under the last heading) |
| `id` | A short text as written, drawn under the label; a link can name a term by its id |
| `aliases` | A list written with semicolons (split at every semicolon, each item trimmed, empty items dropped), drawn one alias on each line as written |
| `definition` | The definition as written |
| `scope` | What the term is used for, as written |
| `status` | One of the fixed lowercase words `draft`, `approved`, `deprecated` |
| `broader`, `narrower`, `related` | Lists written with semicolons of the preferred labels or ids of other terms |
| `replaced_by` | One preferred label or id (not a list), for a deprecated term |
| `source` | Where the definition comes from, as written |
| `note` | A note as written |

## Matches

A link text is **matched** to a term when it equals the **preferred label or the id** of a term, ignoring capital letters and spaces at both ends (inner spaces count); with two equal labels the **first** in the order written wins. A **link** is each item of `broader`, `narrower` and `related` and the `replaced_by` text when it is written. A link to the term itself matches that term; it is a warning and is drawn like any matched link.

## What is drawn

A header band holds the glossary name, the scope line and the note (a band with none of the three is not drawn). The **table** has one row for each term in the order written with the columns No., Term, Aliases, Definition, Scope, Status and Links. The Term cell holds the preferred label in bold and then the id; the Definition cell the definition and then, in smaller type, `Source:` and the source and `Note:` and the note; the Status cell a chip with the word (a green dot for `approved`, an amber dot for `draft`, a red dot for `deprecated`, a grey dot for an unknown word); the Links cell the links in the groups `broader`, `narrower`, `related` and `replaced by`, in that order and each group in the order written, as lines of the form `broader: T3 Water` (the number and the preferred label of the matched term). A link that matches no term is drawn as written in a **dashed box** with the group word in front and the words **not in this glossary** under it. Every authored text is drawn; columns and rows grow and nothing is cut.

Under the table the **outline Broader and narrower** is an indented list of the terms. The **parents** of a term are the terms its `broader` list names and the terms whose `narrower` list names it (a term named as its own parent is ignored). The **roots** are the terms with no parent, in the order written. The **children** of a term are the terms that have it as a parent, in the order written, one level further in. A term that appears again below itself (a cycle) is shown once more with the words **(repeats)** and not followed further; a term with several parents is shown under each of them; a term that no root reaches (it lies on a cycle) is taken as a further root, in the order written. Each line is the number and the preferred label. No link lines are drawn between terms.

## The only derived values

The **matches**, the **numbers** T1, T2, T3, the **outline** and the **caption** `t terms`, then a colon and one count for each status in the order `draft`, `approved`, `deprecated`, written as the word and the count (`approved 5`), zero counts left out (no colon when no term has a status word), then a semicolon, `l links` and `u unmatched` (`l` counts every link, `u` the links that match no term; both are always written; a count of 1 uses the singular `term` and `link`). There is no quality score and no judgement of a definition.

## Diagnostics

| Code | When |
|---|---|
| `SBN-TERM-RECORD` | No `term_record`: a warning while drafting, an error in a review |
| `SBN-TERM-KIND` | A kind that is not `term`: an error. A missing kind: a warning while drafting, an error in a review |
| `SBN-TERM-STATUS` | A status that is not `draft`, `approved` or `deprecated` (also `Approved` with a capital): an error |
| `SBN-TERM-LINK` | A link that matches no term: a warning (for each link) |
| `SBN-TERM-SELF` | A link from a term to itself: a warning |
| `SBN-TERM-BROADER` | The broader and narrower links form a cycle: a warning, reported once for the glossary. A term that is both broader and narrower of the same other term: a warning (that case also closes a cycle, so both warnings are given) |
| `SBN-TERM-DEPRECATED` | A deprecated term with no `replaced_by`: a warning. `replaced_by` on a term that is not deprecated: a warning |
| `SBN-TERM-DEFINITION` | A term with no definition: a warning |
| `SBN-TERM-DUPLICATE` | Two terms with the same preferred label (ignoring capital letters and spaces at both ends), or a preferred label equal to an alias of another term: a warning |
| `SBN-TERM-ALIAS` | An alias repeated within a term (ignoring capital letters): a warning |
| `SBN-TERM-EMPTY` | No term: a warning |

There is deliberately **no diagnostic about the wording or the length of a definition**. The warnings are never errors, also in a review.

## Drawn labels

The headings `Terms` and `Broader and narrower`, `none written`, the column headings, the group words `broader`, `narrower`, `related` and `replaced by`, `not in this glossary`, `Scope:`, `Source:`, `Note:`, `(repeats)`, `Kind missing or unknown` and the caption words are drawn in English and cannot yet be translated (the same open point as the earlier types).

Gallery example: `website/examples/basics/206-linked-glossary.sbnd`.
