# @sbn/convert

<!--licence-->
> **Two licences. Check which one you need.**
>
> | You want to | Licence |
> | --- | --- |
> | Read, write or draw SBN with your own code, made from the [standard](https://github.com/scratchbird-software-inc/ScratchBird-Notation/tree/main/standard) | PostgreSQL License. Your program can use any licence. |
> | Use this package, or copy code from it | **GPL-2.0-or-later**. Check its conditions before you give others software that contains this code, or put it on a web page: a page sends its code to every visitor. |
>
> You do not need this package to use SBN. It is part of the pre-release reference implementation libraries; other implementations are welcome. This README is under the PostgreSQL License. This is not legal advice: if you ship closed-source software, have the GPL checked first. [Full licence map](https://github.com/scratchbird-software-inc/ScratchBird-Notation/blob/main/NOTICE.md).
<!--/licence-->

Converters from other diagram notations into SBN, and, for IDS 1.0 and event logs, from SBN back out.

**Converters are standalone.** They are not part of the viewer or the designer. They are used in three ways:
- **The converter page,** `sbn-converter.html`: a tool of its own. Paste or open a diagram, press Convert, copy or
  download the SBN, and read the report.
- **The command line,** `sbn-convert.mjs`, which needs only Node 18 or newer (Mermaid, Graphviz DOT, PlantUML, Structurizr DSL, BPMN 2.0 XML, GraphML, draw.io, IDS 1.0, event logs as CSV and XES and BCF: `mermaid`, `dot`, `plantuml`, `structurizr`, `bpmn`, `graphml`, `drawio`, `ids`, `csv-events`, `xes`, `bcf`; `--diagram N`, `--view` and `--graph` pick one part of a file, `--view discovery|conformance|performance` and `--map` choose the view and the columns of an event log; **`--to ids|csv-events|xes|bcf <file.sbnd> --out file`** (`--out` is required for `bcf`, a binary file) goes the other way and writes SBN text out as that format): `node sbn-convert.mjs mermaid diagram.mmd > diagram.sbnd`, or `node sbn-convert.mjs dot graph.gv > graph.sbnd`.
  The report goes to standard error. The format can be left out when the file ends in `.mmd`, `.mermaid`, `.gv`, `.dot`, `.puml`, `.plantuml`, `.dsl`, `.bpmn`, `.graphml`, `.drawio`, `.ids`, `.xes`, `.bcf` or `.bcfzip` (a `.csv` file must be named `csv-events`). Exit status: 0 converted, 1 nothing converted, 2 bad use (including an unknown option), 3 a file could not be read or written. `--help` and `--version` print and exit 0. `--list` shows the notations and Mermaid types.
- **As an optional pack** (`sbn-convert.js` and `convert/pack.js`) that a page can load. The designer's *File › Import
  from Mermaid…* and `SBN.fromMermaid(text)` use it when it sits beside the designer page, and say so when it does not.
  `SBN.fromMermaid` is asynchronous because it loads the pack on first use. The other converters on the same global behave the same way: `SBN.fromDot`, `SBN.fromPlantUml`, `SBN.fromStructurizr`, `SBN.fromBpmn`, `SBN.fromGraphMl` and `SBN.fromDrawio`.

This package is the code behind all three: `fromMermaid(text)` is a plain synchronous function.

- **What carries over:** meaning (boxes, lines, labels, messages, members, cardinalities).
- **What doesn't:** positions, because SBN does its own layout.
- **The report:** each conversion returns SBN text plus a report of anything that was approximated or left out,
  with the source line.

## Mermaid

`fromMermaid(text)` reads one Mermaid diagram:

| Mermaid | SBN diagram type |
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

| DOT | SBN diagram type |
|---|---|
| a plain `graph` or `digraph` | `sbn@1`: boxes and connections (a directed edge is a dependency arrow, an undirected one a plain *associated* line) |
| a `digraph` using flowchart shapes (`diamond`, `cylinder`, `parallelogram`, …) | `flow.documented@2`, written by the same code as the Mermaid flowchart converter |

- **Carried:** node names and labels (`\n`, `\N`, quoted strings joined with `+`, HTML-like labels as plain text), edge
  labels, `a -> b -> c` chains, `a -> {b c}` subgraph ends, clusters as groups, `rankdir` as the layout direction,
  `strict` merging, `dir`/`arrowhead` for arrows.
- **Reported, not carried:** colours, fonts, `rank=same`, ports, edge and node styles, and every other layout or styling
  attribute; a second graph in the same file.
- Broken input never throws: what was read before the error is kept, and the report says where it stopped.

- Other Mermaid diagram types (`architecture-beta`, `kanban`, `zenuml`, …) return empty SBN and a "not supported yet" note; nothing is guessed.
- Boundaries, styling, layout hints and other things SBN has no equivalent for are listed in the report, with their source line.
- The parsers are SBN's own; Mermaid's code is not used.
- **Where it is available:**
  - in the designer, as *File › Import › From Mermaid…*;
  - as `SBN.fromMermaid` (and the other converters on that global) in the designer editions and on the website's designer page;
  - from the package entry.

## PlantUML

`fromPlantUml(text, {diagram})` converts one diagram of a PlantUML file (the first unless `diagram` says otherwise) and reports the rest. A file with no `@start` line is one `@startuml` diagram. The kinds and the SBN type each becomes:

| PlantUML | SBN diagram type | Notes |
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
| JSON, YAML | `sbn@1` | Each object or array is a box with a table; nesting is a connection. |
| nwdiag | `network.basic@1` | Networks as buses, nodes with addresses. |
| Chen ER | `chen.basic@1`, `chen.binary@2` or `chen.nary@3` | Chosen by what the diagram uses. |
| Salt | `wireframe.ui@2` | Labels, inputs, buttons, checkboxes, radios, drop-downs, tabs; the grid layout is SBN's. |
| EBNF | `railroad.syntax@1` | One rule per production. |

Reported as unsupported, not guessed: ArchiMate, ditaa, and the other PlantUML types that have no SBN counterpart. One diagram of a file converts at a time (`--diagram N` on the command line). The preprocessor is not run: `!include`, `!if`, functions and procedures are reported; simple `!define` names are expanded; `skinparam`, themes, `hide`/`show` and sprites are reported as dropped.

## Structurizr DSL

`fromStructurizr(text, {view})` converts one view of a Structurizr DSL workspace (the first, or the one named by number or key) and reports the rest. A workspace holds a model and several views of it; each view becomes a C4 diagram, written by the same writer as the Mermaid and PlantUML C4 converters.

| Structurizr view | SBN diagram type | Notes |
|---|---|---|
| `systemContext`, `systemLandscape` | `c4.context@1` | A landscape view draws every person and system (reported as approximated). |
| `container` | `c4.container@1` | The system is the frame. |
| `component` | `c4.component@1` | The container is the frame. |
| `dynamic` | `c4.dynamic@1` | The steps listed in the view, numbered. |
| `deployment` | `c4.deployment@1` | Nested deployment nodes with the container instances they hold. |

People, software systems, containers, components, deployment environments and nodes, container and system instances, infrastructure nodes, relationships (including `this ->`), `include`/`exclude` of named elements and `*`, tags (`External`, `Existing System`, `Database`, `Queue`), `!constant` and `!identifiers hierarchical` are read. Relationships between inner elements are lifted to the nearest drawn elements, as Structurizr's implied relationships do. `styles`, themes, branding, `autoLayout`, groups and enterprises are reported as dropped; `filtered`, `custom` and `image` views, include expressions such as `->element->`, and `!include`, `!script`, `!plugin` and `!docs` are reported as unsupported.

## BPMN 2.0 XML

`fromBpmn(text, {diagram})` converts one process or collaboration of a BPMN 2.0 XML file (`.bpmn`, as Camunda, Bizagi, Signavio, bpmn.io and draw.io save it): the first, or the one named by number or id. The XML is read by a small tolerant reader with no dependencies; a DOCTYPE or entity is never loaded.

| BPMN | SBN diagram type |
|---|---|
| process, collaboration | `bpmn.process@1` |
| choreography | `bpmn.choreography@1` |
| conversation (collaboration with conversation nodes and no process) | `bpmn.conversation@1` |

Tasks (the kind is written in the description), call activities, subprocesses (transaction, ad hoc, event, collapsed) with loop, multi-instance and compensation markers, all event kinds and triggers (boundary events with interrupting or not), the six gateway types, sequence flows (default and conditional), message flows, associations, data objects and stores, annotations, groups, pools and lanes are read. **Positions are kept as pinned:** where the file records bounds, the view uses manual layout and each element carries its position and size (events and gateways keep their centre at SBN's own size); a file with no diagram interchange gets SBN's layout. Connection waypoints are not carried. Colours, fonts, label bounds, scripts and vendor extensions are reported as dropped, once for each kind. Where a file breaks a rule SBN's BPMN profile enforces, the item is repaired truthfully or left out, and the report says which.

## GraphML

`fromGraphMl(text, {graph})` converts one graph of a GraphML file (the first, or the one named by number or id). GraphML is what yEd, Gephi, NetworkX, igraph, Cytoscape and many other tools save. The XML is read by the same small tolerant reader as the BPMN converter; a DOCTYPE or entity is never loaded.

A graph becomes a general SBN diagram (`sbn@1`), as a Graphviz DOT graph does: every node a box, a directed edge a dependency arrow (source depends on target), an undirected edge a plain *associated* line, an edge's `directed` attribute and `edgedefault` read as GraphML defines them. Labels come from the `label`, `name`, `title` or `text` data key, or from yEd's label; the other data keys of a node become its data table (numbers and booleans keep their type, key defaults apply) and an edge's become its description. A node that holds a graph (a yEd group or folder) is a group, nested as in the file. **Positions are kept as pinned** where yEd's geometry is present: the view uses manual layout and each element carries its position and size (a box smaller than SBN's box needs is enlarged around its centre), and each group carries its bounds; arrowheads at either or both ends and edge labels are kept. Connection bends, colours, fonts, ports, descriptions and links are reported as dropped. Hyperedges, an edge from a node to itself and an edge that ends at a group are reported as unsupported and left out.

## draw.io

`fromDrawio(text, {diagram})` converts one page of a draw.io (diagrams.net) file (`.drawio`, `.dio`, or the XML the editor exports): the first page, or the one named by number, name or id. A page is either inline `<mxGraphModel>` XML or the compressed form draw.io writes (base64 of raw-DEFLATE of the URL-encoded XML); both produce the same result. The decompressor is written into the converter (no dependency, same code in Node and the browser) and is capped against decompression bombs. The XML is read by the same tolerant reader as the BPMN and GraphML converters; a DOCTYPE or entity is never loaded.

A page becomes a general SBN diagram (`sbn@1`), as a GraphML graph does: every shape a box, a connector with an arrowhead (`endArrow`, draw.io's default being a classic arrow) a dependency arrow (source depends on target), arrowheads at both ends two arrows, a start arrowhead only an arrow from the target to the source (reported), and no arrowheads a plain *associated* line. HTML labels are flattened to one line of text; custom properties (`<object>`, `<UserObject>`) become a data table on the box (`%name%` placeholders are filled), on a connector its description; the first connector label cell is the connector's label. A container, swimlane or `group` cell with children is a group (a region with absolute bounds, nested as in the file); a child's geometry, which draw.io gives relative to its container, is made absolute. **Positions are kept as pinned:** the view uses manual layout and each box carries its position and size; a box smaller than SBN's box needs for a label is enlarged around its centre (reported). A table (a shape with `tableRow` children) stays a table: one pinned element whose title is the table's own label and whose rows are a `data` table (the first row is the header when the table has no label and that row is bold; otherwise the columns are `column1`, `column2`, …; at most 40 rows and 12 columns); a connector that ends at a row or cell ends at the table (reported). Unlabelled boxes (spacers) show no text, not draw.io's random id. Colours, fonts, shape libraries (every shape is a plain box), pictures, bends, links and tooltips are reported as dropped; connectors that end at a group, loose ends, self-loops and duplicate ids are reported as unsupported and left out; hidden cells and layers are skipped; at most 5000 cells are converted.

## IDS 1.0

`fromIds(text)` reads a buildingSMART Information Delivery Specification 1.0 file (`.ids`, XML) into a `bim.requirements@1` view; `toIds(sbn)` writes the specifications of such a view as an IDS 1.0 file. The XML is read by the same tolerant reader as the BPMN converter; a DOCTYPE or entity is never loaded. Nothing is checked against an IFC model: SBN draws the requirements and the results somebody else supplied.

**Import.** Each `<specification>` becomes a specification block (a container with kind `spec`, its name as the title, `identifier`, `description`, and one IFC version word) holding its facets (objects with kind `facet`): the `<applicability>` facets with side `applicability`, the `<requirements>` facets with side `requirement` and their cardinality (`required` when the file says nothing). The six facet kinds map to `entity` (name, predefined type), `attribute` (name, value), `classification` (value, system), `property` (property set, name from `baseName`, value, data type), `material` (value) and `partof` (entity name, relation). The file's title becomes the view's title.
- **Value restrictions** (enumerations, patterns, ranges, lengths) are written as plain text (`one of: A, B`, `pattern: ...`, `>= 1, <= 5`, `length 3`) and reported; SBN does not interpret them. Exporting writes every value as a simple value, so a restriction does not come back (see the round trip).
- **IFC versions.** `IFC4X3_ADD2` becomes `IFC4X3`; a specification for several versions keeps the first and says so (SBN holds one).
- **Reported and not carried:** the file's copyright, version, description, author, date, purpose and milestone; a specification's `instructions`; a requirements block's description; a facet's `instructions` and `uri`; an applicability occurrence other than 1 to unbounded (SBN holds none); a predefined type inside a part-of facet.
- **Limits:** 20 specifications and 12 facets on one side of one specification (the profile's own); the rest is reported. A specification name used twice gets a number (results find a specification by its title).
- **Facet kinds the profile requires but IDS makes optional** (a classification with no value) are imported as written; a review then reports the missing parameter.

**Export.** Only what the view holds is written; the rest of IDS is filled with a fixed default or reported.
- Facets are written grouped in the order the IDS schema asks for (entity, part of, classification, attribute, property, material), so a specification's facets can come back in a different order than they were drawn.
- Applicability is written with the occurrence `minOccurs="1" maxOccurs="unbounded"`. Entity requirements carry no cardinality in IDS; an `optional` or `prohibited` one is written as required and reported. A part-of requirement can only be required or prohibited: `optional` is written as required and reported.
- A specification with no IFC version is written as `IFC4`, with no title as `Specification N`, and a view with no title is titled `Requirements`; each is reported. A parameter IDS needs and the view lacks (including a classification's system) is written empty and reported.
- Results, notes, facet labels, connectors and any field a facet type does not use are not written, and are reported with the line of the SBN text.

## Event logs: CSV and XES

`fromCsvEvents(text, {view, map, title})` and `fromXes(text, {view})` read an event log; `toCsvEvents(sbn)` and `toXes(sbn)` write the events of an event-log view. The events go into **one** view of the type asked for (`view`: `discovery`, the default, `conformance` or `performance`; the `process.discovery@1`, `process.conformance@1` and `process.performance@1` types), as objects with a case, an activity, a finish time and, when there is one, a start time. The same limits as the diagram types apply, in the order of the file: **500 events, 60 cases, 30 activities**. Every event that is cut or cannot be read is reported with its line, and a count when there are many; nothing is dropped silently.

**CSV import.** The first row is the header. The delimiter (comma, semicolon or tab) is the one the header uses most; quoting follows RFC 4180 (quotes doubled, line breaks inside quotes), a byte order mark is ignored, and the file is read as UTF-8. The columns are found by their usual names, compared ignoring capital letters and the difference between space, underscore and hyphen:
- case: `case`, `case id`, `case:concept:name`, `trace`, `trace id`, `process instance`, `instance`, `ticket`, ...
- activity: `activity`, `activity name`, `concept:name`, `event`, `event name`, `task`, `step`, `action`, ...
- finish time: `timestamp`, `time:timestamp`, `finish time`, `end time`, `end`, `complete time`, `completed`, `datetime`, `time`, `date`, ...
- start time (optional): `start time`, `start timestamp`, `start`, `begin time`, ...
- resource (optional, not carried): `resource`, `org:resource`, `user`, `actor`, `performer`, `employee`, ...

The first name found in the header wins, in the order of the lists above (the full lists are `CSV_COLUMNS` in the package). `map` (command line `--map case=Order,activity=Task,time=Done,start=Began`) names columns instead; a name that is not in the header, or a role other than `case`, `activity`, `time`, `start` and `resource`, is an error that lists the header. A `.csv` file is never recognised by its extension: the format must be named (`csv-events`).

**Times.** ISO 8601 with a `T` or a space, a date alone, seconds, fractions, `Z` or an offset, and `YYYY/MM/DD`. SBN reads every time as UTC, so an offset is converted (reported, with a count), fractions of a second are cut (reported), and a time with no zone is taken as UTC (reported). Seconds are written only when they are not zero. A date that does not exist, or any other text (`03/04/2026`, a day-first date, an epoch number), is not read: the event is cut and reported, because the order of day and month cannot be known.

**XES import.** A `<trace>` is a case (its `concept:name`; a trace with none is called `trace N`, and two traces with one name become one case, both reported), an `<event>`'s `concept:name` is the activity and its `time:timestamp` the finish time. A `lifecycle:transition` of `start` is paired with the next `complete` of the same activity in the same trace (first in, first out) and becomes the start time; no transition counts as `complete`; any other transition (`schedule`, `assign`, `suspend`, ...) and a start with no complete after it are not carried, with counts. Event classifiers other than `concept:name`, `org:resource` and all other attributes of events, traces and the log are not carried and are reported; the log's `concept:name` is the view's title.

**What a log cannot give.** An SBN event holds a case, an activity, a finish time and a start time and nothing else, so resources and other columns or attributes are reported as left out. The **conformance** view also needs a model (states and steps) that a log does not contain: the import writes the events and says so, and a review reports that there is no state until the model is written. The discovery view does not use start times; the performance view does.

**Export.** `toCsvEvents` writes `case,activity,start,timestamp` (the `start` column only when an event has one) and one row per event in the order written, times as SBN holds them (UTC, no zone mark), fields quoted when they need it, lines ended with a line feed. `toXes` writes an XES log (`xes.version="1.0"`, with the concept, time and, when used, lifecycle extensions, the globals and an `Activity` classifier on `concept:name`) with one trace for each case in the order of its first event, the events of a trace in order of time then of writing, and times as `YYYY-MM-DDTHH:MM:SS.000Z`. An event with a start time is written as a start event and a complete event. In both, events the profile would not read (no case, activity or time, a time that cannot be read, past a limit), states and steps of a model, notes and event titles are not written and are reported.
**Round trip.** CSV to SBN to CSV, and XES to SBN to XES, give the same events. What is lost is only what the reports named: resources and other columns, other transitions, notes and titles. XES keeps cases grouped; the order of events of different cases is not kept. Events of one activity that overlap within a case may be paired differently on reading back. A zero-seconds time is written without seconds.

### Open: owner decision (IDS 1.0 and event logs)

These are readings the converters had to choose; each is marked here so the owner can change it.
- **Decided by the owner, 2026-12-29: one shared reader.** Export reads SBN text with one small reader inside `@sbn/convert` (`src/sbn-read.ts`, shared by the IDS, CSV, XES and BCF exporters: views, elements in the compact form (`as role : "title"`) or the long form (`as "role"`, `members`, `selection.include`), `with` blocks, dotted or nested keys, `item` lists, `connect` counted, `//` comments), not with the language package's decoder: bundling the decoder into the pack added about 540 KB raw and 130 KB gzip and took the converter page to 257,332 gzip against its 196,608 limit. A line the small reader does not understand is reported. Tests compare it with the real decoder on the sample files of every exporter. Verify SBN with the verifier before exporting it.
- **Open: owner decision, conformance.** An event log has no model, so the conformance view gets the events only and a review reports `SBN-PCONFORMANCE-MODEL` until states and steps are written. Mining a model from the log would be discovery, a different profile.
- **Open: owner decision, resources and other attributes.** An SBN event has no field for a resource or any other column, so they are reported as left out. Writing them into the event's `note` would list every one under the picture.
- **Open: owner decision, value restrictions (IDS).** Imported as plain text (`one of: A, B`, `pattern: ...`) and exported as simple values, so a restriction does not round-trip. Recognising the imported phrases on export would restore it, at the risk of reading real text as a restriction.
- **Open: owner decision, IDS where the schema is narrower than SBN.** An entity requirement or a part-of requirement that SBN says is `optional` (and an entity requirement that is `prohibited`) is exported as required, reported. Missing parameters IDS needs (a name, a classification system) are written empty, reported; a missing IFC version is written as IFC4.
- **Open: owner decision, XES.** `xes.version="1.0"` is written (the content is the part both 1.0 and the IEEE 1849-2016 edition share); lifecycle `start` is paired with the next `complete` of the same activity; other transitions are not carried. The XES time of an event with a start is two events.
- **Open: owner decision, the JavaScript API.** The `SBN` global of the designer pages still has the seven importers only; `SBN.fromIds`, `fromCsvEvents`, `fromXes` and the exporters are not on it (the contract `.d.ts` files would change).
- **Open: owner decision, CSV details.** A `.csv` file is not recognised by its extension (the format is named). Day-first and month-first dates are not read. Times with no zone are read as UTC.
## BCF issue packages

`fromBcf(bytes)` reads a BCF 3.0 package (`.bcfzip`, a zip; BCF 2.0 and 2.1 with a note) into a `bim.issues@1` diagram, and `toBcf(sbn, {view})` writes one `bim.issues@1` view as a BCF 3.0 package (`{ bytes, report, topics }`). It is the one converter that works in both directions and takes binary input: `node sbn-convert.mjs bcf issues.bcfzip > issues.sbnd`, and `node sbn-convert.mjs --to bcf issues.sbnd --out issues.bcfzip` (the bytes go to `--out` only). The converter page opens a `.bcfzip` as bytes and offers the export as a download. Viewpoints (camera data, snapshot images), labels and descriptions are not carried on import (the report lists each, with the file names), and no viewpoint or component is written on export (marked *Open: owner decision*). The small zip reader and the STORED-only writer are `src/zip.ts` (limits: 2,000 entries, 50 MB inflated, no zip64). The full description, the mapping and the loss list are in `standard/utilities/converters.md`. BCF is on the pack, the command line and the converter page; it is **not** on the `SBN` global of the designer pages (the <!--count:formats.global:word-->seven<!--/count--> text converters are).
