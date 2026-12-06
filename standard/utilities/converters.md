# Converters

Converters turn a diagram written in another notation into DDN text. They are **tools of their own**, separate from the
viewer and the designer. DDN describes diagrams, so only diagram notations are converted. Converting SQL, schemas or
other metadata is the job of the program that uses DDN.

## What carries over

- **Meaning:** boxes, lines, labels, messages, members, cardinalities, schedules and values.
- **Not positions:** DDN lays a diagram out itself, the same way every time.
- **The report:** every conversion returns DDN text and a report. Each entry says what was **approximated** (DDN has
  an equivalent that is not identical), **dropped** (DDN has nothing to carry it, such as styling) or is **not
  supported** (it cannot be converted), with the source line. A converter never guesses: if the source says something
  DDN cannot, the report says so.
- **A valid result:** converted DDN passes the verifier at its structural, semantic and review levels without
  errors. The review level may add warnings that DDN's own rules ask for.

## Ways to use them

| Way | Notes |
|---|---|
| **The converter page** `ddn-converter.html` | One self-contained page with the converters inside, and its own size budget. Nothing is uploaded. Its text is translated like the other tools. |
| **The command line** `ddn-convert.mjs` | Needs only Node. `node ddn-convert.mjs mermaid|dot <file> > out.ddn`; `-` reads standard input; `--out file` writes a file; `--quiet` silences the report; `--list` lists the diagram types. The report goes to standard error. Exit status 0: converted; 1: nothing converted; 2: bad use. |
| **An optional pack** `ddn-convert.js` + `convert/pack.js` | A tiny loader and one script with the converters, beside a tool page, like the optional fonts and languages. A page loads it on first use. |
| **The designer** | *File › Import from Mermaid…* converts through the pack and opens the result as a new document, with the report beside it. Without the pack beside the page it says the pack was not found and converts nothing. |
| **The browser API** | `DDN.fromMermaid(text)` in the designer pages returns a promise of the result, because it loads the pack. |
| **The package** | `@ddn/convert` exports `fromMermaid(text)` as a plain synchronous function. |

## Result

```
{ ddn: string,            // DDN text; empty when nothing could be converted
  diagram: string,        // the source diagram type, for example "gantt"
  profile?: string,       // the DDN diagram type chosen, for example "timeline.basic@1"
  report: [{ line: number, kind: 'approximated' | 'dropped' | 'unsupported', message: string }] }
```

## Mermaid

Twenty Mermaid diagram types are converted. The table of Mermaid types and the DDN diagram types they become is in the
[`@ddn/convert` README](../../project/ddn/packages/convert/README.md) and on the website's "Coming from Mermaid?" page.
Mermaid types with no DDN counterpart (`architecture-beta`, `kanban`, `zenuml`, …) are reported as not supported. The
parsers are DDN's own; no Mermaid code is used.

## Graphviz DOT

`fromDot(text)` reads the first graph in a DOT file. A plain graph or digraph becomes a generic DDN diagram (`ddn@1`):
every node is an object with its label, a directed edge is a dependency arrow (source depends on target) and an undirected edge a
plain *associated* line. A DOT edge carries no meaning beyond its direction, and the report says so. A digraph that uses flowchart
shapes (`diamond`, `cylinder`, `parallelogram`, and the like) becomes a documented flowchart (`flow.documented@2`), written
by the same code as the Mermaid flowchart converter. Clusters become groups and `rankdir` the layout direction. Colours,
fonts, ports, `rank=same`, edge and node styles and the rest of DOT's layout and styling are reported as dropped. Broken
input keeps what was read before the error.

Other notations (PlantUML, Structurizr, and further open formats with enough public documentation) follow the same shape:
a function from text to a result, in the same pack, page and command line.
