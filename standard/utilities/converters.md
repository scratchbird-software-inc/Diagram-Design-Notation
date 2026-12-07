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
| **The command line** `ddn-convert.mjs` | Needs only Node. `node ddn-convert.mjs mermaid|dot|plantuml|structurizr|bpmn|graphml|drawio <file> > out.ddn`; `-` reads standard input; `--out file` writes a file; `--quiet` silences the report; `--list` lists the diagram types. The report goes to standard error. Exit status 0: converted; 1: nothing converted; 2: bad use. |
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

## PlantUML

The PlantUML converter reads the diagram kinds below. Meaning is carried; positions and styling are not.

| PlantUML | DDN diagram type | Notes |
|---|---|---|
| Sequence | `uml.sequence@2` | Participants as lifelines; call, async, reply, create, delete, lost and found messages; gates; activation bars; `alt`/`opt`/`loop`/`par`/`critical`/`break`/`group` frames; `autonumber`. Notes, dividers, delays and boxes become comments. |
| Class | `uml.structure@2` | Class, interface, enum and the stereotyped kinds; members with visibility, static and abstract; generics; packages; generalisation, realisation, association (with diamonds and multiplicities), dependency; association classes; lollipops. |
| Object / map | `uml.object@2` | Slots in a table; links with multiplicities. |
| Entity (IE) | `erd.crowfoot@1` | Attributes with keys; crow's-foot marks at both ends. A link with no marks is reported, not guessed. |
| Activity (new and old syntax) | `uml.activity@2` | Actions, decisions, `while`/`repeat`/`switch`, fork/split bars, partitions and swimlanes, connectors, signals. |
| State | `uml.statemachine@1` | Composite and concurrent states, choice/fork/join, history, entry/exit/do, guarded transitions. |
| Use case | `uml.usecase@1` | Actors, use cases, `include`/`extend`, generalisation. |
| Component | `uml.structure@2` (or `uml.composite@1` with ports) | Components, interfaces, ports, groups. |
| Deployment | `uml.deployment@1` | Nodes, artifacts, components, communication paths. |
| C4 (C4-PlantUML) | `c4.context@1`, `c4.container@1`, `c4.component@1`, `c4.dynamic@1`, `c4.deployment@1` | The level comes from the `!include` line. Same writer as the Mermaid C4 converter. |
| Timing | `uml.timing@2` | Players with states over time, messages, constraints. |
| Mind map, WBS | `mindmap.basic@1`, `wbs.tree@1` | Levels and sides. |
| Gantt | `timeline.basic@1` | Dates are worked out and written, as in the Mermaid Gantt converter. |
| JSON, YAML | `ddn@1` | Each object or array is a box with a table; nesting is a connection. |
| nwdiag | `network.basic@1` | Networks as buses, nodes with addresses. |
| Chen ER | `chen.basic@1`, `chen.binary@2` or `chen.nary@3` | Chosen by what the diagram uses. |
| Salt | `wireframe.ui@2` | Labels, inputs, buttons, checkboxes, radios, drop-downs, tabs; the grid layout is DDN's. |
| EBNF | `railroad.syntax@1` | One rule per production. |

Reported as unsupported, not guessed: ArchiMate, ditaa, and the other PlantUML types that have no DDN counterpart. One diagram of a file converts at a time (`--diagram N` on the command line). The preprocessor is not run: `!include`, `!if`, functions and procedures are reported; simple `!define` names are expanded; `skinparam`, themes, `hide`/`show` and sprites are reported as dropped.

## Structurizr DSL

`fromStructurizr(text, {view})` converts one view of a Structurizr DSL workspace (the first, or the one named by number or key) and reports the rest. A workspace holds a model and several views of it; each view becomes a C4 diagram, written by the same writer as the Mermaid and PlantUML C4 converters.

| Structurizr view | DDN diagram type | Notes |
|---|---|---|
| `systemContext`, `systemLandscape` | `c4.context@1` | A landscape view draws every person and system (reported as approximated). |
| `container` | `c4.container@1` | The system is the frame. |
| `component` | `c4.component@1` | The container is the frame. |
| `dynamic` | `c4.dynamic@1` | The steps listed in the view, numbered. |
| `deployment` | `c4.deployment@1` | Nested deployment nodes with the container instances they hold. |

People, software systems, containers, components, deployment environments and nodes, container and system instances, infrastructure nodes, relationships (including `this ->`), `include`/`exclude` of named elements and `*`, tags (`External`, `Existing System`, `Database`, `Queue`), `!constant` and `!identifiers hierarchical` are read. Relationships between inner elements are lifted to the nearest drawn elements, as Structurizr's implied relationships do. `styles`, themes, branding, `autoLayout`, groups and enterprises are reported as dropped; `filtered`, `custom` and `image` views, include expressions such as `->element->`, and `!include`, `!script`, `!plugin` and `!docs` are reported as unsupported.

