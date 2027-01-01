# Catalogue coverage

Each entry has exact element/relation/view/module mappings and effective defaults in [catalogue-contracts.json](catalogue-contracts.json). Empty overrides explicitly inherit those referenced defaults. A catalogue entry does not imply implementation or override its decision and edition. The decisions are GO, PRESERVE-SCOPE, PLANNED (a diagram or graph with rules for its use that SBN does not support yet; see the current status report on the website) and OUT-OF-SCOPE (a process that would use a diagram, which is not part of this project).

| ID | Item | Decision | Profiles | Elements / relations |
|---|---|---|---|---|
| K01 | Identity and typed relationships | GO |  | 8 / 8 |
| K02 | Spatial workareas and linked views | GO |  | 5 / 5 |
| K03 | Progressive authoring and defaults | GO |  | 7 / 5 |
| K04 | Scoped verification and acceptance | GO |  | 5 / 5 |
| K05 | Typed records and editing | GO | table.records@1, packet.layout@1 | 5 / 4 |
| K06 | Collections, annotations and workflows | GO |  | 6 / 7 |
| K07 | Time, events and measurement | GO |  | 5 / 5 |
| K08 | Deterministic calculations | GO |  | 6 / 4 |
| K09 | Text and evidence | GO |  | 4 / 4 |
| K10 | Publication composition | GO |  | 5 / 5 |
| K11 | Feeds and portable connectors | GO |  | 6 / 4 |
| K12 | Method and notation packs | GO | railroad.syntax@1 | 3 / 4 |
| K13 | Revisions and scenarios | GO |  | 5 / 6 |
| K14 | Explicit interchange adapters | GO |  | 4 / 3 |
| K15 | Optional AI assistance | GO |  | 4 / 3 |
| K16 | Bounded simulations and engine adapters | GO |  | 5 / 5 |
| K17 | Domain coordinates and geometry references | GO |  | 3 / 2 |
| S01 | Concurrent shared sessions | GO |  | 4 / 4 |
| S02 | Facilitated participation | GO |  | 6 / 5 |
| S03 | Shared access and history | GO |  | 6 / 5 |
| S04 | Server paging and background jobs | GO |  | 6 / 4 |
| S05 | Managed integrations | GO |  | 4 / 3 |
| S06 | Managed publication delivery | GO |  | 4 / 5 |
| S07 | Session communication integration | GO |  | 4 / 4 |
| O01 | Web pages | GO |  | 5 / 3 |
| O02 | Markdown | GO |  | 4 / 3 |
| O03 | JSON | GO |  | 4 / 2 |
| O04 | PDF | GO |  | 4 / 3 |
| O05 | DOCX | GO |  | 4 / 3 |
| O06 | ODT | GO |  | 4 / 3 |
| A01 | Conversational navigation | GO |  | 3 / 3 |
| A02 | Draft model discovery | GO |  | 6 / 3 |
| A03 | Design assistance | GO |  | 6 / 4 |
| A04 | Change-impact explanation | GO |  | 5 / 4 |
| A05 | Workshop assistance | GO |  | 6 / 4 |
| A06 | Documentation drafting | GO |  | 5 / 4 |
| A07 | Decision memory | GO |  | 5 / 4 |
| A08 | Scenario assistance | GO |  | 5 / 4 |
| A09 | Training/test suggestions | GO |  | 5 / 4 |
| A10 | Observation/design comparison | GO |  | 6 / 5 |
| C001 | Strategy development | OUT-OF-SCOPE |  | 3 / 2 |
| C002 | Product and service development | OUT-OF-SCOPE |  | 4 / 2 |
| C003 | Marketing and selling | OUT-OF-SCOPE |  | 3 / 2 |
| C004 | Supply-chain operations | OUT-OF-SCOPE |  | 3 / 2 |
| C005 | Service delivery | OUT-OF-SCOPE |  | 3 / 2 |
| C006 | Customer support | OUT-OF-SCOPE |  | 3 / 2 |
| C007 | Human resources | OUT-OF-SCOPE |  | 3 / 2 |
| C008 | Information technology management | OUT-OF-SCOPE |  | 3 / 2 |
| C009 | Financial operations | OUT-OF-SCOPE |  | 3 / 2 |
| C010 | Asset lifecycle | OUT-OF-SCOPE |  | 3 / 2 |
| C011 | Enterprise risk and resilience | OUT-OF-SCOPE |  | 3 / 2 |
| C012 | External relationships | OUT-OF-SCOPE |  | 3 / 2 |
| C013 | Business capability development | OUT-OF-SCOPE |  | 3 / 2 |
| C014 | Objectives and key results | GO | okr.tree@1 | 36 / 27 |
| C015 | Strategy maps | GO | smap.map@1 | 31 / 23 |
| C016 | Balanced scorecards | GO | canvas.scorecard@1 | 36 / 27 |
| C017 | Hoshin Kanri | GO | matrix.crud@1, matrix.relations@1 | 37 / 29 |
| C018 | Business Model Canvas | GO | canvas.bmc@1, canvas.lean@1 | 33 / 23 |
| C019 | Value Proposition Canvas | GO | canvas.empathy@1 | 30 / 20 |
| C020 | Portfolio maps | GO | matrix.crud@1, matrix.relations@1, matrix.bcg@1, matrix.ansoff@1, matrix.tows@1 | 36 / 25 |
| C021 | Wardley Mapping | GO |  | 31 / 20 |
| C022 | Scenario exploration | GO | scen.board@1 | 32 / 20 |
| C023 | Double Diamond | GO | dd.diamond@1 | 31 / 20 |
| C024 | Opportunity solution trees | GO | ost.tree@1 | 30 / 20 |
| C025 | Impact mapping | GO | impact.map@1 | 29 / 20 |
| C026 | Customer experience mapping | GO | panels.journey@1 | 34 / 23 |
| C027 | Service blueprinting | GO | panels.journey@1 | 37 / 27 |
| C028 | Experiment and assumption records | GO | exp.record@1 | 37 / 24 |
| C029 | Voice of customer | GO | canvas.empathy@1 | 31 / 22 |
| C030 | Brainstorming | GO | brain.record@1 | 29 / 20 |
| C031 | Affinity grouping | GO | affinity.record@1 | 28 / 21 |
| C032 | Nominal group technique | GO | ngt.record@1 | 31 / 25 |
| C033 | Multivoting | GO | mvote.record@1 | 29 / 24 |
| C034 | Decision matrices | GO | matrix.crud@1, matrix.relations@1 | 31 / 22 |
| C035 | Impact-effort comparisons | GO | quadrant.chart@1 | 32 / 23 |
| C036 | 1-2-4-All | GO | ooo.record@1 | 32 / 22 |
| C037 | EventStorming | GO | event.model@1 | 35 / 26 |
| C038 | Interrelationship diagrams | GO | irel.diagram@1 | 31 / 22 |
| C039 | Process decision program charts | GO | pdpc.chart@1 | 30 / 21 |
| C040 | Product backlog | GO | backlog.list@1 | 30 / 20 |
| C041 | Sprint planning and backlog | GO | backlog.list@1 | 34 / 23 |
| C042 | Daily progress inspection | GO | daily.board@1, burndown.chart@1 | 35 / 23 |
| C043 | Sprint review | GO | review.sheet@1 | 30 / 21 |
| C044 | Retrospectives | GO | retro.board@1 | 38 / 28 |
| C045 | Definition of Done and increment evidence | GO | dod.sheet@1 | 28 / 19 |
| C046 | Story mapping | GO | matrix.storymap@1 | 29 / 20 |
| C047 | Kanban workflow | GO | kanban.board@1 | 34 / 25 |
| C048 | Flow metrics | GO | flow.metrics@1 | 32 / 26 |
| C049 | Workflow improvement | GO | agent.flow@1 | 32 / 24 |
| C050 | Work breakdown structures | GO | wbs.tree@1 | 31 / 23 |
| C051 | Critical-path schedules | GO | pert.cpm@1 | 33 / 25 |
| C052 | Gantt and milestones | GO |  | 32 / 24 |
| C053 | RACI responsibilities | GO | matrix.raci@1, matrix.crud@1, matrix.relations@1 | 29 / 22 |
| C054 | Resource assignments | GO | resource.load@1 | 33 / 24 |
| C055 | Task dependency diagrams | GO |  | 32 / 25 |
| C056 | Plan contingencies | GO |  | 31 / 21 |
| C057 | A3 problem solving | GO | a3.sheet@1 | 37 / 25 |
| C058 | Value-stream mapping | GO |  | 35 / 27 |
| C059 | PDCA and PDSA | GO | pdca.cycle@1 | 35 / 24 |
| C060 | DMAIC | GO | dmaic.project@1 | 37 / 28 |
| C061 | Eight disciplines | GO | eightd.report@1 | 35 / 24 |
| C062 | Five whys | GO | whys.tree@1 | 27 / 19 |
| C063 | Fishbone analysis | GO | fishbone.basic@1 | 28 / 19 |
| C064 | Pareto analysis | GO | chart.quality@1 | 31 / 24 |
| C065 | Check sheets | GO | check.sheet@1 | 33 / 23 |
| C066 | Control charts | GO | spc.chart@1 | 32 / 25 |
| C067 | Quality function deployment | GO | qfd.house@1 | 31 / 23 |
| C068 | Kano model | GO | kano.model@1 | 31 / 23 |
| C069 | Force-field analysis | GO | force.field@1 | 32 / 23 |
| C070 | Spaghetti diagrams | GO | spag.diagram@1 | 35 / 27 |
| C071 | Quality plans | GO | qplan.sheet@1 | 29 / 19 |
| C072 | Flowcharts | GO | flow.basic@1, flow.documented@2, flow.iso5807@1 | 27 / 19 |
| C073 | Swimlane process views | GO |  | 26 / 20 |
| C074 | BPMN process diagrams | GO | bpmn.basic@1, bpmn.process@1 | 30 / 23 |
| C075 | BPMN collaboration and choreography | GO | bpmn.choreography@1, bpmn.conversation@1 | 33 / 25 |
| C076 | CMMN cases | GO | cmmn.basic@1, cmmn.complete@1 | 29 / 21 |
| C077 | DMN decision models | GO | decision.rules@1, dmn.drd@1 | 27 / 21 |
| C078 | SIPOC | GO | sipoc.table@1 | 29 / 22 |
| C079 | IDEF0 | GO |  | 28 / 20 |
| C080 | C4 context views | GO | c4.context@1 | 27 / 19 |
| C081 | C4 container views | GO | c4.container@1 | 28 / 20 |
| C082 | C4 component and code views | GO | c4.component@1 | 31 / 23 |
| C083 | C4 dynamic views | GO | c4.dynamic@1 | 33 / 23 |
| C084 | C4 deployment views | GO | c4.deployment@1 | 29 / 22 |
| C085 | UML modelling | GO | uml.structure@1, uml.structure@2, uml.deployment@1, uml.composite@1, uml.usecase@1, state.flat@1, uml.usecase@2, uml.usecase@3, uml.sequence@1, uml.sequence@2, uml.communication@1, uml.communication@2, uml.object@1, uml.object@2, state.composite@1, uml.statemachine@1, uml.activity@1, uml.activity@2, uml.timing@1, uml.timing@2, uml.interaction_overview@1, uml.interaction_overview@2, uml.profile@1 | 30 / 22 |
| C086 | ArchiMate modelling | PLANNED | archimate.basic@1 | 4 / 3 |
| C087 | Architecture decision records | GO | adr.log@1 | 29 / 21 |
| C088 | Entity relationship diagrams | GO | chen.basic@1, chen.binary@2, chen.nary@3, erd.crowfoot@1, orm.basic@1, dimensional.star@1 | 30 / 20 |
| C089 | Data-flow diagrams | GO | dfd.gane_sarson@1, dfd.yourdon@1 | 28 / 21 |
| C090 | Dataset lineage | GO | lineage.dataset@1 | 29 / 23 |
| C091 | Job and run lineage | GO | runlin.record@1 | 34 / 26 |
| C092 | Provenance graphs | GO | prov.record@1 | 34 / 24 |
| C093 | Concept maps | GO | mindmap.basic@1, concept.map@1 | 28 / 19 |
| C094 | Linked terminology and definitions | GO | term.glossary@1 | 28 / 19 |
| C095 | SysML modelling | PLANNED | sysml.bdd@1, sysml.ibd@1, sysml.parametric@1, sysml.requirements@1, sysml.bdd@2, sysml.ibd@2, sysml.parametric@2, sysml.package@1, sysml.usecase@1, sysml.activity@1, sysml.sequence@1, sysml.statemachine@1 | 6 / 4 |
| C096 | Requirements traceability | GO | requirements.basic@1, sysml.requirements@1 | 31 / 23 |
| C097 | Verification matrices | GO | requirements.basic@1 | 29 / 19 |
| C098 | Validation planning | GO | val.plan@1 | 30 / 19 |
| C099 | Functional and state analysis | GO | state.flat@1, state.composite@1, uml.statemachine@1 | 27 / 19 |
| C100 | Instrumentation diagrams | PLANNED |  | 3 / 2 |
| C101 | Electrical diagrams | PLANNED |  | 4 / 3 |
| C102 | FMEA and FMECA | GO | fault.tree@1, event.tree@1 | 32 / 23 |
| C103 | Bowtie analysis | GO | fault.tree@1, event.tree@1 | 29 / 19 |
| C104 | Threat modelling | GO | tm.model@1 | 28 / 21 |
| C105 | Cybersecurity current and target profiles | GO | csf.profile@1 | 32 / 24 |
| C106 | AI risk assessment | GO | air.risk@1 | 33 / 23 |
| C107 | Control-to-evidence mapping | GO | cte.map@1 | 35 / 25 |
| C108 | Risk response planning | GO | rrp.plan@1 | 32 / 25 |
| C109 | Incident response | GO | incident.timeline@1 | 36 / 27 |
| C110 | Postmortems | GO | pm.record@1 | 34 / 23 |
| C111 | Problem management | GO | cynefin.domains@1 | 37 / 26 |
| C112 | Request management | GO | req.board@1 | 36 / 26 |
| C113 | Monitoring and event management | GO | mon.board@1 | 34 / 28 |
| C114 | Change enablement | GO | chg.log@1 | 34 / 22 |
| C115 | Release and deployment coordination | GO | git.history@1 | 36 / 26 |
| C116 | Service-level and performance reviews | GO | slr.review@1 | 35 / 26 |
| C117 | Supplier collaboration | GO | sup.record@1 | 36 / 26 |
| C118 | Organisation structure | GO | org.tree@1 | 27 / 20 |
| C119 | Role and responsibility design | GO |  | 29 / 23 |
| C120 | Capability development planning | GO |  | 37 / 27 |
| C121 | Organisation change analysis | GO |  | 31 / 22 |
| C122 | Stakeholder relationship mapping | GO |  | 30 / 21 |
| C123 | Tutorials | GO |  | 30 / 21 |
| C124 | How-to guidance | GO |  | 30 / 21 |
| C125 | Reference documentation | GO |  | 29 / 20 |
| C126 | Explanations | GO |  | 29 / 20 |
| C127 | Architecture documentation | GO | block.grid@1 | 30 / 21 |
| C128 | Reusable topics and document maps | GO |  | 28 / 20 |
| C129 | Conditional publication | GO |  | 30 / 23 |
| C130 | Decision histories | GO |  | 32 / 21 |
| C131 | Concept-based learning maps | GO | mindmap.basic@1, concept.map@1 | 30 / 21 |
| C132 | Bar and grouped comparisons | GO | chart.basic@1 | 27 / 21 |
| C133 | Line and area charts | GO | chart.basic@1 | 31 / 24 |
| C134 | Scatter and bubble views | GO | chart.basic@1 | 27 / 21 |
| C135 | Histograms and density views | GO | chart.quality@1, chart.histogram@1, chart.density@1 | 27 / 21 |
| C136 | Box and violin plots | GO | chart.quality@1, chart.boxplot@1, chart.violin@1 | 27 / 21 |
| C137 | Heatmaps | GO | matrix.heatmap@1, chart.heatmap@1, chart.densityheatmap@1 | 27 / 21 |
| C138 | Treemaps and sunbursts | GO | chart.treemap@1, chart.tidytree@1, chart.radialtree@1, chart.circlepack@1, chart.sunburst@1 | 28 / 22 |
| C139 | Network and adjacency views | GO | chart.arc@1, chart.force@1, chart.edgebundle@1 | 29 / 23 |
| C140 | Geographic views | GO | geo.choropleth@1, geo.symbols@1, geo.outline@1 | 29 / 24 |
| C141 | Timelines and calendar views | GO | timeline.basic@1, timeline.gantt@1, chart.calendar@1 | 32 / 24 |
| C142 | Parallel coordinates | GO | chart.parallelcoords@1 | 27 / 21 |
| C143 | Radar and radial views | GO | chart.radar@1 | 27 / 21 |
| C144 | Sankey flows | GO | chart.sankey@1 | 28 / 22 |
| C145 | Process discovery from events | GO |  | 33 / 25 |
| C146 | Process conformance analysis | GO |  | 33 / 25 |
| C147 | Process performance analysis | GO |  | 32 / 26 |
| C148 | Causal-loop modelling | GO |  | 28 / 18 |
| C149 | Stock-and-flow modelling | GO |  | 34 / 25 |
| C150 | Scenario calculations | GO |  | 31 / 22 |
| C151 | SCOR supply-chain mapping | GO |  | 35 / 26 |
| C152 | Procurement and supplier processes | GO |  | 35 / 29 |
| C153 | Production and fulfilment | GO |  | 36 / 29 |
| C154 | Returns and circular flows | GO |  | 35 / 29 |
| C155 | BIM issue coordination | GO |  | 31 / 24 |
| C156 | BIM information requirements | GO |  | 31 / 25 |
| C157 | Emissions inventory documentation | GO |  | 36 / 26 |
| C158 | Role-based access record | GO | rbac.record@1 | 29 / 23 |
| C159 | Cohort retention matrix | GO | cohort.retention@1 | 31 / 23 |
| C160 | Multi-touch attribution record | GO | attribution.record@1 | 31 / 23 |
| BF001 | C4-style context/container/component views via c4.*@1 profiles with boundary frames | PRESERVE-SCOPE |  | 3 / 3 |
| BF002 | geometry-ordered free endpoint slots and bounded coupled side/slot refinement | PRESERVE-SCOPE |  | 7 / 4 |
| BF003 | frame_overflow expand/confine scoped-frame growth and member clamping | PRESERVE-SCOPE |  | 5 / 4 |
| BF004 | fishbone source-linked cause occurrences | PRESERVE-SCOPE |  | 2 / 2 |
| BF005 | numeric categorical and band encoded heatmaps | PRESERVE-SCOPE |  | 4 / 3 |
| BF006 | shared write_data matrix creation and atomic batch changes | PRESERVE-SCOPE | matrix.crud@1, matrix.relations@1 | 4 / 3 |
| BF007 | multiseries grouped signed/percentage stacked and layered charts | PRESERVE-SCOPE |  | 4 / 3 |
| BF008 | histogram Pareto waterfall and R7 boxplots | PRESERVE-SCOPE |  | 4 / 3 |
| BF009 | flat lifecycle and nonexecuting trace checks | PRESERVE-SCOPE |  | 4 / 3 |
| BF010 | typed unique/first/collect decision evaluation and bounded partition analysis | PRESERVE-SCOPE |  | 6 / 3 |
| BF011 | one-level child-view composition and contributor mappings | PRESERVE-SCOPE |  | 5 / 4 |
| BF012 | use-case subject/extension-point and binary weak/composite Chen profile checks | PRESERVE-SCOPE |  | 7 / 4 |
| BF013 | matched flow continuations and annotations | PRESERVE-SCOPE |  | 3 / 2 |
| BF014 | registered trusted profile catalogue with bounded semantic validation | PRESERVE-SCOPE |  | 7 / 4 |
| BF015 | shape contours and classifier compartments | PRESERVE-SCOPE |  | 5 / 4 |
| BF016 | binary scalar Chen source-linked occurrences | PRESERVE-SCOPE |  | 4 / 3 |
| BF017 | derived RACI CRUD relation matrices | PRESERVE-SCOPE | matrix.crud@1, matrix.relations@1 | 4 / 3 |
| BF018 | BCG/Ansoff/TOWS quadrant matrices via matrix.bcg@1, matrix.ansoff@1, matrix.tows@1 (declared category axes, SBN-PJ082) | PRESERVE-SCOPE |  | 4 / 3 |
| BF019 | record tables with safe bindings and explicit missing policies | PRESERVE-SCOPE |  | 4 / 3 |
| BF020 | spanning panel compositor | PRESERVE-SCOPE |  | 4 / 3 |
| BF021 | native bar line area point pie donut and UTC intervals | PRESERVE-SCOPE |  | 4 / 3 |
| BF022 | record/assignment source editors with provenance | PRESERVE-SCOPE |  | 4 / 3 |
| BF023 | Vega-Lite local-values export prototype | PRESERVE-SCOPE |  | 5 / 4 |
| BF024 | shared data/format/view references | PRESERVE-SCOPE |  | 5 / 4 |
| BF025 | grid/layered/tree/mindmap/grouped placement | PRESERVE-SCOPE |  | 4 / 3 |
| BF026 | pin-centred fit_grid/circular/radial/spanning_tree/organic placement | PRESERVE-SCOPE |  | 4 / 3 |
| BF027 | optional retained free-node positions | PRESERVE-SCOPE |  | 5 / 4 |
| BF028 | lighter dark/night registered palettes | PRESERVE-SCOPE |  | 3 / 2 |
| BF029 | single public JS runtime | PRESERVE-SCOPE |  | 5 / 3 |
| BF030 | local SBN/workspace upload and source downloads | PRESERVE-SCOPE |  | 5 / 3 |
| BF031 | full source editing with undoable guided actions | PRESERVE-SCOPE |  | 5 / 3 |
| BF032 | bounded obstacle-aware orthogonal routing | PRESERVE-SCOPE |  | 4 / 3 |
| BF033 | checked cubic Bezier and rounded connectors | PRESERVE-SCOPE |  | 4 / 3 |
| BF034 | per-relation routing overrides | PRESERVE-SCOPE |  | 4 / 3 |
| BF035 | curve-aware gap and jump decoration | PRESERVE-SCOPE |  | 4 / 3 |
| BF036 | separate parallel lanes | PRESERVE-SCOPE |  | 4 / 3 |
| BF037 | post-route quality checks | PRESERVE-SCOPE |  | 4 / 3 |
| BF038 | field rows and nested endpoints | PRESERVE-SCOPE |  | 7 / 4 |
| BF039 | typed registered metadata | PRESERVE-SCOPE |  | 6 / 4 |
| BF040 | endpoint contracts | PRESERVE-SCOPE |  | 7 / 4 |
| BF041 | domain and datatype display | PRESERVE-SCOPE |  | 7 / 4 |
| BF042 | font sizing with measured metrics | PRESERVE-SCOPE |  | 4 / 3 |
| BF043 | explicit allowlist SVG/JSON export | PRESERVE-SCOPE |  | 5 / 4 |
| BF044 | bounded declarative workflow fixtures | PRESERVE-SCOPE |  | 6 / 4 |
| BF045 | DFD interface balance contracts | PRESERVE-SCOPE |  | 6 / 4 |
| BF046 | scoped review requirements and evidence | PRESERVE-SCOPE |  | 6 / 4 |
| BF047 | content/figure/A4/Letter publication and final-size checks | PRESERVE-SCOPE |  | 4 / 3 |
| BF048 | radar/spider marks via chart.radar@1 (shared scale, categorical spokes) | PRESERVE-SCOPE |  | 4 / 3 |
| BF049 | funnel marks via chart.funnel@1 (ordered trapezoid stage bands) | PRESERVE-SCOPE |  | 4 / 3 |
| BF050 | gauge/KPI dial marks via chart.gauge@1 (semicircular 0..100 dial, optional target) | PRESERVE-SCOPE |  | 4 / 3 |
| BF051 | candlestick/OHLC marks via chart.candlestick@1 (open/high/low/close bindings) | PRESERVE-SCOPE |  | 4 / 3 |
| BF052 | treemaps via chart.treemap@1 (dotted-path hierarchy, slice-and-dice) | PRESERVE-SCOPE |  | 4 / 3 |
| BF053 | sankey flow diagrams via chart.sankey@1 (BFS depth columns, provenance ribbons) | PRESERVE-SCOPE |  | 4 / 3 |
| BF054 | organisation charts via org.tree@1 (single-root reports_to trees, top-down native layout) | PRESERVE-SCOPE |  | 2 / 2 |
| BF055 | work breakdown structures via wbs.tree@1 (analysis.decomposes trees) | PRESERVE-SCOPE |  | 4 / 3 |
| BF056 | mind maps via mindmap.basic@1 (single-root alternating branches, curved routing) | PRESERVE-SCOPE |  | 3 / 3 |
| BF057 | concept maps via concept.map@1 (mandatory explicit relation labels) | PRESERVE-SCOPE |  | 3 / 3 |
| BF058 | EPC diagrams via epc.basic@1 (hexagon events, alternating functions, and/or/xor connectors) | PRESERVE-SCOPE |  | 3 / 2 |
| BF059 | business model and lean canvas panel profiles (canvas.bmc@1, canvas.lean@1) with required-block validation | PRESERVE-SCOPE |  | 5 / 3 |
| BF060 | PEST/PESTLE and Porter five-forces canvas profiles (canvas.pest@1, canvas.pestle@1, canvas.porter5@1) | PRESERVE-SCOPE |  | 5 / 3 |
| BF061 | empathy-map and balanced-scorecard canvas profiles (canvas.empathy@1, canvas.scorecard@1) with required-panel validation | PRESERVE-SCOPE |  | 5 / 3 |
| BF062 | customer journey maps with emotion polylines via panels.journey@1 (phase grid, SBN-PJ084/PJ085) | PRESERVE-SCOPE |  | 4 / 3 |
| BF063 | user story maps via matrix.storymap@1 (release rows × backbone columns, analysis.task cells, SBN-PJ086/PJ093) | PRESERVE-SCOPE |  | 4 / 3 |
| BF064 | crow's-foot cardinality ERD profile erd.crowfoot@1 (obligatory one/zeroone/many/zeromany endpoint marks, SBN-PJ087) | PRESERVE-SCOPE |  | 4 / 3 |
| BF065 | allowlisted SQL DDL export (export format sql: CREATE TABLE/PRIMARY KEY/FOREIGN KEY, SBN-PJ088/PJ092) | PRESERVE-SCOPE |  | 5 / 4 |
| BF066 | pyramid/tier diagrams via panels.pyramid@1 (3..5 trapezoid bands, side annotations, SBN-PJ089) | PRESERVE-SCOPE |  | 4 / 3 |
| BF067 | 2/3-set venn diagrams via panels.venn@1 (x_sets membership, fixed region geometry, SBN-PJ090/PJ091) | PRESERVE-SCOPE |  | 2 / 2 |
| BF068 | sequence-style interaction diagrams via uml.sequence@1 (declaration-ordered lifelines, returns, activations) | PRESERVE-SCOPE |  | 5 / 4 |
| BF069 | communication/collaboration interaction views via uml.communication@1 (declared message numbers) | PRESERVE-SCOPE |  | 5 / 4 |
| BF070 | object/instance snapshots via uml.object@1 (classifier-checked slots) | PRESERVE-SCOPE |  | 5 / 4 |
| BF071 | hierarchical state views via state.composite@1 (composite frames, dashed regions, per-region initial check) | PRESERVE-SCOPE |  | 4 / 3 |
| BF072 | activity-style flows with swimlane partitions, fork/join bars and object nodes via uml.activity@1 | PRESERVE-SCOPE |  | 4 / 3 |
| BF073 | BPMN-style pools, typed events, gateways and cross-pool message flow via bpmn.basic@1 (profile-level, not BPMN conformance) | PRESERVE-SCOPE |  | 4 / 3 |
| BF074 | timing/state-over-time diagrams via uml.timing@1 (declared time points, plateau bands) | PRESERVE-SCOPE |  | 5 / 4 |
| BF075 | interaction overview flowcharts with view-referencing ref nodes via uml.interaction_overview@1 | PRESERVE-SCOPE |  | 5 / 4 |
| BF076 | CMMN-style case views via cmmn.basic@1 (stages, milestones, entry/exit sentries; profile-level, not CMMN conformance) | PRESERVE-SCOPE |  | 4 / 3 |
| BF077 | SysML-style block definition, internal block (ports/flows) and parametric constraint views via sysml.bdd@1/sysml.ibd@1/sysml.parametric@1 (profile-level, not SysML conformance) | PRESERVE-SCOPE |  | 5 / 4 |
| BF078 | ArchiMate-style layered architecture views via archimate.basic@1 (nine-kind vocabulary, layer-pair legality; profile-level, not ArchiMate conformance) | PRESERVE-SCOPE |  | 4 / 3 |
| BF079 | PERT/CPM critical-path views via pert.cpm@1 (computed forward/backward pass, zero-slack accent) | PRESERVE-SCOPE |  | 4 / 3 |
| BF080 | fault tree and event tree views via fault.tree@1/event.tree@1 (AND/OR gates, two-input check) | PRESERVE-SCOPE |  | 4 / 3 |
| BF081 | network/bus overviews and rack elevations via network.basic@1/network.rack@1 (original glyphs, declared attachments; routing-geometry junctions remain rejected) | PRESERVE-SCOPE |  | 5 / 4 |
| BF082 | low-fidelity UI wireframes via wireframe.ui@1 (seven-control stencil, scoped-frame nesting, orphan-control warning) | PRESERVE-SCOPE |  | 5 / 4 |
| BF083 | family tree / genealogy views via family.tree@1 (union join nodes, acyclic two-parent lineage) | PRESERVE-SCOPE |  | 5 / 4 |
| BF084 | registry-driven element defaults on every kind (kinds[].defaults; public defaults.forKind; designer creation populates them, explicit properties win; renderer never applies them) | PRESERVE-SCOPE |  | 7 / 4 |
| BF085 | ES module runtime sources with a Rollup-built distribution: five bundles × IIFE/ESM/minified formats, explicit cross-bundle module registry, tree-shakeable .mjs entry points (B1-019) | PRESERVE-SCOPE |  | 5 / 3 |
| BF086 | deterministic CSS class hooks on every rendered SVG mark (sbn-svg/node/kind/rel/verb/field/label/panel/frame/mark scheme) plus optional dist/sbn.css and component theme attribute; page CSS < script-level overrides | PRESERVE-SCOPE |  | 3 / 2 |
| BF087 | modular runtime bundles (dist/sbn-core.js parse/validate/export, sbn-graph.js, sbn-projections.js, sbn-quality.js with load-order guards and SBNEngine renderer registry; unregistered kinds throw SBN-E010 naming the providing bundle; sbn.global.js unchanged all-in-one) | PRESERVE-SCOPE |  | 5 / 3 |
| BF088 | optional geographic module sbn-geo.js (B1-025): mercator/equirectangular/albers/equalEarth projection math, GeoJSON ingestion (Polygon/MultiPolygon/Point/MultiPoint), geo.choropleth@1/geo.symbols@1/geo.outline@1 renderers with record provenance; geography ships as the separate optional assets/geo/world-110m.json asset (~96 KB Natural Earth 110m) or inline @record GeoJSON; the geo kind registers optional:true so a missing module renders a visible inline placeholder ("Map view requires sbn-geo.js") plus a coded SBN-E010 diagnostic — never silent; new codes SBN-PJ143..SBN-PJ148, SBN-PJW05; never embedded in sbn.global.js | PRESERVE-SCOPE |  | 4 / 3 |
| BF089 | data refresh API: ws.replaceData(name, records) rewrites only a named data block's record lines with the canonical authoring serializer; keyed transactional contract (B1-029): optional per-record key matches declaration ids (positional fallback is order-sensitive), transactional validation of every affected view before commit (SBN-E012 diagnostics name view/record/field on type-mismatch, removed-record-referenced, view/source-validation; nothing commits on failure), removal of view-referenced records rejected, selector-vs-explicit membership re-resolution with SBN-W015 addedRecordsNotVisible reporting, empty refresh allowed with declared empty states (empty chart plot with axes for bar/line/area/point, header-only table, empty graph canvas; filter-to-empty still fails SBN-PJ012); returns {committed, revision, added, removed, updated, diagnostics} — a strict superset of the old {revision, diagnostics}; SBN-E002 unknown/ambiguous block, SBN-E011 field-shape violations with source untouched; same-values refresh renders every view byte-identical, changed values move only data-driven marks; deterministic in (source, name, records) | PRESERVE-SCOPE |  | 4 / 3 |
| BF090 | single-file end-user viewer (notation/viewer/sbn-viewer.html, deterministic build:viewer): open/drag-drop/paste a .sbnd source, view picker from declared views, fit page/width/height/100% + step zoom with % display, font-family override, colour overrides per kind-class/relation-class/clicked object, SVG + 2× PNG export; presentation-only (source never modified), file:// safe in Chrome and Firefox (no Chrome-only APIs) | PRESERVE-SCOPE |  | 5 / 4 |
| BF091 | viewer typography + relation options (B1-011): global font family/size dropdowns through the reflow override channel, per-kind family/size dropdowns as CSS overlays on .sbn-kind-<code> text, master relation row (routing/curve tension/curve radius/crossings/endpoint ordering), per-verb routing rows, click-an-edge per-relation routing editor; render override keys relationRouting (verb-or-id keys, id wins, LIVE022/LIVE023) and curveTension/curveRadius (LIVE003) with LIVE021/LIVE020 guards; no junctions control by design (explicit junction semantics only, SBN046) | PRESERVE-SCOPE |  | 5 / 4 |
| BF092 | spacing hints: optional additive `spacing` enum (tight/normal/loose/expanded, factors 0.75/1.0/1.4/2.0) on views and format bundles (view wins; absent = normal byte-identical to historical output; bad value rejected as SBN033); scales graph-family inter-node gaps, layer/band spacing and route-label reservation margins only — fixed-grid projections ignore it by design | PRESERVE-SCOPE |  | 5 / 4 |
| BF093 | full-coverage example gallery (website/examples/gallery/, tools/build-gallery.js): one CLI-rendered SVG per installed profile (coverage map generated from basics/projections/quality examples; generator fails on an uncovered profile) plus variation sheets (12 chart marks, looks × palettes, routing × look, 11 layout algorithms, 4 spacing levels); static file://-safe index.html with no inlined runtime; permanent gate notation/tests/gallery-coverage.js | PRESERVE-SCOPE |  | 5 / 3 |
| BF094 | designer prototype chrome (B1-012): --ui-* density system with persisted Compact/Comfortable toggle (Compact default), draggable persisted splitters with clamps and double-click reset, detach/re-attach floating shelf+inspector panels with canvas reflow (session-only), bottom-sheet collapse toggles, notation-plate palette glyphs via additive runtime accessor SBNLive.glyphs.forKind, descriptive tooltips on every control, and SVG/PNG(2x)/WebP(2x) export (WebP feature-detected, renderFailure-guarded, designer-prototype.{svg,png,webp}) | PRESERVE-SCOPE |  | 5 / 4 |
| BF095 | self-contained multi-module files: a .sbnd file may hold several module "…"; sections (model/data/views/formats in one file); file-level imports precede the first module header (legacy after-first-header position kept, SBN015 elsewhere); sibling sections resolve by module-qualified id without imports; identity guards SBN013/SBN014/SBN023/SBN024 unchanged; SBNLive.io.bundle(files, entry) and CLI bundle merge a workspace into one sectioned file — original bodies minus headers, comments preserved, inter-bundle alias references canonicalized to module ids, external imports kept with SBN-W013 — deterministic and render byte-identical (proof: notation/tests/bundle.js, 75 views across basics/projections/quality) | PRESERVE-SCOPE |  | 5 / 4 |
| BF096 | designer display + panels (B1-014): presentation-only Display shelf tab (global/per-kind typography, kind/verb/object colours via CSS overlay persisted per view, relation options via the per-view override channel; never written to source); Download modal regrouped into Text (current file .sbnd, single self-contained sectioned .sbnd of the whole workspace via SBNLive.io.bundle, ZIP of all sources) and Image (SVG/PNG/WebP unchanged); floating panels resizable (resize:both, 220x160 min, grip, session-only); shelf/inspector pop out into a separate OS window via window.open+adoptNode with copied stylesheets (panelRoot live element references keep every panel path working across documents) and re-dock on child close (proof: designer/tests/b1-014-display-and-popout.js) | PRESERVE-SCOPE |  | 5 / 4 |
| BF097 | deployable static website (B1-017): website/ is a self-contained static root (no ../ escapes; works from file:// and any static host) holding the moved examples/ and docs/ corpora, a redesigned homepage with inlined-runtime live render, and generated mirrors of the viewer/designer/studio standalone tools, the 130-SVG gallery, the notation plates, and the dist bundles; zero-dependency generator website/build-site.mjs renders all Markdown docs/standard/governance chapters to shell-wrapped HTML deterministically; permanent gates tests/website-links.js (link integrity, no escapes, no absolute local paths) and the committed-output freshness byte-compare, both in the root npm test chain | PRESERVE-SCOPE |  | 5 / 4 |
| BF098 | optional sbn-iso module (B1-034): axonometric 30° isometric depth — iso:true/depth on graph and chart views, chart extrusions (bar/pie/donut/area/treemap), iso graph prisms with flat-computed routes projected onto the ground plane, per-element depth and depth:@data.record.field binding, refresh-driven SMIL depth transitions, visible placeholder + SBN-E010 when the bundle is absent | PRESERVE-SCOPE |  | 4 / 3 |
| BF099 | iso on multi-series quality charts (B1-036): series:/arrangement: bar/area views (chart.quality@1) extrude through the quality renderer — one column per series point / one ribbon per series, each series on its own depth plane (no z-fighting), total painter's order via SBNIso.paintOrder; unsupported layer marks and quality transforms (histogram/pareto/waterfall/boxplot) warn SBN-ISOW01 and render flat, never silent | PRESERVE-SCOPE |  | 4 / 3 |
| BF100 | Native structural, platform and infrastructure vocabulary | PRESERVE-SCOPE | sbn@1 | 12 / 11 |
| BF101 | Composable name/type/table/notes sections and SBNN external content | PRESERVE-SCOPE |  | 5 / 4 |
| BF102 | Supplied trace replay (SBN run records) and distinct presentation-only animation (SBNA) | PRESERVE-SCOPE |  | 4 / 4 |
| BF103 | Bounded declarative EM2 DAG and decision-table evaluations | PRESERVE-SCOPE |  | 6 / 4 |
| BF104 | EM1/EM3/EM4/EM9 demonstrator fixtures | PRESERVE-SCOPE |  | 5 / 3 |
| BF105 | EM5 delegated evaluation envelope/schema contract only | PRESERVE-SCOPE |  | 4 / 3 |
| BF106 | Existing bounded SoaML and UAF role/profile packs | PRESERVE-SCOPE | soaml.services@1, uaf.strategic@1, uaf.operational@1, uaf.services@1, uaf.systems@1, uaf.personnel@1, uaf.resources@1, uaf.security@1, uaf.projects@1, uaf.standards@1, uaf.actualresources@1, uaf.dictionary@1, uaf.summary@1 | 7 / 5 |
| BF107 | Existing EPC, MSC, IDEF0, Petri, ORM, VSM, SDL, FBD and ladder packs | PRESERVE-SCOPE | flow.basic@1, chen.basic@1, chen.binary@2, chen.nary@3, flow.documented@2, epc.basic@1, erd.crowfoot@1, flow.iso5807@1, epc.complete@1, msc.basic@1, idef0.basic@1, petri.basic@1, orm.basic@1, vsm.basic@1, sdl.basic@1, sdl.process@1, fbd.basic@1, ladder.basic@1 | 8 / 7 |
| BF108 | Additional existing chart, canvas, panel and matrix profiles | PRESERVE-SCOPE | panels.basic@1, canvas.pest@1, canvas.pestle@1, canvas.porter5@1, chart.funnel@1, panels.composed@1, chart.gauge@1, chart.candlestick@1, chart.treemap@1, matrix.bcg@1, matrix.ansoff@1, matrix.tows@1, panels.pyramid@1, panels.venn@1, chart.qq@1, chart.quantiledot@1, chart.dotplot@1, chart.beeswarm@1, chart.topk@1, chart.tidytree@1, chart.radialtree@1, chart.circlepack@1, chart.sunburst@1, chart.packedbubble@1, chart.wordcloud@1 | 5 / 3 |
| BF109 | Existing network/rack, wireframe and genealogy profiles | PRESERVE-SCOPE | network.basic@1, network.rack@1, wireframe.ui@1, wireframe.ui@2, wireframe.flow@1, family.tree@1 | 5 / 4 |
| BF110 | Type-scoped runtime vocabulary, markings, themes and patent-figure presentation | PRESERVE-SCOPE |  | 4 / 4 |
| BF111 | Facets, endpoint marks, data metadata and extension contracts | PRESERVE-SCOPE |  | 6 / 5 |
