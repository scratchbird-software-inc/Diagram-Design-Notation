# Cynefin framework (`cynefin.domains@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `cynefin.domains@1` draws the Cynefin
sense-making framework in its current published naming: four domains (clear, complicated, complex
and chaotic) around a central confusion domain, with the cliff between clear and chaotic. Each item
is placed in a domain. It is display only: the domain is written by the author, never assessed.

## Elements and connectors

| Item | Drawn as |
|---|---|
| `object` | A labelled chip inside its domain. This is the only element type, so `as` may be omitted (`element "Production outage"`). |
| `note` | A note beside the canvas |
| `assoc` | An optional arrow between two items (an open arrowhead at the target), for example movement from one domain to another. The only connector type, so `as` may be omitted. |

## Domain (`metadata.x_cynefin`)

| Field | Values |
|---|---|
| `domain` | `clear`, `complicated`, `complex`, `chaotic` or `confusion` |

Any other value is an error; older names (simple, obvious, disorder) are not accepted. An item
without a domain is listed under the canvas, marked "(no domain)", and gives the warning
`SBN-CYNEFIN-DOMAIN`. It is not placed in confusion, because "not yet stated" differs from
"the author says this is confused".

## Drawing

| Domain | Position | Response pattern shown |
|---|---|---|
| complex | top left | probe – sense – respond |
| complicated | top right | sense – analyse – respond |
| chaotic | bottom left | act – sense – respond |
| clear | bottom right | sense – categorise – respond |
| confusion | centre | — |

Items are stacked inside their domain from its outer edge, in source order; there are no positions
within a domain. The clear/chaotic boundary is drawn heavier, with a fold at the bottom edge (the
cliff). Arrows run straight between items by default.

```
view "situations" as "cynefin.domains@1"
    element "Production outage"
        with
            metadata
                x_cynefin
                    domain chaotic
    element "Post-incident review"
        with
            metadata
                x_cynefin
                    domain complex
    connect "Production outage" to "Post-incident review"
        with
            title "stabilised, then probed"
```

## Not included

Assessing which domain applies, positions or liminal zones inside a domain, and dynamics beyond
plain arrows.

Gallery example: `website/examples/basics/120-cynefin-domains.sbnd`.
