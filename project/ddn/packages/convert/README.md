# @ddn/convert

Converters from other diagram notations into DDN.

**Converters are standalone.** They are not part of the viewer or the designer. They are used in three ways:
- **The converter page,** `ddn-converter.html`: a tool of its own. Paste or open a diagram, press Convert, copy or
  download the DDN, and read the report.
- **The command line,** `ddn-convert.mjs`, which needs only Node 18 or newer (Mermaid, Graphviz DOT, PlantUML, Structurizr DSL, BPMN 2.0 XML, GraphML and draw.io: `mermaid`, `dot`, `plantuml`, `structurizr`, `bpmn`, `graphml`, `drawio`; `--diagram N`, `--view` and `--graph` pick one part of a file): `node ddn-convert.mjs mermaid diagram.mmd > diagram.ddn`, or `node ddn-convert.mjs dot graph.gv > graph.ddn`.
  The report goes to standard error. The format can be left out when the file ends in `.mmd`, `.mermaid`, `.gv`, `.dot`, `.puml`, `.plantuml`, `.dsl`, `.bpmn`, `.graphml` or `.drawio`. Exit status: 0 converted, 1 nothing converted, 2 bad use (including an unknown option), 3 a file could not be read or written. `--help` and `--version` print and exit 0. `--list` shows the notations and Mermaid types.
- **As an optional pack** (`ddn-convert.js` and `convert/pack.js`) that a page can load. The designer's *File › Import
  from Mermaid…* and `DDN.fromMermaid(text)` use it when it sits beside the designer page, and say so when it does not.
  `DDN.fromMermaid` is asynchronous because it loads the pack on first use. The other six converters are on the same global with the same behaviour: `DDN.fromDot`, `DDN.fromPlantUml`, `DDN.fromStructurizr`, `DDN.fromBpmn`, `DDN.fromGraphMl` and `DDN.fromDrawio`.

This package is the code behind all three: `fromMermaid(text)` is a plain synchronous function.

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
| `mindmap` | `mindmap.basic@1` |
| `timeline` | `timeline.basic@1`, or `panels.basic@1` when the periods are free text |
| `journey` | `panels.journey@1` |
| `gantt` | `timeline.basic@1` (dates worked out from durations and `after`) |
| `gitGraph` | `git.history@1` |
| `pie`, `xychart-beta` | `chart.basic@1` |
| `sankey-beta` | `chart.sankey@1` |
| `quadrantChart` | `quadrant.chart@1` |
| `radar-beta` | `chart.radar@1` |
| `treemap-beta` | `chart.treemap@1` |
| `block-beta` | `block.grid@1` |
| `packet-beta` | `packet.layout@1` |
| `requirementDiagram` | `sysml.requirements@1` |
| `C4Context`, `C4Container`, `C4Component`, `C4Dynamic`, `C4Deployment` | `c4.context@1`, `c4.container@1`, `c4.component@1`, `c4.dynamic@1`, `c4.deployment@1` |

## Graphviz DOT

`fromDot(text)` reads one DOT graph or digraph (the first in the file):

| DOT | DDN diagram type |
|---|---|
| a plain `graph` or `digraph` | `ddn@1`: boxes and connections (a directed edge is a dependency arrow, an undirected one a plain *associated* line) |
| a `digraph` using flowchart shapes (`diamond`, `cylinder`, `parallelogram`, …) | `flow.documented@2`, written by the same code as the Mermaid flowchart converter |

- **Carried:** node names and labels (`\n`, `\N`, quoted strings joined with `+`, HTML-like labels as plain text), edge
  labels, `a -> b -> c` chains, `a -> {b c}` subgraph ends, clusters as groups, `rankdir` as the layout direction,
  `strict` merging, `dir`/`arrowhead` for arrows.
- **Reported, not carried:** colours, fonts, `rank=same`, ports, edge and node styles, and every other layout or styling
  attribute; a second graph in the same file.
- Broken input never throws: what was read before the error is kept, and the report says where it stopped.

- Other Mermaid diagram types (`architecture-beta`, `kanban`, `zenuml`, …) return empty DDN and a "not supported yet" note; nothing is guessed.
- Boundaries, styling, layout hints and other things DDN has no equivalent for are listed in the report, with their source line.
- The parsers are DDN's own; Mermaid's code is not used.
- **Where it is available:**
  - in the designer, as *File › Import › From Mermaid…*;
  - as `DDN.fromMermaid` (and the six other converters) in the designer editions and on the website's designer page;
  - from the package entry.

## PlantUML

`fromPlantUml(text, {diagram})` converts one diagram of a PlantUML file (the first unless `diagram` says otherwise) and reports the rest. A file with no `@start` line is one `@startuml` diagram. The kinds and the DDN type each becomes:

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
