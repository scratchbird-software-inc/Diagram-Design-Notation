# Review notes for the machine-drafted website text

French (`fr`), German (`de`), Spanish (`es`) and Japanese (`ja`) carry the website's page text (`content.json` in each folder: the home, features, FAQ, download, licence, projects, contact and gallery pages, the quick start, the free icons and fonts page, and the gallery's card names and descriptions). All four are **machine drafts, not reviewed by a native speaker**. The language menu already marks them as drafts. These are the points the drafting pass was unsure about; a native reviewer should look at them first.

**In every language**
- The quick start (`c.55c7642b`) and a few other texts quote the names of buttons and menu items ("New document…", "Create standalone view", "Load local font", "More → Status"). They were translated as the text reads, not looked up in the tool's own translated strings, so they may not match what the tool shows. Check them against `designer*.json` and `viewer*.json` in the same folder.
- "Download family" (`c.05131ec0`) is the name of a button on another website and was left in English.
- Gallery names and one-line descriptions (`gallery.*`) were worded by the drafting pass; domain terms (ladder logic, Petri net, value stream, QQ plot, DMN, story map, sunburst, BCG matrix…) need a reader who knows the field.
- "Convergent Data Engine" and product and format names are left as written.

**French:** "issues" is "tickets"; "workflow" is "flux de travail"; status names (Brouillon, En cours, En relecture, Accepté) and "Flottant", "Échap" are guesses; free renderings include `gallery.matrix.bcg`, `gallery.chart.sunburst`, `gallery.canvas.scorecard`, `gallery.cmmn`.

**German:** the status dot "amber" is "gelb" (may need "orange" or "bernsteinfarben"); "look(s)" is kept as a loanword (`c.42c54350`, the looks note), "Darstellungen" may suit better; gallery terms such as Kontaktplan, Petrinetz, Wertstrom, Blasencluster, Netzdiagramm, Passungsprüfung, Entscheidungslandkarte and "Story-Map" need confirming.

**Spanish:** "issues" is "Incidencias"; "Guía práctica" for "Field guide", "pata de gallo" for "crow's foot" and "Bastidor de servidores" for "Server rack" are the drafter's own choices; gallery names such as `gallery.chart.beeswarm`, `.qq`, `.topk`, `.sunburst` and `gallery.panels.journey` ("puntos de dolor") need a check.

**Japanese:** "PostgreSQL License" is left in English in `c.0e4b56c4` and `c.98c17325`; the look names (フォレスト, ナイト, スケッチ, 標準), "new rules" (新ルール) and some gallery names (スタースキーマ, ペトリネット, 原因と結果) are literal or approximate; the Weaver and sponsorship sentences (`c.a28339e5`, `c.63caf862`) keep the English wording.

