# Existing profile defaults

[profile-contracts.json](profile-contracts.json) carries the complete allowed palettes, endpoint contracts, rules, default overrides, applicable property IDs and schema routes. No profile is silently merged into native SBN.

| Profile | Projection | Method | Standard overrides |
|---|---|---|---|
| sbn@1 | graph | MT01 | {"entity.placeholder":{"kind":"literal","value":"<table>"},"appearance.body":{"kind":"literal","value":"title"},"appearance.columns":{"kind":"literal","value":[{"id":"field","path":"field"}]},"design.state":{"kind":"literal","value":"draft" |
| flow.basic@1 | graph | MT04 | {} |
| dfd.gane_sarson@1 | graph | MT09 | {} |
| dfd.yourdon@1 | graph | MT09 | {} |
| uml.structure@1 | graph | MT02 | {} |
| uml.structure@2 | graph | MT02 | {} |
| uml.deployment@1 | graph | MT02 | {} |
| uml.composite@1 | graph | MT02 | {} |
| uml.usecase@1 | graph | MT02 | {} |
| requirements.basic@1 | graph | MT01 | {} |
| chen.basic@1 | chen | MT03 | {} |
| matrix.raci@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"error"}} |
| matrix.crud@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"error"}} |
| matrix.relations@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"error"}} |
| panels.basic@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":1}} |
| canvas.bmc@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":10},"template.required_panel_ids":{"kind":"literal","value":["kp","ka","kr","vp","cr","ch","cs","cost","rev"]}} |
| canvas.lean@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":10},"template.required_panel_ids":{"kind":"literal","value":["problem","solution","keymetrics","uvp","unfair","channels","segments","cost","revenue"]}} |
| canvas.pest@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":4},"template.required_panel_ids":{"kind":"literal","value":["political","economic","social","technological"]}} |
| canvas.pestle@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":3},"template.required_panel_ids":{"kind":"literal","value":["political","economic","social","technological","legal","environmental"]}} |
| canvas.porter5@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":3},"template.required_panel_ids":{"kind":"literal","value":["entrants","supplier","rivalry","buyer","substitutes"]}} |
| canvas.empathy@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":3},"template.required_panel_ids":{"kind":"literal","value":["says","thinks","persona","does","feels"]}} |
| canvas.scorecard@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":1},"template.required_panel_ids":{"kind":"literal","value":["financial","customer","internal","learning"]}} |
| table.records@1 | table | MT01 | {"projection.options.missing":{"kind":"literal","value":"error"}} |
| chart.basic@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"bar"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal","v |
| chart.radar@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"radar"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal", |
| chart.funnel@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"funnel"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal" |
| timeline.basic@1 | timeline | MT01 | {"projection.options.timezone":{"kind":"literal","value":"UTC"},"projection.options.calendar":{"kind":"literal","value":"gregorian"},"calendar.fiscal_start_month":{"kind":"literal","value":1},"calendar.weekdays":{"kind":"literal","value":[1 |
| timeline.gantt@1 | timeline | MT01 | {"projection.options.timezone":{"kind":"literal","value":"UTC"},"projection.options.calendar":{"kind":"literal","value":"gregorian"},"calendar.fiscal_start_month":{"kind":"literal","value":1},"calendar.weekdays":{"kind":"literal","value":[1 |
| fishbone.basic@1 | fishbone | MT01 | {"projection.options.relation":{"kind":"literal","value":"quality.cause"}} |
| matrix.heatmap@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"error"}} |
| chart.quality@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"bar"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal","v |
| state.flat@1 | graph | MT01 | {"projection.options.analysis_budget":{"kind":"literal","value":4096}} |
| decision.rules@1 | decision | MT01 | {"projection.options.coverage":{"kind":"literal","value":"report"},"projection.options.analysis_budget":{"kind":"literal","value":4096}} |
| panels.composed@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":1}} |
| uml.usecase@2 | graph | MT02 | {} |
| uml.usecase@3 | graph | MT02 | {} |
| chen.binary@2 | chen | MT03 | {} |
| chen.nary@3 | chen | MT03 | {} |
| chebotko.conceptual@1 | chen | MT22 | {} |
| chebotko.logical@1 | graph | MT22 | {} |
| flow.documented@2 | graph | MT04 | {} |
| chart.gauge@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"gauge"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal", |
| chart.candlestick@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"candlestick"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"lit |
| chart.treemap@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"treemap"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal |
| chart.sankey@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"sankey"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal" |
| c4.context@1 | graph | MT08 | {} |
| c4.container@1 | graph | MT08 | {} |
| c4.component@1 | graph | MT08 | {} |
| org.tree@1 | graph | MT01 | {"layout.algorithm":{"kind":"literal","value":"tree"},"layout.direction":{"kind":"literal","value":"down"}} |
| wbs.tree@1 | graph | MT01 | {"layout.algorithm":{"kind":"literal","value":"tree"},"layout.direction":{"kind":"literal","value":"down"}} |
| mindmap.basic@1 | graph | MT01 | {"layout.algorithm":{"kind":"literal","value":"mindmap"}} |
| concept.map@1 | graph | MT01 | {} |
| epc.basic@1 | graph | MT12 | {} |
| matrix.bcg@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"join"}} |
| matrix.ansoff@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"join"}} |
| matrix.tows@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"join"}} |
| panels.journey@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":1}} |
| matrix.storymap@1 | matrix | MT01 | {"projection.options.duplicates":{"kind":"literal","value":"join"}} |
| erd.crowfoot@1 | graph | MT01 | {"appearance.body":{"kind":"literal","value":"title"}} |
| dimensional.star@1 | graph | MT01 | {"layout.algorithm":{"kind":"literal","value":"star"}} |
| quadrant.chart@1 | graph | MT01 | {"layout.routing":{"kind":"literal","value":"straight"}} |
| cynefin.domains@1 | graph | MT01 | {"layout.routing":{"kind":"literal","value":"straight"}} |
| packet.layout@1 | graph | MT01 | {} |
| block.grid@1 | graph | MT01 | {"layout.port_clearance":{"kind":"literal","value":12}} |
| git.history@1 | graph | MT01 | {} |
| agent.flow@1 | graph | MT01 | {} |
| event.model@1 | graph | MT01 | {} |
| railroad.syntax@1 | graph | MT01 | {} |
| kanban.board@1 | graph | MT01 | {} |
| flow.metrics@1 | graph | MT01 | {} |
| resource.load@1 | graph | MT01 | {} |
| lineage.dataset@1 | graph | MT01 | {"layout.gap":{"kind":"literal","value":200}} |
| incident.timeline@1 | graph | MT01 | {} |
| sipoc.table@1 | graph | MT01 | {} |
| pdca.cycle@1 | graph | MT01 | {} |
| dmaic.project@1 | graph | MT01 | {} |
| eightd.report@1 | graph | MT01 | {} |
| whys.tree@1 | graph | MT01 | {} |
| a3.sheet@1 | graph | MT01 | {} |
| force.field@1 | graph | MT01 | {} |
| irel.diagram@1 | graph | MT01 | {} |
| pdpc.chart@1 | graph | MT01 | {} |
| backlog.list@1 | graph | MT01 | {} |
| daily.board@1 | graph | MT01 | {} |
| review.sheet@1 | graph | MT01 | {} |
| retro.board@1 | graph | MT01 | {} |
| dod.sheet@1 | graph | MT01 | {} |
| burndown.chart@1 | graph | MT01 | {} |
| okr.tree@1 | graph | MT01 | {} |
| ost.tree@1 | graph | MT01 | {} |
| impact.map@1 | graph | MT01 | {} |
| exp.record@1 | graph | MT01 | {} |
| brain.record@1 | graph | MT01 | {} |
| affinity.record@1 | graph | MT01 | {} |
| ngt.record@1 | graph | MT01 | {} |
| mvote.record@1 | graph | MT01 | {} |
| ooo.record@1 | graph | MT01 | {} |
| check.sheet@1 | graph | MT01 | {} |
| spc.chart@1 | graph | MT01 | {} |
| qfd.house@1 | graph | MT01 | {} |
| kano.model@1 | graph | MT01 | {} |
| cohort.retention@1 | graph | MT01 | {} |
| attribution.record@1 | graph | MT01 | {} |
| spag.diagram@1 | graph | MT01 | {} |
| qplan.sheet@1 | graph | MT01 | {} |
| adr.log@1 | graph | MT01 | {} |
| tm.model@1 | graph | MT01 | {} |
| csf.profile@1 | graph | MT01 | {} |
| air.risk@1 | graph | MT01 | {} |
| cte.map@1 | graph | MT01 | {} |
| rrp.plan@1 | graph | MT01 | {} |
| pm.record@1 | graph | MT01 | {} |
| req.board@1 | graph | MT01 | {} |
| mon.board@1 | graph | MT01 | {} |
| chg.log@1 | graph | MT01 | {} |
| slr.review@1 | graph | MT01 | {} |
| sup.record@1 | graph | MT01 | {} |
| val.plan@1 | graph | MT01 | {} |
| rbac.record@1 | graph | MT01 | {} |
| runlin.record@1 | graph | MT01 | {} |
| prov.record@1 | graph | MT01 | {} |
| term.glossary@1 | graph | MT01 | {} |
| smap.map@1 | graph | MT01 | {} |
| scen.board@1 | graph | MT01 | {} |
| dd.diamond@1 | graph | MT01 | {} |
| panels.pyramid@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":1}} |
| panels.venn@1 | panels | MT01 | {"projection.options.columns":{"kind":"literal","value":1}} |
| uml.sequence@1 | sequence | MT02 | {} |
| uml.sequence@2 | sequence | MT02 | {} |
| uml.communication@1 | graph | MT02 | {} |
| uml.communication@2 | graph | MT02 | {} |
| uml.object@1 | graph | MT02 | {} |
| uml.object@2 | graph | MT02 | {} |
| state.composite@1 | graph | MT01 | {} |
| uml.statemachine@1 | graph | MT02 | {} |
| uml.activity@1 | graph | MT02 | {} |
| uml.activity@2 | graph | MT02 | {} |
| bpmn.basic@1 | graph | MT05 | {} |
| bpmn.process@1 | graph | MT05 | {} |
| bpmn.choreography@1 | graph | MT05 | {} |
| bpmn.conversation@1 | graph | MT05 | {} |
| uml.timing@1 | timing | MT02 | {} |
| uml.timing@2 | timing | MT02 | {} |
| uml.interaction_overview@1 | graph | MT02 | {} |
| uml.interaction_overview@2 | graph | MT02 | {} |
| uml.profile@1 | graph | MT02 | {} |
| cmmn.basic@1 | graph | MT06 | {} |
| cmmn.complete@1 | graph | MT06 | {} |
| sysml.bdd@1 | graph | MT10 | {} |
| sysml.ibd@1 | graph | MT10 | {} |
| sysml.parametric@1 | graph | MT10 | {} |
| archimate.basic@1 | graph | MT11 | {} |
| pert.cpm@1 | graph | MT01 | {} |
| fault.tree@1 | graph | MT01 | {"layout.direction":{"kind":"literal","value":"down"}} |
| event.tree@1 | graph | MT01 | {"layout.direction":{"kind":"literal","value":"down"}} |
| network.basic@1 | graph | MT01 | {} |
| network.rack@1 | graph | MT01 | {} |
| wireframe.ui@1 | graph | MT01 | {} |
| wireframe.ui@2 | graph | MT01 | {} |
| wireframe.flow@1 | graph | MT01 | {"layout.algorithm":"layered","layout.direction":"down"} |
| family.tree@1 | graph | MT01 | {"layout.direction":{"kind":"literal","value":"down"}} |
| chart.histogram@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"histogram"},"projection.options.x_type":{"kind":"literal","value":"number"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal |
| chart.density@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"density"},"projection.options.x_type":{"kind":"literal","value":"number"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal", |
| chart.qq@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"qq"},"projection.options.x_type":{"kind":"literal","value":"number"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal","valu |
| chart.quantiledot@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"quantiledot"},"projection.options.x_type":{"kind":"literal","value":"number"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"liter |
| chart.dotplot@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"dotplot"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal |
| chart.boxplot@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"boxplot"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal |
| chart.violin@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"violin"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal" |
| chart.beeswarm@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"beeswarm"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"litera |
| chart.topk@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"topk"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal"," |
| chart.tidytree@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"tidytree"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"litera |
| chart.radialtree@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"radialtree"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"lite |
| chart.circlepack@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"circlepack"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"lite |
| chart.sunburst@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"sunburst"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"litera |
| chart.packedbubble@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"packedbubble"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"li |
| chart.heatmap@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"heatmap"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal |
| chart.densityheatmap@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"densityheatmap"},"projection.options.x_type":{"kind":"literal","value":"number"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"li |
| chart.calendar@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"calendar"},"projection.options.x_type":{"kind":"literal","value":"date"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal"," |
| chart.parallelcoords@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"parallelcoords"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":" |
| chart.wordcloud@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"wordcloud"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"liter |
| chart.arc@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"arc"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal","v |
| chart.force@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"force"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"literal", |
| chart.edgebundle@1 | chart | MT01 | {"projection.options.mark":{"kind":"literal","value":"edgebundle"},"projection.options.x_type":{"kind":"literal","value":"category"},"projection.options.aggregate":{"kind":"literal","value":"none"},"projection.options.missing":{"kind":"lite |
| geo.choropleth@1 | geo | MT01 | {"projection.options.mark":{"kind":"literal","value":"choropleth"},"projection.options.method":{"kind":"literal","value":"mercator"},"projection.options.graticule":{"kind":"literal","value":false}} |
| geo.symbols@1 | geo | MT01 | {"projection.options.mark":{"kind":"literal","value":"symbol"},"projection.options.method":{"kind":"literal","value":"mercator"},"projection.options.graticule":{"kind":"literal","value":false}} |
| geo.outline@1 | geo | MT01 | {"projection.options.mark":{"kind":"literal","value":"outline"},"projection.options.method":{"kind":"literal","value":"mercator"},"projection.options.graticule":{"kind":"literal","value":false}} |
| sysml.requirements@1 | graph | MT10 | {} |
| sysml.bdd@2 | graph | MT10 | {} |
| sysml.ibd@2 | graph | MT10 | {} |
| sysml.parametric@2 | graph | MT10 | {} |
| sysml.package@1 | graph | MT10 | {} |
| sysml.usecase@1 | graph | MT10 | {} |
| sysml.activity@1 | graph | MT10 | {} |
| sysml.sequence@1 | sequence | MT10 | {} |
| sysml.statemachine@1 | graph | MT10 | {} |
| dmn.drd@1 | graph | MT07 | {} |
| soaml.services@1 | graph | MT19 | {"compatibility.mode":{"kind":"literal","value":"same"}} |
| uaf.strategic@1 | graph | MT20 | {} |
| uaf.operational@1 | graph | MT20 | {} |
| uaf.services@1 | graph | MT20 | {} |
| uaf.systems@1 | graph | MT20 | {} |
| uaf.personnel@1 | graph | MT20 | {} |
| uaf.resources@1 | graph | MT20 | {} |
| uaf.security@1 | graph | MT20 | {} |
| uaf.projects@1 | graph | MT20 | {} |
| uaf.standards@1 | graph | MT20 | {} |
| uaf.actualresources@1 | graph | MT20 | {} |
| uaf.dictionary@1 | graph | MT20 | {} |
| uaf.summary@1 | graph | MT20 | {} |
| flow.iso5807@1 | graph | MT04 | {} |
| c4.deployment@1 | graph | MT08 | {} |
| c4.dynamic@1 | graph | MT08 | {} |
| epc.complete@1 | graph | MT12 | {} |
| msc.basic@1 | sequence | MT18 | {} |
| idef0.basic@1 | graph | MT13 | {} |
| petri.basic@1 | graph | MT14 | {"petri.tokens":{"kind":"literal","value":0},"petri.weight":{"kind":"literal","value":1}} |
| orm.basic@1 | graph | MT15 | {} |
| vsm.basic@1 | graph | MT16 | {} |
| sdl.basic@1 | graph | MT17 | {} |
| sdl.process@1 | graph | MT17 | {} |
| fbd.basic@1 | graph | MT21 | {} |
| ladder.basic@1 | graph | MT21 | {"layout.algorithm":{"kind":"literal","value":"ladder"},"contact.form":{"kind":"literal","value":"no"},"coil.mode":{"kind":"literal","value":"normal"}} |

## Classification and derivation

Generated from `label`, `lineage` and `derivation` in [profile-contracts.json](profile-contracts.json) (item 1.15; definitions in [CONTRACT.md](CONTRACT.md#diagram-type-classification-and-derivation--2026-12-03)). *Filed under* is the classification path: method, then diagram kind. *Built on* is the `inherits` chain, nearest first; it may cross methods.

| Profile | Display name | Method | Diagram kind | Built on |
|---|---|---|---|---|
| sbn@1 | SBN / ERD | SBN (MT01) | Graph and concept map (VW01) | — |
| flow.basic@1 | Flowchart | Flowchart (MT04) | Process and flow (VW03) | — |
| dfd.gane_sarson@1 | Gane–Sarson data flow | DFD (MT09) | Process and flow (VW03) | — |
| dfd.yourdon@1 | Yourdon data flow | DFD (MT09) | Process and flow (VW03) | — |
| uml.structure@1 | Class diagram | UML (MT02) | Architecture and topology (VW04) | — |
| uml.structure@2 | Class diagram — detailed | UML (MT02) | Architecture and topology (VW04) | uml.structure@1 |
| uml.deployment@1 | Deployment diagram | UML (MT02) | Architecture and topology (VW04) | — |
| uml.composite@1 | Composite structure | UML (MT02) | Architecture and topology (VW04) | — |
| uml.usecase@1 | Use cases | UML (MT02) | Graph and concept map (VW01) | — |
| requirements.basic@1 | Requirements | SBN (MT01) | Cause, risk and assurance (VW16) | — |
| chen.basic@1 | Chen ERD | Chen (MT03) | Native ERD and separate ERD methods (VW02) | — |
| matrix.raci@1 | RACI responsibilities | SBN (MT01) | Matrix (VW06) | matrix.relations@1 |
| matrix.crud@1 | CRUD matrix | SBN (MT01) | Matrix (VW06) | matrix.relations@1 |
| matrix.relations@1 | Relationship matrix | SBN (MT01) | Matrix (VW06) | — |
| panels.basic@1 | Panels | SBN (MT01) | Board and structured canvas (VW05) | — |
| canvas.bmc@1 | Business model canvas | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| canvas.lean@1 | Lean canvas | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| canvas.pest@1 | PEST analysis | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| canvas.pestle@1 | PESTLE analysis | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| canvas.porter5@1 | Porter’s five forces | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| canvas.empathy@1 | Empathy map | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| canvas.scorecard@1 | Balanced scorecard | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| table.records@1 | Table | SBN (MT01) | Record and field table (VW07) | — |
| chart.basic@1 | Bar, line & area chart | SBN (MT01) | Statistical and business chart (VW08) | — |
| chart.radar@1 | Radar chart | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.funnel@1 | Funnel chart | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| timeline.basic@1 | Timeline | SBN (MT01) | Timeline and calendar (VW09) | — |
| timeline.gantt@1 | Timeline | SBN (MT01) | Timeline and calendar (VW09) | — |
| fishbone.basic@1 | Fishbone | SBN (MT01) | Cause, risk and assurance (VW16) | — |
| matrix.heatmap@1 | Matrix heatmap | SBN (MT01) | Matrix (VW06) | matrix.relations@1 |
| chart.quality@1 | Quality / control chart | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| state.flat@1 | State transitions | SBN (MT01) | Lifecycle and case (VW12) | — |
| decision.rules@1 | Decision table | SBN (MT01) | Decision table and rules (VW17) | — |
| panels.composed@1 | Composed dashboard | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| uml.usecase@2 | Use cases — detailed | UML (MT02) | Graph and concept map (VW01) | uml.usecase@1 |
| uml.usecase@3 | Use cases — extended | UML (MT02) | Graph and concept map (VW01) | uml.usecase@2 → uml.usecase@1 |
| chen.binary@2 | Binary relationships | Chen (MT03) | Native ERD and separate ERD methods (VW02) | chen.basic@1 |
| chen.nary@3 | N-ary relationships | Chen (MT03) | Native ERD and separate ERD methods (VW02) | chen.binary@2 → chen.basic@1 |
| chebotko.conceptual@1 | Chebotko conceptual | Chebotko (MT22) | Native ERD and separate ERD methods (VW02) | chen.binary@2 → chen.basic@1 |
| chebotko.logical@1 | Chebotko logical | Chebotko (MT22) | Native ERD and separate ERD methods (VW02) | — |
| flow.documented@2 | Documented flowchart | Flowchart (MT04) | Process and flow (VW03) | flow.basic@1 |
| chart.gauge@1 | Gauge | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.candlestick@1 | Candlestick chart | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.treemap@1 | Treemap | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.sankey@1 | Sankey diagram | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| c4.context@1 | System context | C4 (MT08) | Architecture and topology (VW04) | — |
| c4.container@1 | Containers | C4 (MT08) | Architecture and topology (VW04) | c4.context@1 |
| c4.component@1 | Components | C4 (MT08) | Architecture and topology (VW04) | c4.context@1 |
| org.tree@1 | Organization chart | SBN (MT01) | Graph and concept map (VW01) | — |
| wbs.tree@1 | Work breakdown | SBN (MT01) | Graph and concept map (VW01) | — |
| mindmap.basic@1 | Mind map | SBN (MT01) | Graph and concept map (VW01) | — |
| concept.map@1 | Concept map | SBN (MT01) | Graph and concept map (VW01) | — |
| epc.basic@1 | Event-driven process | EPC (MT12) | Process and flow (VW03) | — |
| matrix.bcg@1 | BCG portfolio matrix | SBN (MT01) | Matrix (VW06) | matrix.relations@1 |
| matrix.ansoff@1 | Ansoff growth matrix | SBN (MT01) | Matrix (VW06) | matrix.relations@1 |
| matrix.tows@1 | TOWS strategy matrix | SBN (MT01) | Matrix (VW06) | matrix.relations@1 |
| panels.journey@1 | Customer journey | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| matrix.storymap@1 | User story map | SBN (MT01) | Board and structured canvas (VW05) | matrix.relations@1 |
| erd.crowfoot@1 | Crow’s-foot ERD | SBN (MT01) | Native ERD and separate ERD methods (VW02) | — |
| panels.pyramid@1 | Pyramid | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| panels.venn@1 | Venn diagram | SBN (MT01) | Board and structured canvas (VW05) | panels.basic@1 |
| uml.sequence@1 | Sequence diagram | UML (MT02) | Interaction sequence (VW10) | — |
| uml.sequence@2 | Sequence diagram — detailed | UML (MT02) | Interaction sequence (VW10) | uml.sequence@1 |
| uml.communication@1 | Communication diagram | UML (MT02) | Interaction sequence (VW10) | — |
| uml.communication@2 | Communication diagram — detailed | UML (MT02) | Interaction sequence (VW10) | uml.communication@1 |
| uml.object@1 | Object diagram | UML (MT02) | Architecture and topology (VW04) | — |
| uml.object@2 | Object diagram — detailed | UML (MT02) | Architecture and topology (VW04) | uml.object@1 |
| state.composite@1 | Nested states | SBN (MT01) | Lifecycle and case (VW12) | — |
| uml.statemachine@1 | State machine | UML (MT02) | Lifecycle and case (VW12) | state.composite@1 |
| uml.activity@1 | Activity diagram | UML (MT02) | Process and flow (VW03) | — |
| uml.activity@2 | Activity diagram — detailed | UML (MT02) | Process and flow (VW03) | uml.activity@1 |
| bpmn.basic@1 | Collaboration | BPMN (MT05) | Process and flow (VW03) | — |
| bpmn.process@1 | Process | BPMN (MT05) | Process and flow (VW03) | bpmn.basic@1 |
| bpmn.choreography@1 | Choreography | BPMN (MT05) | Process and flow (VW03) | bpmn.process@1 → bpmn.basic@1 |
| bpmn.conversation@1 | Conversation | BPMN (MT05) | Process and flow (VW03) | — |
| uml.timing@1 | Timing diagram | UML (MT02) | Timing (VW11) | — |
| uml.timing@2 | Timing diagram — detailed | UML (MT02) | Timing (VW11) | uml.timing@1 |
| uml.interaction_overview@1 | Interaction overview | UML (MT02) | Interaction sequence (VW10) | — |
| uml.interaction_overview@2 | Interaction overview — detailed | UML (MT02) | Interaction sequence (VW10) | uml.interaction_overview@1 |
| uml.profile@1 | UML profile | UML (MT02) | Architecture and topology (VW04) | — |
| cmmn.basic@1 | Case management | CMMN (MT06) | Lifecycle and case (VW12) | — |
| cmmn.complete@1 | Case management — detailed | CMMN (MT06) | Lifecycle and case (VW12) | cmmn.basic@1 |
| sysml.bdd@1 | Block definition | SysML (MT10) | Architecture and topology (VW04) | — |
| sysml.ibd@1 | Internal blocks | SysML (MT10) | Architecture and topology (VW04) | — |
| sysml.parametric@1 | Parametric constraints | SysML (MT10) | Architecture and topology (VW04) | sysml.ibd@1 |
| archimate.basic@1 | Architecture layers | ArchiMate (MT11) | Architecture and topology (VW04) | — |
| pert.cpm@1 | PERT / critical path | SBN (MT01) | Timeline and calendar (VW09) | — |
| fault.tree@1 | Fault tree | SBN (MT01) | Cause, risk and assurance (VW16) | — |
| event.tree@1 | Event tree | SBN (MT01) | Cause, risk and assurance (VW16) | — |
| network.basic@1 | Network diagram | SBN (MT01) | Spatial layout and mockup (VW15) | — |
| network.rack@1 | Rack layout | SBN (MT01) | Spatial layout and mockup (VW15) | network.basic@1 |
| wireframe.ui@1 | Interface wireframe | SBN (MT01) | Spatial layout and mockup (VW15) | — |
| family.tree@1 | Family tree | SBN (MT01) | Graph and concept map (VW01) | — |
| chart.histogram@1 | Histogram | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.density@1 | Density plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.qq@1 | Q–Q plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.quantiledot@1 | Quantile dot plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.dotplot@1 | Dot plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.boxplot@1 | Box plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.violin@1 | Violin plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.beeswarm@1 | Beeswarm plot | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.topk@1 | Ranked values | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.tidytree@1 | Tidy tree | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.radialtree@1 | Radial tree | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.circlepack@1 | Circle packing | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.sunburst@1 | Sunburst | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.packedbubble@1 | Packed bubbles | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.heatmap@1 | Heatmap | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.densityheatmap@1 | Density heatmap | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.calendar@1 | Calendar heatmap | SBN (MT01) | Timeline and calendar (VW09) | chart.basic@1 |
| chart.parallelcoords@1 | Parallel coordinates | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.wordcloud@1 | Word cloud | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.arc@1 | Arc diagram | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.force@1 | Force-directed graph | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| chart.edgebundle@1 | Bundled edges | SBN (MT01) | Statistical and business chart (VW08) | chart.basic@1 |
| geo.choropleth@1 | Choropleth map | SBN (MT01) | Geographical (VW14) | — |
| geo.symbols@1 | Symbol map | SBN (MT01) | Geographical (VW14) | — |
| geo.outline@1 | Outline map | SBN (MT01) | Geographical (VW14) | — |
| sysml.requirements@1 | SysML requirements | SysML (MT10) | Cause, risk and assurance (VW16) | — |
| sysml.bdd@2 | Block definition — detailed | SysML (MT10) | Architecture and topology (VW04) | sysml.bdd@1 |
| sysml.ibd@2 | Internal blocks — detailed | SysML (MT10) | Architecture and topology (VW04) | sysml.ibd@1 |
| sysml.parametric@2 | Parametric constraints — detailed | SysML (MT10) | Architecture and topology (VW04) | sysml.ibd@2 → sysml.ibd@1 |
| sysml.package@1 | Package diagram | SysML (MT10) | Architecture and topology (VW04) | — |
| sysml.usecase@1 | SysML use cases | SysML (MT10) | Architecture and topology (VW04) | uml.usecase@3 → uml.usecase@2 → uml.usecase@1 |
| sysml.activity@1 | SysML activities | SysML (MT10) | Process and flow (VW03) | uml.activity@2 → uml.activity@1 |
| sysml.sequence@1 | SysML sequence | SysML (MT10) | Interaction sequence (VW10) | uml.sequence@2 → uml.sequence@1 |
| sysml.statemachine@1 | SysML state machine | SysML (MT10) | Lifecycle and case (VW12) | uml.statemachine@1 → state.composite@1 |
| dmn.drd@1 | Decision requirements | DMN (MT07) | Decision table and rules (VW17) | — |
| soaml.services@1 | Service architecture | SoaML (MT19) | Architecture and topology (VW04) | — |
| uaf.strategic@1 | Strategic architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.operational@1 | Operational architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.services@1 | Service architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.systems@1 | Systems architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.personnel@1 | Personnel architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.resources@1 | Resource architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.security@1 | Security architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.projects@1 | Project architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.standards@1 | Standards architecture | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.actualresources@1 | Actual resources | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.dictionary@1 | Architecture dictionary | UAF (MT20) | Architecture and topology (VW04) | — |
| uaf.summary@1 | Architecture summary | UAF (MT20) | Architecture and topology (VW04) | — |
| flow.iso5807@1 | ISO 5807 flowchart | Flowchart (MT04) | Process and flow (VW03) | flow.basic@1 |
| c4.deployment@1 | Deployment | C4 (MT08) | Architecture and topology (VW04) | uml.deployment@1 |
| c4.dynamic@1 | Dynamic interactions | C4 (MT08) | Interaction sequence (VW10) | uml.communication@2 → uml.communication@1 |
| epc.complete@1 | Event-driven process — detailed | EPC (MT12) | Process and flow (VW03) | epc.basic@1 |
| msc.basic@1 | Message sequence chart | MSC (MT18) | Interaction sequence (VW10) | uml.sequence@2 → uml.sequence@1 |
| idef0.basic@1 | Function model | IDEF0 (MT13) | Process and flow (VW03) | — |
| petri.basic@1 | Petri net | Petri nets (MT14) | Process and flow (VW03) | — |
| orm.basic@1 | Object-role model | ORM (MT15) | Native ERD and separate ERD methods (VW02) | — |
| vsm.basic@1 | Value stream map | Value stream (MT16) | Process and flow (VW03) | — |
| sdl.basic@1 | Specification & description | SDL (MT17) | Process and flow (VW03) | — |
| sdl.process@1 | SDL process | SDL (MT17) | Process and flow (VW03) | uml.statemachine@1 → state.composite@1 |
| fbd.basic@1 | Function block diagram | Electrical / control (MT21) | Process and flow (VW03) | — |
| ladder.basic@1 | Ladder logic | Electrical / control (MT21) | Process and flow (VW03) | — |
| wireframe.ui@2 | Interface wireframe (twelve controls) | SBN (MT01) | Spatial layout and mockup (VW15) | — |
| wireframe.flow@1 | Screen flow | SBN (MT01) | Spatial layout and mockup (VW15) | — |
| dimensional.star@1 | Dimensional model (star / snowflake) | SBN (MT01) | Native ERD and separate ERD methods (VW02) | — |
| quadrant.chart@1 | Quadrant chart | SBN (MT01) | Board and structured canvas (VW05) | — |
| cynefin.domains@1 | Cynefin framework | SBN (MT01) | Board and structured canvas (VW05) | — |
| packet.layout@1 | Packet layout | SBN (MT01) | Record and field table (VW07) | — |
| block.grid@1 | Block diagram | SBN (MT01) | Architecture and topology (VW04) | — |
| git.history@1 | Git history | SBN (MT01) | Timeline and calendar (VW09) | — |
| agent.flow@1 | Agent workflow | SBN (MT01) | Process and flow (VW03) | — |
| event.model@1 | Event model | SBN (MT01) | Timeline and calendar (VW09) | — |
| railroad.syntax@1 | Railroad diagram | SBN (MT01) | Graph and concept map (VW01) | — |
| kanban.board@1 | Kanban board | SBN (MT01) | Board and structured canvas (VW05) | — |
| flow.metrics@1 | Flow metrics | SBN (MT01) | Board and structured canvas (VW05) | — |
| resource.load@1 | Resource load | SBN (MT01) | Board and structured canvas (VW05) | — |
| lineage.dataset@1 | Dataset lineage | SBN (MT01) | Board and structured canvas (VW05) | — |
| incident.timeline@1 | Incident timeline | SBN (MT01) | Board and structured canvas (VW05) | — |
| sipoc.table@1 | SIPOC table | SBN (MT01) | Board and structured canvas (VW05) | — |
| pdca.cycle@1 | PDCA cycle | SBN (MT01) | Board and structured canvas (VW05) | — |
| dmaic.project@1 | DMAIC project | SBN (MT01) | Board and structured canvas (VW05) | — |
| eightd.report@1 | Eight disciplines report | SBN (MT01) | Board and structured canvas (VW05) | — |
| whys.tree@1 | Five whys | SBN (MT01) | Board and structured canvas (VW05) | — |
| a3.sheet@1 | A3 problem solving | SBN (MT01) | Board and structured canvas (VW05) | — |
| force.field@1 | Force-field analysis | SBN (MT01) | Board and structured canvas (VW05) | — |
| irel.diagram@1 | Interrelationship diagram | SBN (MT01) | Board and structured canvas (VW05) | — |
| pdpc.chart@1 | Process decision program chart | SBN (MT01) | Board and structured canvas (VW05) | — |
| backlog.list@1 | Product backlog | SBN (MT01) | Board and structured canvas (VW05) | — |
| daily.board@1 | Daily progress inspection | SBN (MT01) | Board and structured canvas (VW05) | — |
| review.sheet@1 | Sprint review | SBN (MT01) | Board and structured canvas (VW05) | — |
| retro.board@1 | Retrospective board | SBN (MT01) | Board and structured canvas (VW05) | — |
| dod.sheet@1 | Definition of Done sheet | SBN (MT01) | Board and structured canvas (VW05) | — |
| burndown.chart@1 | Burndown chart | SBN (MT01) | Board and structured canvas (VW05) | — |
| okr.tree@1 | OKR tree | SBN (MT01) | Board and structured canvas (VW05) | — |
| ost.tree@1 | Opportunity solution tree | SBN (MT01) | Board and structured canvas (VW05) | — |
| impact.map@1 | Impact map | SBN (MT01) | Board and structured canvas (VW05) | — |
| exp.record@1 | Experiment record | SBN (MT01) | Board and structured canvas (VW05) | — |
| brain.record@1 | Brainstorm record | SBN (MT01) | Board and structured canvas (VW05) | — |
| affinity.record@1 | Affinity grouping record | SBN (MT01) | Board and structured canvas (VW05) | — |
| ngt.record@1 | Nominal group technique record | SBN (MT01) | Board and structured canvas (VW05) | — |
| mvote.record@1 | Multivoting record | SBN (MT01) | Board and structured canvas (VW05) | — |
| ooo.record@1 | 1-2-4-All record | SBN (MT01) | Board and structured canvas (VW05) | — |
| check.sheet@1 | Check sheet | SBN (MT01) | Board and structured canvas (VW05) | — |
| spc.chart@1 | Control chart | SBN (MT01) | Board and structured canvas (VW05) | — |
| qfd.house@1 | House of quality | SBN (MT01) | Board and structured canvas (VW05) | — |
| kano.model@1 | Kano model | SBN (MT01) | Board and structured canvas (VW05) | — |
| cohort.retention@1 | Cohort retention matrix | SBN (MT01) | Board and structured canvas (VW05) | — |
| attribution.record@1 | Multi-touch attribution record | SBN (MT01) | Board and structured canvas (VW05) | — |
| spag.diagram@1 | Spaghetti diagram | SBN (MT01) | Board and structured canvas (VW05) | — |
| qplan.sheet@1 | Quality plan | SBN (MT01) | Board and structured canvas (VW05) | — |
| adr.log@1 | Architecture decision log | SBN (MT01) | Board and structured canvas (VW05) | — |
| tm.model@1 | Threat model | SBN (MT01) | Board and structured canvas (VW05) | — |
| csf.profile@1 | Cybersecurity profile | SBN (MT01) | Board and structured canvas (VW05) | — |
| air.risk@1 | AI risk assessment | SBN (MT01) | Board and structured canvas (VW05) | — |
| cte.map@1 | Control-to-evidence map | SBN (MT01) | Board and structured canvas (VW05) | — |
| rrp.plan@1 | Risk response plan | SBN (MT01) | Board and structured canvas (VW05) | — |
| pm.record@1 | Postmortem | SBN (MT01) | Board and structured canvas (VW05) | — |
| req.board@1 | Request management | SBN (MT01) | Board and structured canvas (VW05) | — |
| mon.board@1 | Monitoring snapshot | SBN (MT01) | Board and structured canvas (VW05) | — |
| chg.log@1 | Change log | SBN (MT01) | Board and structured canvas (VW05) | — |
| slr.review@1 | Service-level review | SBN (MT01) | Board and structured canvas (VW05) | — |
| sup.record@1 | Supplier collaboration | SBN (MT01) | Board and structured canvas (VW05) | — |
| val.plan@1 | Validation planning | SBN (MT01) | Board and structured canvas (VW05) | — |
| rbac.record@1 | Role-based access record | SBN (MT01) | Board and structured canvas (VW05) | — |
| runlin.record@1 | Run lineage record | SBN (MT01) | Board and structured canvas (VW05) | — |
| prov.record@1 | Provenance record | SBN (MT01) | Board and structured canvas (VW05) | — |
| term.glossary@1 | Linked glossary | SBN (MT01) | Board and structured canvas (VW05) | — |
| smap.map@1 | Strategy map | SBN (MT01) | Board and structured canvas (VW05) | — |
| scen.board@1 | Scenario board | SBN (MT01) | Board and structured canvas (VW05) | — |
| dd.diamond@1 | Double Diamond | SBN (MT01) | Board and structured canvas (VW05) | — |
