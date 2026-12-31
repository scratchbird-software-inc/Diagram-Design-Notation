# Railroad diagram (`railroad.syntax@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `railroad.syntax@1` draws railroad (syntax)
diagrams of grammar rules, as in language references. Each rule is a track read left to right. It is
drawn only: nothing parses input with the grammar.

## Elements

| Role | Drawn as |
|---|---|
| `rr.rule` | A named track. The only element type; `as rr.rule` is still written, as the example shows. |
| `note` | A note beside the tracks |

There are no connectors: a rule refers to another by name inside its track.

## The syntax expression (`properties.syntax`)

Owner choice: each rule's structure is an EBNF-style expression.

| Written | Meaning | Drawn as |
|---|---|---|
| `'text'` or `"text"` | a terminal | a rounded box |
| `name` | a reference to another rule | a square box |
| `a b` | sequence | along the track |
| `a \| b` | choice | parallel branches between rails |
| `a?` | optional | a bypass above |
| `a*` | zero or more | a bypass above and a loop below |
| `a+` | one or more | a loop below |
| `( … )` | grouping | — |

Choice binds loosest, then sequence, then the suffixes. Names are letters, digits, `_` and `-`,
starting with a letter or `_`.

```
view "grammar" as "railroad.syntax@1"
    element "expression" as rr.rule
        with
            properties
                syntax "term (('+' | '-') term)*"
```

Rules are stacked in source order with their names at the left. A rule without `syntax` is drawn as
an empty track.

## Checks

| Code | Severity | When |
|---|---|---|
| `SBN-RR-SYNTAX` | error | the expression does not parse (the message gives the position); the error is also drawn under the track |
| `SBN-RR-UNKNOWN` | warning | a name that is not a rule in the view |

## Not included

Parsing input, generating parsers, and grammar analysis (left recursion, ambiguity).

Gallery example: `website/examples/basics/126-railroad-syntax.sbnd`.
