# Converters

Converters turn a diagram written in another notation into SBN text; for IDS 1.0, event logs and BCF issue packages they also write SBN back out. They are **tools of their own**, separate from the
viewer and the designer. SBN describes diagrams, so only diagram notations are converted. Converting SQL, schemas or
other metadata is the job of the program that uses SBN.

## What carries over

- **Meaning:** boxes, lines, labels, messages, members, cardinalities, schedules and values.
- **Not positions:** SBN lays a diagram out itself, the same way every time.
- **The report:** every conversion returns SBN text and a report. Each entry says what was **approximated** (SBN has
  an equivalent that is not identical), **dropped** (SBN has nothing to carry it, such as styling) or is **not
  supported** (it cannot be converted), with the source line. A converter never guesses: if the source says something
  SBN cannot, the report says so.
- **A valid result:** converted SBN passes the verifier at its structural, semantic and review levels without
  errors. The review level may add warnings that SBN's own rules ask for.

## Ways to use them

| Way | Notes |
|---|---|
| **The converter page** `sbn-converter.html` | One self-contained page with the converters inside, and its own size budget. Nothing is uploaded. Its text is translated like the other tools. Its **Export** section turns pasted SBN text into an IDS 1.0, CSV, XES or BCF file and downloads it (BCF is a zip file: it is opened and written as bytes). |
| **The command line** `sbn-convert.mjs` | Needs only Node. `node sbn-convert.mjs mermaid|dot|plantuml|structurizr|bpmn|graphml|drawio|ids|csv-events|xes|bcf <file> > out.sbnd`; `-` reads standard input; `--out file` writes a file; `--quiet` silences the report; `--list` lists the diagram types. **Export:** `node sbn-convert.mjs --to ids|csv-events|xes|bcf <file.sbnd | -> --out file` writes SBN text out as an IDS 1.0 file, an event-log CSV, an XES file or a BCF 3.0 package (text formats go to standard output when `--out` is not given; `bcf` is binary, so `--out` is required and `--view N|id|name` picks the view). For event logs `--view discovery|conformance|performance` chooses the diagram type and `--map case=COLUMN,activity=COLUMN,time=COLUMN,start=COLUMN,resource=COLUMN` names CSV columns. The report goes to standard error. Exit status 0: converted or exported; 1: nothing converted or exported; 2: bad use; 3: a file could not be read or written. |
| **An optional pack** `sbn-convert.js` + `convert/pack.js` | A tiny loader and one script with the converters, beside a tool page, like the optional fonts and languages. A page loads it on first use. |
| **The designer** | *File › Import from Mermaid…* converts through the pack and opens the result as a new document, with the report beside it. Without the pack beside the page it says the pack was not found and converts nothing. |
| **The browser API** | `SBN.fromMermaid(text)` in the designer pages returns a promise of the result, because it loads the pack. |
| **The package** | `@sbn/convert` exports `fromMermaid(text)` as a plain synchronous function, and for the formats that go both ways `toIds(sbn)`, `toCsvEvents(sbn)` and `toXes(sbn)`, which return `{ text, format, profile?, report }` (`report` lines are lines of the SBN text). |

## Result

```
{ sbn: string,            // SBN text; empty when nothing could be converted
  diagram: string,        // the source diagram type, for example "gantt"
  profile?: string,       // the SBN diagram type chosen, for example "timeline.basic@1"
  report: [{ line: number, kind: 'approximated' | 'dropped' | 'unsupported', message: string }] }
```

## Mermaid

Twenty Mermaid diagram types are converted. The table of Mermaid types and the SBN diagram types they become is in the
[`@sbn/convert` README](../../project/sbn/packages/convert/README.md) and on the website's "Coming from Mermaid?" page.
Mermaid types with no SBN counterpart (`architecture-beta`, `kanban`, `zenuml`, …) are reported as not supported. The
parsers are SBN's own; no Mermaid code is used.

## Graphviz DOT

`fromDot(text)` reads the first graph in a DOT file. A plain graph or digraph becomes a generic SBN diagram (`sbn@1`):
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
## BCF issue packages (import and export)

BCF (the buildingSMART BIM Collaboration Format) is how BIM tools pass issues to one another: one `.bcfzip` file, a zip with `bcf.version`, `project.bcfp` and a folder for each topic that holds `markup.bcf` (and optionally viewpoint files and snapshot images). It is the only converter that works **both ways** and the only one whose file is **binary**. Both directions use `bim.issues@1` (its rules are in `standard/codex/BIM-ISSUES-RULES.md`) and nothing else is added to that type.

`fromBcf(bytes)` takes the bytes of the package (a `Uint8Array`) and returns the usual result (`diagram` is `bcf`, `profile` is `bim.issues@1`). `toBcf(sbn, {view})` takes SBN text and returns `{ bytes, report, topics }`: the package as bytes (empty when nothing could be written), the report, and the number of topics written. `view` picks one `bim.issues@1` view by number, id or name (the first by default); a package is one project. Neither function throws.