## BPMN 2.0 XML

`fromBpmn(text, {diagram})` converts one process or collaboration of a BPMN 2.0 XML file (`.bpmn`, as Camunda, Bizagi, Signavio, bpmn.io and draw.io save it): the first, or the one named by number or id. The XML is read by a small tolerant reader with no dependencies; a DOCTYPE or entity is never loaded.

| BPMN | DDN diagram type |
|---|---|
| process, collaboration | `bpmn.process@1` |
| choreography | `bpmn.choreography@1` |
| conversation (collaboration with conversation nodes and no process) | `bpmn.conversation@1` |

Tasks (the kind is written in the description), call activities, subprocesses (transaction, ad hoc, event, collapsed) with loop, multi-instance and compensation markers, all event kinds and triggers (boundary events with interrupting or not), the six gateway types, sequence flows (default and conditional), message flows, associations, data objects and stores, annotations, groups, pools and lanes are read. **Positions are kept as pinned:** where the file records bounds, the view uses manual layout and each element carries its position and size (events and gateways keep their centre at DDN's own size); a file with no diagram interchange gets DDN's layout. Connection waypoints are not carried. Colours, fonts, label bounds, scripts and vendor extensions are reported as dropped, once for each kind. Where a file breaks a rule DDN's BPMN profile enforces, the item is repaired truthfully or left out, and the report says which.

## GraphML

`fromGraphMl(text, {graph})` converts one graph of a GraphML file (the first, or the one named by number or id). GraphML is what yEd, Gephi, NetworkX, igraph, Cytoscape and many other tools save. The XML is read by the same small tolerant reader as the BPMN converter; a DOCTYPE or entity is never loaded.

A graph becomes a general DDN diagram (`ddn@1`), as a Graphviz DOT graph does: every node a box, a directed edge a dependency arrow (source depends on target), an undirected edge a plain *associated* line, an edge's `directed` attribute and `edgedefault` read as GraphML defines them. Labels come from the `label`, `name`, `title` or `text` data key, or from yEd's label; the other data keys of a node become its data table (numbers and booleans keep their type, key defaults apply) and an edge's become its description. A node that holds a graph (a yEd group or folder) is a group, nested as in the file. **Positions are kept as pinned** where yEd's geometry is present: the view uses manual layout and each element carries its position and size (a box smaller than DDN's box needs is enlarged around its centre), and each group carries its bounds; arrowheads at either or both ends and edge labels are kept. Connection bends, colours, fonts, ports, descriptions and links are reported as dropped. Hyperedges, an edge from a node to itself and an edge that ends at a group are reported as unsupported and left out.

## draw.io

`fromDrawio(text, {diagram})` converts one page of a draw.io (diagrams.net) file (`.drawio`, `.dio`, or the XML the editor exports): the first page, or the one named by number, name or id. A page is either inline `<mxGraphModel>` XML or the compressed form draw.io writes (base64 of raw-DEFLATE of the URL-encoded XML); both produce the same result. The decompressor is written into the converter (no dependency, same code in Node and the browser) and is capped against decompression bombs. The XML is read by the same tolerant reader as the BPMN and GraphML converters; a DOCTYPE or entity is never loaded.

A page becomes a general DDN diagram (`ddn@1`), as a GraphML graph does: every shape a box, a connector with an arrowhead (`endArrow`, draw.io's default being a classic arrow) a dependency arrow (source depends on target), arrowheads at both ends two arrows, a start arrowhead only an arrow from the target to the source (reported), and no arrowheads a plain *associated* line. HTML labels are flattened to one line of text; custom properties (`<object>`, `<UserObject>`) become a data table on the box (`%name%` placeholders are filled), on a connector its description; the first connector label cell is the connector's label. A container, swimlane or `group` cell with children is a group (a region with absolute bounds, nested as in the file); a child's geometry, which draw.io gives relative to its container, is made absolute. **Positions are kept as pinned:** the view uses manual layout and each box carries its position and size; a box smaller than DDN's box needs for a label is enlarged around its centre (reported). A table (a shape with `tableRow` children) stays a table: one pinned element whose title is the table's own label and whose rows are a `data` table (the first row is the header when the table has no label and that row is bold; otherwise the columns are `column1`, `column2`, …; at most 40 rows and 12 columns); a connector that ends at a row or cell ends at the table (reported). Unlabelled boxes (spacers) show no text, not draw.io's random id. Colours, fonts, shape libraries (every shape is a plain box), pictures, bends, links and tooltips are reported as dropped; connectors that end at a group, loose ends, self-loops and duplicate ids are reported as unsupported and left out; hidden cells and layers are skipped; at most 5000 cells are converted.
