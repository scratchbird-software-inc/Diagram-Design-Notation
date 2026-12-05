# @ddn/convert

Converters from other diagram notations into DDN.

- **What carries over:** meaning (boxes, lines, labels, messages, members, cardinalities).
- **What doesn't:** positions, because DDN does its own layout.
- **The report:** each conversion returns DDN text plus a report of anything that was approximated or left out,
  with the source line.

## Mermaid

`fromMermaid(text)` reads one Mermaid diagram:

| Mermaid | DDN diagram type |
|---|---|
| `flowchart`, `graph` | `flow.documented@2` |
| `sequenceDiagram` | `uml.sequence@2` |
| `classDiagram` | `uml.structure@2` |
| `stateDiagram`, `stateDiagram-v2` | `state.flat@1`, or `state.composite@1` when states nest |
| `erDiagram` | `erd.crowfoot@1` |

- Other Mermaid diagram types return empty DDN and a "not supported yet" note.
- The parsers are DDN's own; Mermaid's code is not used.
- **Where it is available:**
  - in the designer, as *File › Import › From Mermaid…*;
  - as `DDN.fromMermaid` in the designer editions and on the website's designer page;
  - from the package entry.