**Kanban board (added with `kanban.board@1`)**
- New strings for native review in fr, de, es and ja: `gallery.kanban.board@1.name` and `.summary` (kanban is kept as a loanword; "Kanban-Tafel", "Tablero kanban", "かんばんボード" are the drafter's choices), and the changed counts `c.0f66f97c` (166 profiles), `c.50f9c095` (166 adopted profiles) and `c.5705e2f3` / `c.957b42eb` (638 test cases).

**Flow metrics (added with `flow.metrics@1`)**
- New strings for native review in fr, de, es and ja: `gallery.flow.metrics@1.name` and `.summary` ("Indicateurs de flux", "Flusskennzahlen", "Métricas de flujo", "フロー指標" are the drafter's choices), and the changed counts `c.c27b2d24` (167 bounded profiles), `c.3b3cd3b7` (167 adopted profiles) and `c.dde45ee6` / `c.0f16d266` (649 test cases). The words in the picture itself (WIP, Throughput, Average cycle time, Oldest age, Cutoff) are drawn in English by the standard and are not in the language files.

**Resource load (added with `resource.load@1`)**
- New strings for native review in fr, de, es and ja: `gallery.resource.load@1.name` and `.summary` ("Charge des ressources", "Ressourcenauslastung", "Carga de recursos", "リソース負荷" are the drafter's choices), and the changed counts `c.83528d84` (168 bounded profiles), `c.d7fe4dee` (168 adopted profiles) and `c.6be76210` / `c.5881fee1` (663 test cases).

**Dataset lineage (added with `lineage.dataset@1`)**
- New strings for native review in fr, de, es and ja: `gallery.lineage.dataset@1.name` and `.summary` ("Filiation des données", "Datenherkunft", "Linaje de datos", "データの系譜" are the drafter's choices), and the changed counts `c.ee4587d6` (169 bounded profiles), `c.1b5435f2` (169 adopted profiles) and `c.3e0564d0` / `c.8607b0e2` (676 test cases).

**Incident timeline (added with `incident.timeline@1`)**
- New strings for native review in fr, de, es and ja: `gallery.incident.timeline@1.name` and `.summary` ("Chronologie d’incident", "Vorfall-Zeitleiste", "Cronología de incidente", "インシデントのタイムライン" are the drafter's choices), and the changed counts `c.5a7988c2` (170 bounded profiles), `c.49c41a70` (170 adopted profiles) and `c.93af605e` / `c.ddaaeab0` (692 test cases).

**SIPOC table (added with `sipoc.table@1`)**
- New strings for native review in fr, de, es and ja: `gallery.sipoc.table@1.name` and `.summary` ("Tableau SIPOC", "SIPOC-Tabelle", "Tabla SIPOC", "SIPOC 表" are the drafter's choices), and the changed counts `c.a811e3ad` (171 bounded profiles), `c.eb27fa0b` (171 adopted profiles) and `c.55487271` / `c.a771400c` (706 test cases). The five column headings of the drawing (Suppliers, Inputs, Process, Outputs, Customers) are fixed English words in the picture and are not yet translated.

**PDCA cycle (added with `pdca.cycle@1`)**
- New strings for native review in fr, de, es and ja: `gallery.pdca.cycle@1.name` and `.summary` ("Cycle PDCA", "PDCA-Zyklus", "Ciclo PDCA", "PDCAサイクル" are the drafter's choices), and the changed counts `c.80559025` (172 bounded profiles), `c.be4d84a8` (172 adopted profiles) and `c.12ed8779` / `c.34af385c` (722 test cases). The words drawn inside the picture (the stage titles Plan, Do, Check, Study and Act, `met`, `not met`, `Target`, `observed`, `(lower is better)`, `None written` and `next cycle`) are fixed English words and are not yet translated.

**DMAIC project (added with `dmaic.project@1`)**
- New strings for native review in fr, de, es and ja: `gallery.dmaic.project@1.name` and `.summary` ("Projet DMAIC", "DMAIC-Projekt", "Proyecto DMAIC", "DMAICプロジェクト" are the drafter's choices), and the changed counts `c.59d314bc` (173 bounded profiles), `c.885b1391` (173 adopted profiles) and `c.118e5e1d` / `c.91c84b05` (737 test cases). The words drawn inside the picture (the phase names Define, Measure, Analyze, Improve and Control, the kind words artifact, measure, analysis, action and evidence, `passed`, `open`, `None written`, `Baseline` and `Target`) are fixed English words and are not yet translated.

**Eight disciplines report (added with `eightd.report@1`)**
- New strings for native review in fr, de, es and ja: `gallery.eightd.report@1.name` and `.summary` ("Rapport des huit disciplines", "Bericht zu den acht Disziplinen", "Informe de las ocho disciplinas", "8Dレポート" are the drafter's choices), and the changed counts `c.f9a26942` (174 bounded profiles), `c.930407fe` (174 adopted profiles) and `c.5ce6f046` / `c.dc4b8327` (753 test cases). The words drawn inside the picture (the discipline names and descriptions, the kind words member, fact, containment, cause, action, validation and prevention, `verified`, `not verified`, `Owner:`, `None written`, `of 8 disciplines done` and `causes verified`) are fixed English words and are not yet translated.

**Five whys (added with `whys.tree@1`)**
- New strings for native review in fr, de, es and ja: `gallery.whys.tree@1.name` and `.summary` ("Arbre des cinq pourquoi", "Fünf-Warum-Baum", "Árbol de los cinco porqués", "5つのなぜの木" are the drafter's choices), and the changed counts `c.b96d67ad` (175 bounded profiles), `c.9a34976c` (175 adopted profiles) and `c.574134b3` / `c.3a4bd533` (769 test cases). The words drawn inside the picture (`Deepest level`, `supported`, `rejected`, `Owner:`) are fixed English words in the drawing; this is the same open point as for the earlier types.

**A3 problem-solving sheet (added with `a3.sheet@1`)**
- New strings for native review in fr, de, es and ja: `gallery.a3.sheet@1.name` and `.summary` ("Fiche de résolution de problème A3", "A3-Problemlösungsblatt", "Hoja A3 de resolución de problemas", "A3問題解決シート" are the drafter's choices), and the changed counts `c.f4092539` (176 bounded profiles), `c.e2debb5c` (176 adopted profiles) and `c.5c7398e5` / `c.37e60fd8` (788 test cases). The words drawn inside the picture (the section names and descriptions, the kind words fact, measure, action and evidence, `Owner:`, `Due:`, `Date:`, `None written` and `actions have an owner`) are fixed English words in the drawing; this is the same open point as for the earlier types.

**Force-field analysis (added with `force.field@1`)**
- New strings for native review in fr, de, es and ja: `gallery.force.field@1.name` and `.summary` ("Analyse des champs de forces", "Kräftefeld-Analyse", "Análisis de campo de fuerzas", "力の場の分析" are the drafter's choices), and the changed counts `c.08b3ab06` (177 bounded profiles), `c.7b494087` (177 adopted profiles) and `c.071092ab` / `c.a7373d55` (806 test cases). The words drawn inside the picture (the side headings, `Change being considered`, `Goal:`, `Evidence:`, `None written`, `No change written` and the counts such as `3 forces`) are fixed English words in the drawing; this is the same open point as for the earlier types (drawn labels cannot yet be translated; no new mechanism was built).

**Interrelationship diagram (added with `irel.diagram@1`)**
- New strings for native review in fr, de, es and ja: `gallery.irel.diagram@1.name` and `.summary` ("Diagramme d’interrelations", "Wechselwirkungsdiagramm", "Diagrama de interrelaciones", "相互関係図" are the drafter's choices), and the changed counts `c.543ad0f1` (178 bounded profiles), `c.6b9c769e` (178 adopted profiles) and `c.e77e2fdb` / `c.b9a5a6b5` (820 test cases). The words drawn inside the picture (`out n`, `in m`, `n issues, m influences`) are fixed English words in the drawing; this is the same open point as for the earlier types (drawn labels cannot yet be translated; no new mechanism was built).

**Process decision program chart (added with `pdpc.chart@1`)**
- New strings for native review in fr, de, es and ja: `gallery.pdpc.chart@1.name` and `.summary` ("Diagramme de décision de programme (PDPC)", "Prozessentscheidungsplan (PDPC)", "Diagrama del programa de decisión del proceso (PDPC)", "プロセス決定計画図（PDPC）" are the drafter's choices), and the changed counts `c.5ce1784d` (179 bounded profiles), `c.c794341a` (179 adopted profiles) and `c.32dfd06c` / `c.e1bf41e5` (835 test cases). The words drawn inside the picture (`Failures listed:`, `n steps, f possible failures, c countermeasures`) are fixed English words in the drawing; drawn labels cannot yet be translated (the same open point as for the earlier types).

**Product backlog (added with `backlog.list@1`)**
- New strings for native review in fr, de, es and ja: `gallery.backlog.list@1.name` and `.summary` ("Backlog produit", "Produkt-Backlog", "Backlog del producto", "プロダクトバックログ" are the drafter's choices; the term backlog is kept in fr, de and es as is usual in teams), and the changed counts `c.60c39a6d` (180 adopted profiles), `c.708718be` (180 bounded profiles) and `c.b5b53129` / `c.c21db94f` (850 test cases). The words drawn inside the picture (`Product goal`, `Sprint goal`, `Backlog`, `Owner:`, `Evidence:`, `n items`, `No product goal written`, `No items written`) are fixed English words in the drawing; drawn labels still cannot be translated (the same open point as for the earlier types, recorded again in `rendering-backlog.md`).

**Daily progress board (added with `daily.board@1`)**
- New strings for native review in fr, de, es and ja: `gallery.daily.board@1.name` and `.summary` ("Tableau de suivi quotidien", "Tagesboard zum Sprint", "Tablero diario de progreso", "デイリー進捗ボード" are the drafter's choices), and the changed counts `c.e8ff08e6` (181 adopted profiles), `c.fe0038b0` (181 bounded profiles) and `c.91613193` / `c.48aa2fd1` (865 test cases). The words drawn inside the picture (`Sprint goal`, `Work in progress`, `Impediments`, `Updates`, `Unsorted`, `State:`, `Owner:`, `Open`, `Resolved`, `raised`, `n entries`, `No sprint goal written`, `No entries written`, the caption) are fixed English words in the drawing; drawn labels still cannot be translated (the same open point as for the earlier types, recorded again in `rendering-daily.md`).

**Sprint review sheet (added with `review.sheet@1`)**
- New strings for native review in fr, de, es and ja: `gallery.review.sheet@1.name` and `.summary` ("Fiche de revue de sprint", "Sprint-Review-Blatt", "Hoja de revisión del sprint", "スプリントレビューシート" are the drafter's choices; the terms sprint and backlog are kept as is usual in teams), and the changed counts `c.6e48a188` and `c.058f4f51` (182 profiles) and `c.4e02d121` / `c.bb456ad3` (880 test cases). The words drawn inside the picture (`Sprint goal`, `Evidence`, `Outcomes`, `Feedback`, `Proposed backlog changes`, `Unsorted`, `Source:`, `Status:`, `n entries`, `No sprint goal written`, `No entries written`, the caption) are fixed English words in the drawing; drawn labels still cannot be translated (the same open point as for the earlier types, recorded again in `rendering-review.md`).

**Retrospective board (added with `retro.board@1`)**
- New strings for native review in fr, de, es and ja: `gallery.retro.board@1.name` and `.summary` ("Tableau de rétrospective", "Retrospektive-Board", "Tablero de retrospectiva", "レトロスペクティブボード" are the drafter's choices), and the changed counts `c.4647e596` and `c.d6706c8b` (183 profiles) and `c.7bab65e4` / `c.bd0cf740` (896 test cases). The words drawn inside the picture (`Retrospective`, `Prompts`, `Contributions`, `Themes`, `Actions`, `Unsorted`, `Author:`, `Status:`, `Owner:`, `Due:`, `Follow-up:`, `n entries`, `No entries written`, the caption) are fixed English words in the drawing; drawn labels cannot yet be translated (the same open point as the earlier types).