**The zip.** A small reader and writer live in the converter (`src/zip.ts`). The reader reads stored and DEFLATE entries (the draw.io inflater), checks every size and CRC-32, and refuses, with a message, zip64, encrypted entries, other compression methods, paths that climb out (`..`, a leading `/`, a backslash), repeated names, more than 2,000 entries and more than 50 MB once inflated (checked against the directory before anything is inflated). The writer writes stored (not compressed) entries with a fixed time stamp, so the same SBN always gives the same bytes.

### Import

| BCF 3.0 | SBN (`bim.issues@1`) |
|---|---|
| `Topic` (`Guid`, `TopicType`, `TopicStatus`, `Title`, `Priority`, `AssignedTo`, `DueDate`, `CreationAuthor`, `CreationDate`) | a topic: the `container`; the Guid is its element name; `topic_type`, `status`, `priority`, `assigned_to`, `due`, `creator`, `created` |
| `Comment` (`Date`, `Author`, `Comment`) | a comment (the text is the title; `author`, `at`) |
| `Components/Selection/Component` of a viewpoint file | a referenced component, named by its IFC GUID (BCF has no component name) |
| `ViewPoint` with a `Snapshot` | a viewpoint item with the snapshot file name (the image is not read) |
| `DocumentReference` (`Url`, or `DocumentGuid` looked up in `documents.xml`) | an attachment, marked `supported no` with a fixed reason: the file is not read |
| the name in `project.bcfp` | the title of the view |

- **Times.** BCF times carry a zone; SBN times have none. A time with an offset is converted to UTC and written without the zone, a time ending in `Z` is written as it is, fractions of a second are dropped, seconds are written only when not zero, and a time of exactly 00:00 is written as a date alone. The first two are reported.
- **Left out and reported, with the file and line and the file names:** snapshot images, camera data, component visibility and colouring, viewpoint lines, clipping planes and bitmaps, labels, descriptions, stages, indexes, reference links, related topics, BIM snippets, the IFC files named in the header, modified dates and authors, server-assigned ids, comments with no text (BCF uses them only to attach a viewpoint), viewpoints with no snapshot, selected components with no valid IFC GUID, and every other file in the package.
- **Text** over several lines is joined into one line (an SBN title is one line); a topic with no title, status, creator or created time is written as it is and the verifier says so.
- **BCF 2.0 and 2.1** are read as far as they match (comments and viewpoints next to the topic, document references inside the topic, selected components marked `Selected`), with a note. Any other version is refused.
- The XML is read by the same tolerant reader as BPMN: a DOCTYPE or entity is never loaded and broken XML never throws.

### Export

`toBcf` writes BCF 3.0: `bcf.version` (`<Version VersionId="3.0"/>`), `project.bcfp` (the view's title as the project name) and a `<guid>/markup.bcf` for each topic, with its title, priority, creation date and author, due date, assignee, document references and comments, in the order the BCF 3.0 schema gives.

- **No viewpoints are written.** A BCF viewpoint needs camera data SBN does not hold, so viewpoint items and referenced components (which BCF keeps inside viewpoints) are not written; the report counts them. *Open: owner decision.*
- **Attachments** are written as document references whose `Url` is the file name (not a URL); the `supported` word and the reason are not carried.
- **GUIDs.** SBN holds none. An element whose name is a GUID keeps it (so an imported package keeps its identities); every other topic, comment and attachment gets a GUID worked out from its name and text. It is deterministic and shaped like a version 4 UUID, not random.
- **Times** are written as UTC with a trailing `Z`; a date alone is midnight. *Open: owner decision.*
- **What BCF requires and SBN may lack** is filled and reported: an empty `TopicType` or `TopicStatus`, an empty `CreationAuthor` or `Author`, and the date `1970-01-01T00:00:00Z` for a missing created time. The problems the verifier would report in the SBN are listed too.
- **Not written:** labels, descriptions, stages and modified dates (SBN holds none) and `extensions.xml`.

### Round trip

Importing a package, exporting it and importing it again keeps the topics, their words and times, the comments and their GUIDs. It loses the viewpoints and components (not written), and an attachment is written as a document reference only, so it comes back marked `supported no` with the fixed reason, whatever it was marked before; anything the import left out stays out. A time at exactly 00:00 is a date alone after the first import. The result of the second import exports to the identical package.

### How export reads SBN

Export reads SBN text with the **one shared reader** (`src/sbn-read.ts`, the same one the IDS, CSV and XES exporters use), not the language decoder: the decoder bundles to 519,116 bytes (124,367 gzip), more than the whole converter pack (about 108,000 gzip), and would break the converter page's size budget. The reader reads only the indentation tree: the compact `element "name" as role : "title"` form with nested elements and `with` properties (dotted or nested), and the long `element "name" as "role"` form with `members` and `selection.include`. It reports lines it does not read. Tests compare it with the real decoder on every `bim.issues@1`, IDS and event-log example and conformance file. **Decided by the owner, 2026-12-29: one shared reader.**
