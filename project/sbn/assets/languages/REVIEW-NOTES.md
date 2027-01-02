# Review notes for the machine-drafted texts

## Translations of 2027-01-01: what a native reviewer should look at first

Each language was made by machine, whole, from the English of that day, and then read through once by the same machine translator, every text beside its English. **No native speaker has read any of them.** A program checked the placeholders, the markup, the plural forms, that no text is missing and that labels which stand in a picture beside the text are quoted in English. Nothing checked the style, or whether a long text fits its button in every window size. Below are the texts and terms each translator was least sure of.

**In every language**
- "Appearance" has two meanings: one occurrence of an element in a view (`*.scope.appearance`, `designer.status.noAppearance` and others), and how it looks. The two have different words on purpose.
- `viewer.analysis.match` runs a decision table, `.null` means "the value is empty" and `.supply` means "give a value".
- `{outcome}` (`shell.status.verification`, `shell.report.eligible`) and the kind of diagram in `converter.status.converted` and `shell.mermaid.converted` are filled in by the program with an English word. This is a known issue in the status report.
- "Viewer", "verifier", "float", "fit" and "field guide" have no settled word in most languages.
- Names of diagram types use the established term of the field. Someone who knows the field should confirm them.

**Czech (`cs`):** „prohlížečka“ (viewer) is close to „prohlížeč“ (web browser); „ověřovač“; „výskyt“ for one occurrence; „upevnění“ for paper attachments; „vraní noha“; `gallery.pdpc.chart`, `gallery.chart.edgebundle`, `.beeswarm`, `.circlepack`; „v posouzení“ for "in review".

**German (`de`):** „Prüfer“ can also be a person; „In Review“ and „Dataset“ stay in English; „Farbschema“ for "theme"; „Vorkommen“ for one occurrence; „Praxisleitfaden“, „Glanzstücke“ (showcase), „Look“; „laut Autorenangabe“; the SysML and DMN names, „Fehlersammelkarte“ and „Kontaktplan“; key names stay "Ctrl" and "Shift".

**Spanish (`es`):** «Guía práctica»; «Reorganizar» (reflow); «Desacoplar» (float); «aparición» and «apariencia» are close; «Explorador» (navigator); «FODA (SWOT)», in Spain DAFO; «proyección solar» (sunburst); «multitáctil»; «compilación de ensayo» (staging build).

**French (`fr`):** « plan de travail » (workarea); « Explorateur »; « Concepteur » can also be a person; « en préversion »; « Standard » for SBN and « norme » for other standards; « Tableau de bord prospectif »; « patte d’oie »; « En révision ».

**Hindi (`hi`):** “उपस्थिति” (one occurrence) can also mean attendance; “प्री-रिलीज़ संदर्भ कार्यान्वयन”; “जाँच संदेश” (diagnostics); “व्यावहारिक गाइड”; the View menu is “देखें” but a view is “व्यू”; “कार्यक्षेत्र”; “चेबोत्को”; “पाँच क्यों ट्री”; “सीमित पूर्णांक”.

**Indonesian (`id`):** “bawaan” stands for both "native" and "default"; “kemunculan” for one occurrence; “mendekati aslinya” (approximated); “Cocokkan masukan”; “Tambatkan” and “Apungkan” (dock and float); “Panduan lapangan”; “kisi”, “inspektur”, “verifikator”; "Field" stays in English.

**Italian (`it`):** «Mini-viste quando sono piccole»; «Aggancia» and «Sganciato»; «Diagramma di interazione generale»; «Derivazione di un dataset»; «zampa di gallina»; «Più di 200 profili ben delimitati»; «Mettiamoci in contatto.».

**Japanese (`ja`):** 表示箇所 (one occurrence); 付属品 (paper attachments); ちょうど 1 and 多 (line ends); 仕様上の取り決め (contract); ネイティブ版; クネビンフレームワーク; フローティング in `c.f6a333b6`.

**Korean (`ko`):** 이 자리의 요소 (one occurrence); 타당성 확인 계획; 행렬 and 매트릭스 are both used; 입력으로 규칙 찾기; 설명 in the tagline; 균형 성과표; 재배치 (reflow); 좁게 and 넉넉하게.

**Punjabi (`pa`):** ਇਹ ਮੌਜੂਦਗੀ (one occurrence), to be looked at first; ਅਣਕੀਤਾ ਕਰੋ (undo); ਵਿਰਾਸਤ ਵਿੱਚ ਲਓ (inherit); ਜਾਂਚ-ਸੁਨੇਹੇ (diagnostics); ਪ੍ਰੀ-ਰਿਲੀਜ਼ ਹਵਾਲਾ ਇੰਪਲੀਮੈਂਟੇਸ਼ਨ; ਲੁੱਕ and ਦਿੱਖ; ਅਰਥ ਵਾਲੀ ਰੂਪ-ਰੇਖਾ; people's names are in Gurmukhi.

**Polish (`pl`):** „czytnik” (viewer); „ustawienie wstępne” is long on buttons; „wystąpienie”; „mocowania”; „kurza stopka”; „przedpremierowa implementacja referencyjna”; „metoda diagramowania”; „Ułóż ponownie”; „Stan projektu” could be read as project status; `gallery.chart.sunburst`, `gallery.uml.timing`, `gallery.pdpc.chart`.

**Brazilian Portuguese (`pt-BR`):** SBN is feminine throughout; “versão de homologação” (staging build); “Desencaixar” (float); “Enquadrar” (fit); “explosão solar” (sunburst); “Grafo dirigido por forças”.

**Russian (`ru`):** «представление» (view) is long on buttons; «отображение» for one occurrence; «методология»; «Кто использует» for the label "For"; «Статус проработки»; the Cynefin terms; `gallery.cte.map`, `gallery.chart.edgebundle`.

**Swedish (`sv`):** ”Avbildningens omfattning”; ”Lossa” (float); ”förekomst”; ”Inspektör”; ”förenklat” (approximated); ”Inbyggd / kort”; ”User story map”; ”Atlas över former”.

**Simplified Chinese (`zh-Hans`):** 规则集 (profile); 元素库 (palette); 视图中的这一处 (one occurrence); 门面文件 (facades); UML 轮廓图; BPMN 编排图; 已验收 (accepted); 标记 (token).

**Traditional Chinese (`zh-Hant`):** 規範 (profile); 元素庫 (palette); 符合視窗 is long on buttons; 此處顯示的項目 (one occurrence); 門面模組 (facades); 宣告軌跡分析; 派翠網; 集束連線圖; 代號 (token).

## Older notes

**Superseded (2027-01-01).** On 2027-01-01 the owner directed that the older translations be removed and all sixteen made again from the current English, so every language is a draft again and the sign-offs of 2026-12-27 no longer apply. The notes below are about the removed translations and are kept as a record; keys and wordings they name may no longer exist.

**Sign-off status (2026-12-27).** French (`fr`), German (`de`), Spanish (`es`) and Punjabi (`pa`) were signed off by the owner on 2026-12-27; their `draft` mark is removed from `manifest.json`. Review of the others (`cs`, `hi`, `id`, `it`, `ja`, `ko`, `pl`, `pt-BR`, `ru`, `sv`, `zh-Hans`, `zh-Hant`) is pending; they stay marked as drafts. The notes below were written while all of these were drafts and are kept as the record of what the drafting pass was unsure about.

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

**Definition of Done sheet (added with `dod.sheet@1`)**
- New strings for native review in fr, de, es and ja: `gallery.dod.sheet@1.name` and `.summary` ("Fiche de définition de « terminé »", "Definition-of-Done-Blatt", "Hoja de definición de hecho", "完了の定義シート" are the drafter's choices), and the changed counts `c.affeeed6` and `c.9848e651` (184 profiles) and `c.73730fef` / `c.967cef45` (913 test cases). The words drawn inside the picture (`Definition of Done`, `Scope`, `Criteria`, `Evidence`, `Unsorted`, `Source:`, `n entries`, `No entries written`, the caption) are fixed English words: SBN still has no way to translate words drawn inside a picture (the same open point as for the earlier types), and no new mechanism was built for it.

**Burndown chart (added with `burndown.chart@1`)**
- New strings for native review in fr, de, es and ja: `gallery.burndown.chart@1.name` and `.summary` ("Courbe d’avancement (burndown)", "Burndown-Diagramm", "Gráfico de burndown", "バーンダウンチャート" are the drafter's choices), and the changed counts `c.5acb3735` and `c.4d720d4d` (185 profiles) and `c.92bf888b` / `c.705522e9` (931 test cases). The words drawn inside the picture (`Remaining`, `Ideal`, `No days written`, `n days`) are fixed English words: SBN cannot yet translate words drawn inside a picture (the same open point as for the earlier boards).

**OKR tree (added with `okr.tree@1`)**
- New strings for native review in fr, de, es and ja: `gallery.okr.tree@1.name` and `.summary` ("Arbre d’objectifs et résultats clés (OKR)", "OKR-Baum", "Árbol de OKR", "OKRツリー" are the drafter's choices), and the changed counts `c.e995c6b7` and `c.f91afdc8` (186 profiles) and `c.650c1164` / `c.2dcaef7e` (952 test cases). The words drawn inside the picture (`Review period:`, `Owner:`, `Status:`, `Progress:`, `start`, `now`, `target`, the caption words) are fixed English words: SBN cannot yet translate words drawn inside a picture (the same open point as for the earlier types), and no new mechanism was built for it.

**Strategy map (added with `smap.map@1`)**
- New strings for native review in fr, de, es and ja: `gallery.smap.map@1.name` and `.summary` ("Carte stratégique", "Strategiekarte", "Mapa estratégico", "戦略マップ" are the drafter's choices), and the changed counts `c.a35ead58` and `c.500e6adf` (187 profiles) and `c.d2317d08` / `c.a8883fa5` (970 test cases). The words drawn inside the picture (the note `Arrows show the author's hypotheses, not proven causes`, `Owner:`, `No perspective` and the caption words) are fixed English words: SBN cannot yet translate words drawn inside a picture (the same open point as for the earlier types), and none was added here.

**Scenario board (added with `scen.board@1`)**
- New strings for native review in fr, de, es and ja: `gallery.scen.board@1.name` and `.summary` ("Tableau de scénarios", "Szenario-Tafel", "Tablero de escenarios", "シナリオボード" are the drafter's choices), and the changed counts `c.ec54ce29` and `c.b9cd4c94` (188 profiles) and `c.6edc0d96` / `c.e54ae6ad` (988 test cases). The words drawn inside the picture (the group headings, the tags `Baseline` and `Scenario`, `Narrative`, `Owner:`, `No column` and the caption) are fixed English words and are not translated.

**Double Diamond (added with `dd.diamond@1`)**
- New strings for native review in fr, de, es and ja: `gallery.dd.diamond@1.name` and `.summary` ("Registre du Double Diamant", "Double-Diamond-Protokoll", "Registro del Doble Diamante", "ダブルダイヤモンド記録" are the drafter's choices; "Double Diamond" is the name of a design method and is kept), and the changed counts `c.125b6bac` and `c.412a4e0b` (189 profiles) and `c.5de35199` / `c.de75687a` (1010 test cases). The words drawn inside the picture (the kind words Research, Problem, Concept and Evidence, `Round:`, `Source:`, `No phase`, the lowercase phase words in an empty column and the caption) are fixed English for now, as for the earlier types.
- New strings for native review in fr, de, es and ja: `gallery.ost.tree@1.name` and `.summary` ("Arbre des opportunités et solutions", "Chancen-Lösungs-Baum", "Árbol de oportunidades y soluciones", "機会ソリューションツリー" are the drafter's choices), and the changed counts `c.1eaec7fd` and `c.78e0a07f` (190 profiles) and `c.0e68722d` / `c.04bf23e4` (1029 test cases). The words drawn inside the picture (the kind names Outcome, Opportunity, Solution, Assumption and Test, the tags `customer` and `inferred`, `Owner:`, `Source:`, `Evidence:`, `Status:`, `Result:` and the caption) are fixed English for now, as for the earlier types.

**Impact map (added with `impact.map@1`)**
- New strings for native review in fr, de, es and ja: `gallery.impact.map@1.name` and `.summary` ("Carte d'impact", "Wirkungsplan", "Mapa de impacto", "インパクトマップ" are the drafter's choices), and the changed counts `c.e6085689` and `c.1d683571` (191 profiles) and `c.b09e43a6` / `c.11632e54` (1048 test cases). The words drawn inside the picture (the kind names Goal, Actor, Impact and Deliverable, the margin words Goal, Who, How and What, `Owner:`, `Measure:`, `Status:`, `Evidence:` and the caption) are fixed English words and are not translated: the same open point as for the earlier types.

**Experiment record (added with `exp.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.exp.record@1.name` and `.summary` ("Fiche d'expérience", "Experimentprotokoll", "Registro de experimento", "実験記録" are the drafter's choices), and the changed counts `c.ac4bfac4` and `c.88acafe4` (192 profiles) and `c.a7cd97e3` / `c.80368bff` (1071 test cases). The words drawn inside the diagram (`Decision:`, `Reason:`, `Method:`, `Status:`, `Date:`, `Source:`, the kind names and the caption) cannot be translated yet (the open point of the earlier process types).

**Brainstorm record (added with `brain.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.brain.record@1.name` and `.summary` ("Fiche de remue-méninges", "Brainstorming-Protokoll", "Registro de lluvia de ideas", "ブレインストーミング記録" are the drafter's choices), and the changed counts `c.24304ba5` and `c.d8e990aa` (193 profiles) and `c.08ebc583` / `c.22d0b9d1` (1092 test cases). The words drawn inside the diagram (`Prompt`, `From:` and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-brainstorm.md`); the prompt, headings, ideas, contributors, notes and status words are the author's and are drawn as written.

**Affinity grouping record (added with `affinity.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.affinity.record@1.name` and `.summary` ("Fiche de regroupement par affinités", "Affinitätsgruppen-Protokoll", "Registro de agrupación por afinidad", "親和性グループ化の記録" are the drafter's choices; in the summary "épingles", "Pins", "chinchetas" and "ピン" stand for the discussion pins, which are not votes), and the changed counts `c.fb39424e` and `c.0c0c6b5a` (194 profiles) and `c.e4da65a5` / `c.8a438037` (1112 test cases). The words drawn inside the diagram (`From:`, `Pin:`, `also:`, `Ungrouped`, the count lines and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-affinity.md`); the group names, notes, contributors, pin reasons and tag names are the author's and are drawn as written.

**Nominal group technique record (added with `ngt.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.ngt.record@1.name` and `.summary` ("Fiche de la technique du groupe nominal", "Protokoll der Nominalgruppentechnik", "Registro de la técnica de grupo nominal", "ノミナルグループ技法の記録" are the drafter's choices), and the changed counts `c.a95d515c` and `c.250c9b13` (195 profiles) and `c.503eecd2` / `c.51b3e67d` (1134 test cases). The words drawn inside the diagram (`Question`, `Scale:`, `Participants:`, `By:`, `Clarified:`, `Ranks:`, `Total`, the four phase headings, the count lines and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-nominal-group.md`); the question, scale, participants, names, ideas and clarifications are the author's and are drawn as written.

**Multivoting record (added with `mvote.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.mvote.record@1.name` and `.summary` ("Fiche du multivote", "Protokoll der Mehrfachabstimmung", "Registro de votación múltiple", "複数投票の記録" are the drafter's choices), and the changed counts `c.ff92e071` and `c.92f51d56` (196 profiles) and `c.4508f89e` / `c.62ad3cec` (1158 test cases). The words drawn inside the diagram (`Question`, `Allowance:`, `Item`, `Total`, `Votes used`, `not in this round`, `Not read,` and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-multivote.md`); the question, allowance, round names, items and voters are the author's and are drawn as written.

**1-2-4-All record (added with `ooo.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.ooo.record@1.name` and `.summary` ("Fiche 1-2-4-All", "Protokoll 1-2-4-Alle", "Registro 1-2-4-Todos", "1-2-4-All の記録" are the drafter's choices), and the changed counts `c.951d865c` and `c.1593de5b` (197 profiles) and `c.87a0751c` / `c.e30c932e` (1179 test cases). The words drawn inside the diagram (`Prompt`, `Minutes:`, `Solo`, `Pairs`, `Fours`, `All`, `No stage`, `to` in the numbered list and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-one-two-four-all.md`); the prompt, minutes, entries, who and note texts are the author's and are drawn as written.

**Check sheet (added with `check.sheet@1`)**
- New strings for native review in fr, de, es and ja: `gallery.check.sheet@1.name` and `.summary` ("Feuille de relevé", "Strichliste", "Hoja de registro", "チェックシート" are the drafter's choices), and the changed counts `c.df9e2662` and `c.1ff59a1a` (198 profiles) and `c.06702b23` / `c.6fadcb57` (1200 test cases). The words drawn inside the diagram (`Period:`, `Group`, `Category`, `Total`, `Not read,`, `Not on the sheet,` and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-check-sheet.md`); the sheet name, the period, the categories, the groups, the notes and the column labels are the author's own text and are drawn as written.

**Control chart (added with `spc.chart@1`)**
- New strings for native review in fr, de, es and ja: `gallery.spc.chart@1.name` and `.summary` ("Carte de contrôle", "Regelkarte", "Gráfico de control", "管理図" are the drafter's choices), and the changed counts `c.9d576d6f` and `c.7831b2d8` (199 profiles) and `c.fa484506` / `c.347accc0` (1220 test cases). The words drawn inside the diagram (`Individuals`, `Moving range`, `outside`, `baseline`, `Notes`, `Not plotted`, `X-bar`, `UCL`, `LCL`, `MR-bar` and the caption) cannot be translated yet (the open point recorded in `standard/presentation/rendering-control-chart.md`); the unit, the point labels, the notes and the values are the author's own text and are drawn as written.

**House of quality (added with `qfd.house@1`)**
- New strings for native review in fr, de, es and ja: `gallery.qfd.house@1.name` and `.summary` ("Maison de la qualité", "Haus der Qualität", "Casa de la calidad", "品質の家" are the drafter's choices), and the changed counts `c.aed9ab6d` and `c.2fa69462` (200 profiles) and `c.3406c840` / `c.de197a9b` (1245 test cases). The words drawn inside the diagram (`Need`, `Weight`, `Importance`, `Strengths`, `Rings`, `Not in the house`, `Not read`, `No such characteristic`, `Named twice`, `Direction not read`, `Correlation not drawn` and the caption) cannot be translated yet (the open point recorded in the chapter).

**Kano model (added with `kano.model@1`)**
- New strings for native review in fr, de, es and ja: `gallery.kano.model@1.name` and `.summary` ("Modèle de Kano", "Kano-Modell", "Modelo de Kano", "カノモデル" are the drafter's choices), and the changed counts `c.7b5148e8` and `c.a4f8db28` (201 profiles) and `c.a8fda8ef` / `c.112c959c` (1270 test cases). The words drawn inside the diagram (`Classification table`, `Dysfunctional`, `Functional`, `Bar colours, in this order:`, the key text, `n responses`, `most common: ...`, `no responses`, `not classified: k`, the answer and category words and the lines written under the panels) are drawn in English and are not translated: the same open point as for the earlier diagram types, no mechanism was added.

**Spaghetti diagram (added with `spag.diagram@1`)**
- New strings for native review in fr, de, es and ja: `gallery.spag.diagram@1.name` and `.summary` ("Diagramme spaghetti", "Spaghetti-Diagramm", "Diagrama de espagueti", "スパゲッティ図" are the drafter's choices), and the changed counts `c.d22f05e1` and `c.9b460b3d` (202 profiles) and `c.e1c7d5ee` / `c.fadf084d` (1300 test cases). The words drawn inside the diagram (`Alternative`, `Steps`, `Places`, `Length`, `(unnamed)`, `drawing units (uncalibrated)`, `not measured`, the legend key text, the lines written under the table and the caption) are drawn in English and are not translated: the same open point as for the earlier diagram types, no mechanism was added.

**Quality plan (added with `qplan.sheet@1`)**
- New strings for native review in fr, de, es and ja: `gallery.qplan.sheet@1.name` and `.summary` ("Plan qualité", "Qualitätsplan", "Plan de calidad", "品質計画" are the drafter's choices), and the changed counts `c.4acda4ad` and `c.a81be9cd` (203 profiles) and `c.81e13942` / `c.98154ba9` (1326 test cases). The words drawn inside the diagram (`Step`, `Characteristic`, `Method`, `Acceptance criterion`, `Owner`, `Evidence`, `Scope:`, `feeds`, the caption `s steps, c controls`) are drawn in English and are not translated: drawn labels cannot currently be translated (the same open point as the earlier types); no mechanism was built for it.

**Architecture decision log (added with `adr.log@1`)**
- New strings for native review in fr, de, es and ja: `gallery.adr.log@1.name` and `.summary` ("Journal des décisions", "Entscheidungsprotokoll", "Registro de decisiones", "決定記録" are the drafter's choices), and the changed counts `c.e7973533` and `c.8cef75a2` (204 profiles) and `c.7aef3bd2` / `c.d901a55b` (1351 test cases). The words drawn inside the diagram (the status words `proposed`, `accepted`, `rejected`, `deprecated`, `superseded`, the section names `Context`, `Decision`, `Alternatives`, `Rationale`, `Consequences`, `supersedes` and the caption `n records: ...`) are drawn in English and are not yet translatable (same open point as the earlier types).

**Threat model (added with `tm.model@1`)**
- New strings for native review in fr, de, es and ja: `gallery.tm.model@1.name` and `.summary` ("Modèle de menaces", "Bedrohungsmodell", "Modelo de amenazas", "脅威モデル" are the drafter's choices), and the changed counts `c.80457e4d` and `c.a854bdc4` (205 profiles) and `c.be1a09a5` / `c.e9a6da82` (1383 test cases; the keys are new, the old `c.e7973533`, `c.8cef75a2`, `c.7aef3bd2`, `c.d901a55b` are dropped). The drawn labels of the threat model (table headers, status words, caption) are English only; drawn labels cannot yet be translated (open point).

**Cybersecurity profile (added with `csf.profile@1`)**
- New strings for native review in fr, de, es and ja: `gallery.csf.profile@1.name` and `.summary` ("Sécurité : état et cible", "Sicherheit: Stand und Ziel", "Seguridad: estado y objetivo", "セキュリティの現状と目標" are the drafter's choices; the English name is "Security state and target" because the gallery rules ban the word profile), and the changed counts `c.fbb39665` and `c.0c392e82` (206 profiles) and `c.c7740c4c` / `c.86855a8e` (1410 test cases; the keys are new, the old `c.80457e4d`, `c.a854bdc4`, `c.be1a09a5` and `c.e9a6da82` are gone). The words drawn inside the diagram (the column heads, the gap words `below target`, `at target`, `above target`, `No function written` and the caption) are drawn labels, not site text, and are English only (open point, see CHANGELOG).

**AI risk assessment (added with `air.risk@1`)**
- New strings for native review in fr, de, es and ja: `gallery.air.risk@1.name` and `.summary` ("Risques d'une IA", "KI-Risikoliste", "Riesgos de una IA", "AIのリスク一覧" are the drafter's choices; the English name is "AI risk record"), and the changed counts `c.4bd5abe2` and `c.d27ded6a` (207 profiles) and `c.b937515b` / `c.a7cbf665` (1436 test cases; the keys are new, the old `c.fbb39665`, `c.0c392e82`, `c.c7740c4c` and `c.86855a8e` are dropped). The drawn labels of the record (table headers, the response words, the status words, `Lifecycle stages`, `Stakeholders`, the caption) are English only and cannot yet be translated (open point, as for the earlier profiles).

**Control-to-evidence map (added with `cte.map@1`)**
- New strings for native review in fr, de, es and ja: `gallery.cte.map@1.name` and `.summary` ("Preuves des contrôles", "Kontrollen und Nachweise", "Controles y evidencias", "統制と証跡の対応表" are the drafter's choices; the English name is "Control evidence map"), and the changed counts `c.badb976f` and `c.e86a6627` (208 profiles) and `c.778a101c` / `c.474246e1` (1460 test cases; the keys are new, the old `c.4bd5abe2`, `c.d27ded6a`, `c.b937515b` and `c.a7cbf665` are dropped). The drawn labels of the map (the column headings Controls and Evidence, the labels Version, Scope, Date, Source, Owner and Note, the words `Scope:` and `evidenced by`, the review words and the caption) are English only and cannot yet be translated (the same open point as for the earlier types).

**Risk response plan (added with `rrp.plan@1`)**
- New strings for native review in fr, de, es and ja: `gallery.rrp.plan@1.name` and `.summary` ("Risques et réponses", "Risikoreaktionsplan", "Plan de respuesta a riesgos", "リスク対応計画" are the drafter's choices; the English name is "Risk response plan"), and the changed counts `c.80a19b93` and `c.8073f657` (209 profiles) and `c.5fd52b55` / `c.1755abca` (1488 test cases; the keys are new, the old `c.badb976f`, `c.e86a6627`, `c.778a101c` and `c.474246e1` are dropped). The drawn labels of the plan (the column headings, the response words, the status words, the Change words lower, same and higher, and the caption) are English only and cannot yet be translated (open point).

**Postmortem record (added with `pm.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.pm.record@1.name` and `.summary` ("Retour sur incident", "Nachbetrachtung eines Vorfalls", "Informe posmortem", "ふりかえり記録" are the drafter's choices; the English name is "Postmortem record"), and the changed counts `c.357240bf` and `c.8b47b77a` (210 profiles) and `c.54edce5e` / `c.ce5dda03` (1513 test cases; the keys are new, the old `c.80a19b93`, `c.8073f657`, `c.5fd52b55` and `c.1755abca` are dropped). The drawn labels of the record (the section headings, the small headings Summary and Impact, the words Source:, Evidence: and none written, the column headings, the status words and the caption) are English only and cannot yet be translated (open point).

**Request management (added with `req.board@1`)**
- New strings for native review in fr, de, es and ja: `gallery.req.board@1.name` and `.summary` ("Gestion des demandes", "Anfragenverwaltung", "Gestión de solicitudes", "依頼の管理" are the drafter's choices; the English name is "Request management"), and the changed counts `c.1aecba8f` and `c.abba51a5` (211 profiles) and `c.3d804b3a` / `c.4f959562` (1538 test cases; the keys are new, the old `c.357240bf`, `c.8b47b77a`, `c.54edce5e` and `c.ce5dda03` are dropped). The drawn labels of the record (the column headings, the tally `p of n`, the words `(not in needs)` and the caption) are English only and cannot yet be translated (open point).

**Monitoring snapshot (added with `mon.board@1`)**
- New strings for native review in fr, de, es and ja: `gallery.mon.board@1.name` and `.summary` ("Instantané de surveillance", "Überwachungs-Momentaufnahme", "Instantánea de monitorización", "監視スナップショット" are the drafter's choices; the English name is "Monitoring snapshot"), and the changed counts `c.828194f4` and `c.4c8049b7` (212 profiles) and `c.a61cc28a` / `c.121c6b20` (1569 test cases; the keys are new, the old `c.1aecba8f`, `c.abba51a5`, `c.3d804b3a` and `c.4f959562` are dropped). The drawn labels of the snapshot (the column and section headings, `As of`, `Stale after`, the chip words `ok`, `warning`, `critical`, `fresh`, `stale`, `info`, the gauge labels `warn`, `crit`, `off scale`, `no scale`, `none written` and the caption) are English only and cannot yet be translated (open point).

**Change log (added with `chg.log@1`)**
- New strings for native review in fr, de, es and ja: `gallery.chg.log@1.name` and `.summary` ("Journal des changements", "Änderungsprotokoll", "Registro de cambios", "変更ログ" are the drafter's choices; the English name is "Change log"), and the changed counts `c.0b958ce1` and `c.a4e5af3c` (213 profiles) and `c.8339bed6` / `c.15ee9e1a` (1597 test cases; the keys are new, the old `c.828194f4`, `c.4c8049b7`, `c.a61cc28a` and `c.121c6b20` are dropped). The drawn labels of the log (the column headings, the chip words, the tally `p of n`, the words `(not in criteria)` and the caption) are English only and cannot yet be translated (open point).

**Service-level review (added with `slr.review@1`)**
- New strings for native review in fr, de, es and ja: `gallery.slr.review@1.name` and `.summary` ("Revue de niveau de service", "Service-Level-Bericht", "Revisión de nivel de servicio", "サービスレベルレビュー" are the drafter's choices; the English name is "Service-level review"), and the changed counts `c.f0a12075` and `c.ff4cbc56` (214 profiles) and `c.896957c8` / `c.eaaa764c` (1623 test cases; the keys are new, the old `c.0b958ce1`, `c.a4e5af3c`, `c.8339bed6` and `c.15ee9e1a` are dropped). The drawn labels of the review (the column headings, the chip words `met` and `missed`, the words `computed from good / total`, `off scale`, `no scale`, `target`, `Agreement:`, `Service:`, `Measure:` and the caption) are English only and cannot yet be translated (open point).

**Supplier collaboration (added with `sup.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.sup.record@1.name` and `.summary` ("Collaboration avec un fournisseur", "Zusammenarbeit mit Lieferanten", "Colaboración con proveedores", "サプライヤー連携" are the drafter's choices; the English name is "Supplier collaboration"), and the changed counts `c.8a34722c` and `c.f1d3d2d4` (215 profiles) and `c.f5dc72dc` / `c.2fddb83d` (1652 test cases; the keys are new, the old `c.f0a12075`, `c.ff4cbc56`, `c.896957c8` and `c.eaaa764c` are dropped). The drawn labels of the record (`Buyer`, `Supplier`, the section and column headings, `none written`, the letters `B` and `S`, the status words and the caption) are not translated by the interface languages: the same open point as the earlier types.

**Validation planning (added with `val.plan@1`)**
- New strings for native review in fr, de, es and ja: `gallery.val.plan@1.name` and `.summary` ("Plan de validation", "Validierungsplan", "Plan de validación", "検証計画" are the drafter's choices; the English name is "Validation plan"), and the changed counts `c.7baafe41` and `c.a8aa95ad` (216 profiles) and `c.4614e522` / `c.e7de976d` (1676 test cases; the keys are new, the old `c.8a34722c`, `c.f1d3d2d4`, `c.f5dc72dc` and `c.2fddb83d` are dropped). The drawn labels of the plan (`Intended use`, `Stakeholders`, the column headings, `(not in criteria)`, the tally words, the result words and the caption) are not translated by the interface languages: the same open point as the earlier types.

**Role-based access record (added with `rbac.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.rbac.record@1.name` and `.summary` ("Registre d'accès par rôle", "Rollen-Zugriffsliste", "Registro de acceso por rol", "ロール別アクセス記録" are the drafter's choices; the English name is "Role access record"), and the changed counts `c.fc54ac85` and `c.05e8400c` (217 profiles) and `c.e7d94ae0` / `c.1cfbb347` (1703 test cases; the keys are new, the old `c.7baafe41`, `c.a8aa95ad`, `c.4614e522` and `c.e7de976d` are gone). The words drawn inside the picture (Scope, Roles, Recorded grants, Grants not placed, the column headings, `inherits:`, the prefix `deny`, the action words and the caption) are English and cannot yet be translated.

**Chebotko models (added with the gallery cards of `chebotko.conceptual@1` and `chebotko.logical@1`)**
- New strings for native review in fr, de, es and ja: `gallery.chebotko.conceptual@1.name` and `.summary` ("Modèle conceptuel Chebotko", "Chebotko-Konzeptmodell", "Modelo conceptual de Chebotko", "Chebotko 概念モデル" are the drafter's choices; the English name is "Chebotko conceptual model") and `gallery.chebotko.logical@1.name` and `.summary` ("Modèle logique Chebotko", "Chebotko-Logikmodell", "Modelo lógico de Chebotko", "Chebotko 論理モデル"; English "Chebotko logical model"). "Chebotko" is a person's name and is kept as written; terms such as partition key, clustering column and static column need a reader who knows Cassandra. The words drawn inside the pictures (the table marker TBL, the key letters K, C and S, the cardinality `(0,many)`) are English or symbols and cannot yet be translated. No count changed (still 217 profiles and 1703 test cases).

**Run lineage record (added with `runlin.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.runlin.record@1.name` and `.summary` ("Registre de lignée des exécutions", "Lauf-Herkunftsprotokoll", "Registro de linaje de ejecuciones", "実行系譜の記録" are the drafter's choices; the English name is "Run lineage record"; "job" is rendered as travail, Job, trabajo and ジョブ and "run" as exécution, Lauf, ejecución and 実行, which a reader who knows data pipelines should check), and the changed counts `c.f9af0200` and `c.c6bfbda9` (218 profiles) and `c.4546bd2f` / `c.d2891508` (1726 test cases; the keys are new, the old `c.fc54ac85`, `c.05e8400c`, `c.e7d94ae0` and `c.1cfbb347` are gone). The words drawn inside the picture (Namespace, Runs without a job, Datasets not used, Events, the column headings, `started:`, `ended:`, `job:`, `no runs written`, the state and type words and the caption) are English and cannot yet be translated.

**Chebotko fixes (2026-12-22)**
- No new translatable string. The two strings that carry the number of conformance cases ("1747 test cases to check against" and "Plain-language rules with 1747 test cases...") changed from 1726 to 1747 in en, fr, de, es and ja (only the digits); the stamps were refreshed with `language-source.mjs --stamp`. The new drawn words `QUERIES` and `TBL` are fixed English (the open point of the drawn labels).

**Site look: "Drafting table" (new home page, header, gallery Browse tree)**
- New strings for native review in fr, de, es and ja. Home page: `c.be34b36a` "Diagrams from plain text." (a plain line; the drafter kept it short), `c.bb8c0e67` (the lede), `c.b4c57047` "What do you want to draw?", the three fact boxes (`c.fde3707b` the count of diagram types, `c.c0eaee96`, `c.193b881f`, `c.b37e9c0c`, `c.8ed9a671`, `c.acbf84d0`), and the card details `c.78cacfb3`, `c.04477f83`, `c.d3551a4c` and the heading `c.80202316`. Gallery: `gallery.tree.title` ("Browse") and `gallery.tree.all`. Chrome (`website.json`, all fifteen folders): `web.header.designer` (the header button; in some languages "designer" may need the word the tools use), `web.home.browse`, `web.home.download`, `web.home.sheet.label` and `web.home.sheet.alt` (the picture's description, which names the kanban example's own English card words).
- Middle dots were removed from `web.project.bar` and `web.suite.weaver` in every language by a mechanical change of the separators (for example "Weaver (commercial)"); only fr, de, es and ja were re-worded by hand. A native reviewer should read the strip sentence in the other ten languages.
- The old home page's text (the "model-first language" paragraphs, the three-line example, the family banner, the section eyebrows) was removed from the page, so its translations were removed from `content.json` with it.

**Site look, round 2: themes, openness, home page (all machine drafts; native review pending)**
- Every string below was written by the drafting assistant in one pass with the per-language `_glossary.json` and earlier site terms. None has had a native review or a back-translation. The licence wording especially needs a reader who knows the local meaning of "free software", "open source" and "licence" (fr licence/permis, de Lizenz, es licencia). The proof-of-concept term is translated by meaning in each language (fr "preuve de concept", de "Proof-of-Concept", ja 概念実証, zh 概念验证/概念驗證, ko 개념 증명, ru "проверка концепции", and similar); cs, pl and sv keep "proof of concept" as an accepted loan phrase.
- English source for each key is in `en/website.json`. Keys: `web.project.bar`, `web.project.notation`, `web.footer.licence`, `web.home.model.title`, `web.home.model.text`, `web.home.model.label`, `web.home.range.title`, `web.home.range.text`, `web.home.range.all`, `web.home.tools.title`, `web.home.tools.text`, `web.home.designer.title`, `web.home.designer.text`, `web.home.viewer.title`, `web.home.viewer.text`, `web.home.verifier.title`, `web.home.verifier.text`, `web.home.verifier.label`, `web.home.verifier.explain`, `web.home.open.viewer`, `web.home.open.verifier`, `web.home.open.title`, `web.home.open.notation.title`, `web.home.open.notation.text`, `web.home.open.tools.title`, `web.home.open.tools.text`, `web.home.open.own.title`, `web.home.open.own.text`, `web.home.open.more`, `web.licence.summary.title`, `web.licence.summary.notation`, `web.licence.summary.tools`, `web.licence.summary.own`, `web.licence.summary.note`, `web.open.note.download`, `web.open.note.standard`. In addition `shell.about.licence` (first sentence changed in every language, the ScratchWeaver sentence kept), `web.theme.forest`, `web.theme.graphite`, `shell.display.forest`, `shell.display.graphite`, and in fr, de, es and ja the page strings `c.1330a797`, `c.5cbcc9bc`, `c.e3929c03` (projects and download pages).
- Not claimed: that the licence summaries are legal advice. The English page says plainly that the summary is not legal advice and the full licence texts apply; the translations carry that sentence.

*fr*
- `web.project.bar`: La notation est ouverte sous la {notation}. Les outils de preuve de concept sont des logiciels libres sous {licence}. Parrainé par {sponsor}
- `web.project.notation`: Licence PostgreSQL
- `web.footer.licence`: Notation : licence PostgreSQL. Outils de preuve de concept : GPL-2.0 ou ultérieure
- `web.home.model.title`: Un seul modèle, plusieurs images
- `web.home.model.text`: Ce seul fichier énonce les faits une fois : qui fait quoi dans un processus d’achat. Il les dessine ensuite dans {count} vues différentes. Trois d’entre elles sont montrées ici.
- `web.home.model.label`: Extrait du fichier commun
- `web.home.range.title`: Des images pour de nombreux types de travail
- `web.home.range.text`: Chaque image ci-dessous est dessinée à partir d’un fichier en texte simple. On y trouve un canevas d’activité, un organigramme, du logiciel, des données, un graphique, un plan et un modèle d’ingénierie.
- `web.home.range.all`: Voir tous les types de diagrammes
- `web.home.tools.title`: Trois outils de preuve de concept
- `web.home.tools.text`: Ces outils montrent la notation en action. Ce n’est pas la seule façon de l’utiliser : chacun peut créer les siens.
- `web.home.designer.title`: Concepteur visuel
- `web.home.designer.text`: Modifiez l’image ou le texte. Chaque changement apparaît de l’autre côté.
- `web.home.viewer.title`: Visualiseur
- `web.home.viewer.text`: Ouvrez un fichier et parcourez-le. Lisez la source de n’importe quelle partie de l’image.
- `web.home.verifier.title`: Vérificateur
- `web.home.verifier.text`: Vérifiez un fichier par rapport aux règles. Un message indique la ligne à corriger.
- `web.home.verifier.label`: Un petit fichier avec une erreur
- `web.home.verifier.explain`: Le vérificateur désigne la ligne {line} et indique ce qu’il attendait à cet endroit.
- `web.home.open.viewer`: Ouvrir le visualiseur
- `web.home.open.verifier`: Ouvrir le vérificateur
- `web.home.open.title`: Ce qui est ouvert
- `web.home.open.notation.title`: La notation et ses exigences
- `web.home.open.notation.text`: Tout ce qui se trouve dans le dossier standard relève de la licence PostgreSQL : le langage, les règles de chaque type de diagramme et les cas de test. Utilisez-le, copiez-le, modifiez-le et partagez-le, sans frais ni accord. Conservez l’avis de droits d’auteur et le texte de la licence avec lui.
- `web.home.open.tools.title`: Les outils de preuve de concept
- `web.home.open.tools.text`: Le visualiseur, le concepteur visuel et le vérificateur, ainsi que la documentation, les exemples et le code du site de SBN, sont des logiciels libres sous GPL-2.0 ou ultérieure. Ils montrent la notation en action.
- `web.home.open.own.title`: Créez vos propres outils
- `web.home.open.own.text`: La notation n’impose aucune limite à vos outils, qui peuvent utiliser n’importe quelle licence. Le code que vous copiez des outils SBN reste sous GPL.
- `web.home.open.more`: Lire la page complète sur la licence
- `web.licence.summary.title`: En bref
- `web.licence.summary.notation`: La notation et ses exigences, dans le dossier standard, relèvent de la licence PostgreSQL. Chacun peut les utiliser, les copier, les modifier et les partager sans frais ni accord, à condition de conserver l’avis de droits d’auteur et le texte de la licence.
- `web.licence.summary.tools`: Les outils de preuve de concept (visualiseur, concepteur visuel et vérificateur), ainsi que la documentation, les exemples et le code du site de SBN, relèvent de la GPL-2.0 ou ultérieure.
- `web.licence.summary.own`: Chacun peut créer ses propres outils pour SBN, sous n’importe quelle licence. Le code copié des outils SBN reste sous GPL.
- `web.licence.summary.note`: Ce résumé ne constitue pas un avis juridique. Ce sont les textes complets des licences ci-dessous qui s’appliquent.
- `web.open.note.download`: Les outils de preuve de concept ci-dessous sont sous GPL-2.0 ou ultérieure. La notation qu’ils dessinent relève de la licence PostgreSQL. Ces outils ne sont pas nécessaires pour utiliser SBN.
- `web.open.note.standard`: Tout ce qui figure dans le standard relève de la licence PostgreSQL. Utilisez-le, copiez-le, modifiez-le et partagez-le, sans frais ni accord. Conservez l’avis de droits d’auteur et le texte de la licence avec lui.
- `web.theme.forest`: Forêt
- `web.theme.graphite`: Graphite
- `shell.display.forest`: Forêt
- `shell.display.graphite`: Graphite
- `shell.about.licence`: Les outils de preuve de concept SBN sont des logiciels libres sous GPL-2.0-or-later. La notation SBN est ouverte sous la licence PostgreSQL. SBN est parrainé par ScratchBird Software Inc. ScratchWeaver, l’édition commerciale, ajoute la collaboration, le partage de disposition en direct, des connecteurs gérés, des modèles et d’autres formats de sortie, avec les mêmes menus.

*de*
- `web.project.bar`: Die Notation ist offen unter der {notation}. Die Proof-of-Concept-Werkzeuge sind freie Software unter {licence}. Gefördert von {sponsor}
- `web.project.notation`: PostgreSQL-Lizenz
- `web.footer.licence`: Notation: PostgreSQL-Lizenz. Proof-of-Concept-Werkzeuge: GPL-2.0 oder neuer
- `web.home.model.title`: Ein Modell, viele Bilder
- `web.home.model.text`: Diese eine Datei hält die Fakten nur einmal fest: wer in einem Einkaufsprozess was tut. Dann zeichnet sie diese in {count} verschiedenen Ansichten. Drei davon sehen Sie hier.
- `web.home.model.label`: Ausschnitt aus der gemeinsamen Datei
- `web.home.range.title`: Bilder für viele Arten von Arbeit
- `web.home.range.text`: Jedes Bild unten ist aus einer einfachen Textdatei gezeichnet. Dazu gehören ein Geschäftsmodell-Canvas, ein Organigramm, Software, Daten, ein Diagramm, ein Plan und ein Ingenieurmodell.
- `web.home.range.all`: Alle Diagrammtypen ansehen
- `web.home.tools.title`: Drei Proof-of-Concept-Werkzeuge
- `web.home.tools.text`: Diese Werkzeuge zeigen die Notation in Aktion. Sie sind nicht der einzige Weg, sie zu nutzen: Jeder darf eigene Werkzeuge bauen.
- `web.home.designer.title`: Visueller Designer
- `web.home.designer.text`: Ändern Sie das Bild oder den Text. Jede Änderung erscheint auf der anderen Seite.
- `web.home.viewer.title`: Viewer
- `web.home.viewer.text`: Öffnen Sie eine Datei und sehen Sie sich um. Lesen Sie den Quelltext hinter jedem Teil des Bildes.
- `web.home.verifier.title`: Prüfer
- `web.home.verifier.text`: Prüfen Sie eine Datei anhand der Regeln. Eine Meldung zeigt die Zeile, die korrigiert werden muss.
- `web.home.verifier.label`: Eine kleine Datei mit einem Fehler
- `web.home.verifier.explain`: Der Prüfer zeigt auf Zeile {line} und sagt, was er dort erwartet hat.
- `web.home.open.viewer`: Viewer öffnen
- `web.home.open.verifier`: Prüfer öffnen
- `web.home.open.title`: Was offen ist
- `web.home.open.notation.title`: Die Notation und ihre Anforderungen
- `web.home.open.notation.text`: Alles im Ordner standard steht unter der PostgreSQL-Lizenz: die Sprache, die Regeln für jeden Diagrammtyp und die Testfälle. Sie dürfen es nutzen, kopieren, ändern und weitergeben, ohne Gebühr und ohne Vereinbarung. Der Urheberrechtsvermerk und der Lizenztext müssen dabei erhalten bleiben.
- `web.home.open.tools.title`: Die Proof-of-Concept-Werkzeuge
- `web.home.open.tools.text`: Viewer, visueller Designer und Prüfer sowie die eigene Dokumentation, die Beispiele und der Website-Code von SBN sind freie Software unter GPL-2.0 oder neuer. Sie zeigen die Notation in Aktion.
- `web.home.open.own.title`: Eigene Werkzeuge bauen
- `web.home.open.own.text`: Die Notation setzt Ihren Werkzeugen keine Grenzen, und sie dürfen jede Lizenz verwenden. Code, den Sie aus den SBN-Werkzeugen kopieren, bleibt unter der GPL.
- `web.home.open.more`: Die vollständige Lizenzseite lesen
- `web.licence.summary.title`: Kurz gesagt
- `web.licence.summary.notation`: Die Notation und ihre Anforderungen im Ordner standard stehen unter der PostgreSQL-Lizenz. Jeder darf sie ohne Gebühr und ohne Vereinbarung nutzen, kopieren, ändern und weitergeben, solange der Urheberrechtsvermerk und der Lizenztext erhalten bleiben.
- `web.licence.summary.tools`: Die Proof-of-Concept-Werkzeuge (Viewer, visueller Designer und Prüfer) sowie die eigene Dokumentation, die Beispiele und der Website-Code von SBN stehen unter GPL-2.0 oder neuer.
- `web.licence.summary.own`: Jeder darf eigene Werkzeuge für SBN bauen, unter jeder Lizenz. Code, der aus den SBN-Werkzeugen kopiert wird, bleibt unter der GPL.
- `web.licence.summary.note`: Diese Zusammenfassung ist keine Rechtsberatung. Maßgeblich sind die vollständigen Lizenztexte unten.
- `web.open.note.download`: Die Proof-of-Concept-Werkzeuge unten stehen unter GPL-2.0 oder neuer. Die Notation, die sie zeichnen, steht unter der PostgreSQL-Lizenz. Sie brauchen diese Werkzeuge nicht, um SBN zu nutzen.
- `web.open.note.standard`: Alles im Standard steht unter der PostgreSQL-Lizenz. Sie dürfen ihn nutzen, kopieren, ändern und weitergeben, ohne Gebühr und ohne Vereinbarung. Der Urheberrechtsvermerk und der Lizenztext müssen dabei erhalten bleiben.
- `web.theme.forest`: Wald
- `web.theme.graphite`: Graphit
- `shell.display.forest`: Wald
- `shell.display.graphite`: Graphit
- `shell.about.licence`: Die Proof-of-Concept-Werkzeuge von SBN sind freie Software unter der GPL-2.0-or-later. Die SBN-Notation ist unter der PostgreSQL-Lizenz offen. SBN wird von ScratchBird Software Inc. gesponsert. ScratchWeaver, die kommerzielle Ausgabe, bietet zusätzlich Zusammenarbeit, Live-Freigabe von Layouts, verwaltete Konnektoren, Vorlagen und weitere Ausgabeformate – mit denselben Menüs.

*es*
- `web.project.bar`: La notación es abierta bajo la {notation}. Las herramientas de prueba de concepto son software libre bajo {licence}. Patrocinado por {sponsor}
- `web.project.notation`: Licencia PostgreSQL
- `web.footer.licence`: Notación: licencia PostgreSQL. Herramientas de prueba de concepto: GPL-2.0 o posterior
- `web.home.model.title`: Un modelo, muchas imágenes
- `web.home.model.text`: Este único archivo expone los hechos una sola vez: quién hace qué en un proceso de compras. Después los dibuja en {count} vistas distintas. Aquí se muestran tres.
- `web.home.model.label`: Parte del archivo compartido
- `web.home.range.title`: Imágenes para muchos tipos de trabajo
- `web.home.range.text`: Cada imagen de abajo se dibuja a partir de un archivo de texto sencillo. Hay un lienzo de modelo de negocio, un organigrama, software, datos, un gráfico, un plan y un modelo de ingeniería.
- `web.home.range.all`: Ver todos los tipos de diagrama
- `web.home.tools.title`: Tres herramientas de prueba de concepto
- `web.home.tools.text`: Estas herramientas muestran la notación en funcionamiento. No son la única forma de usarla: cualquiera puede crear las suyas.
- `web.home.designer.title`: Diseñador visual
- `web.home.designer.text`: Cambie la imagen o el texto. Cada cambio se ve en el otro lado.
- `web.home.viewer.title`: Visor
- `web.home.viewer.text`: Abra un archivo y explórelo. Lea el código fuente de cualquier parte de la imagen.
- `web.home.verifier.title`: Verificador
- `web.home.verifier.text`: Compruebe un archivo con las reglas. Un mensaje señala la línea que hay que corregir.
- `web.home.verifier.label`: Un archivo pequeño con un error
- `web.home.verifier.explain`: El verificador señala la línea {line} y dice qué esperaba allí.
- `web.home.open.viewer`: Abrir el visor
- `web.home.open.verifier`: Abrir el verificador
- `web.home.open.title`: Qué es abierto
- `web.home.open.notation.title`: La notación y sus requisitos
- `web.home.open.notation.text`: Todo lo que hay en la carpeta standard está bajo la licencia PostgreSQL: el lenguaje, las reglas de cada tipo de diagrama y los casos de prueba. Puede usarlo, copiarlo, modificarlo y compartirlo, sin coste ni acuerdo. Conserve con él el aviso de derechos de autor y el texto de la licencia.
- `web.home.open.tools.title`: Las herramientas de prueba de concepto
- `web.home.open.tools.text`: El visor, el diseñador visual y el verificador, junto con la documentación, los ejemplos y el código del sitio web de SBN, son software libre bajo GPL-2.0 o posterior. Muestran la notación en funcionamiento.
- `web.home.open.own.title`: Cree sus propias herramientas
- `web.home.open.own.text`: La notación no pone ningún límite a sus herramientas, que pueden usar cualquier licencia. El código que copie de las herramientas de SBN sigue bajo la GPL.
- `web.home.open.more`: Leer la página completa de licencia
- `web.licence.summary.title`: En resumen
- `web.licence.summary.notation`: La notación y sus requisitos, en la carpeta standard, están bajo la licencia PostgreSQL. Cualquiera puede usarlos, copiarlos, modificarlos y compartirlos sin coste ni acuerdo, si se conservan el aviso de derechos de autor y el texto de la licencia.
- `web.licence.summary.tools`: Las herramientas de prueba de concepto (visor, diseñador visual y verificador), junto con la documentación, los ejemplos y el código del sitio web de SBN, están bajo GPL-2.0 o posterior.
- `web.licence.summary.own`: Cualquiera puede crear sus propias herramientas para SBN, bajo cualquier licencia. El código copiado de las herramientas de SBN sigue bajo la GPL.
- `web.licence.summary.note`: Este resumen no es asesoramiento jurídico. Lo que se aplica son los textos completos de las licencias que figuran abajo.
- `web.open.note.download`: Las herramientas de prueba de concepto de abajo están bajo GPL-2.0 o posterior. La notación que dibujan está bajo la licencia PostgreSQL. No necesita estas herramientas para usar SBN.
- `web.open.note.standard`: Todo lo que contiene el estándar está bajo la licencia PostgreSQL. Puede usarlo, copiarlo, modificarlo y compartirlo, sin coste ni acuerdo. Conserve con él el aviso de derechos de autor y el texto de la licencia.
- `web.theme.forest`: Bosque
- `web.theme.graphite`: Grafito
- `shell.display.forest`: Bosque
- `shell.display.graphite`: Grafito
- `shell.about.licence`: Las herramientas de prueba de concepto de SBN son software libre bajo GPL-2.0-or-later. La notación SBN es abierta bajo la licencia PostgreSQL. SBN está patrocinado por ScratchBird Software Inc. ScratchWeaver, la edición comercial, añade colaboración, uso compartido de diseños en vivo, conectores administrados, plantillas y más formatos de salida, con los mismos menús.

*ja*
- `web.project.bar`: 表記法は {notation} のもとで公開されています。概念実証ツールは {licence} の自由ソフトウェアです。支援: {sponsor}
- `web.project.notation`: PostgreSQL ライセンス
- `web.footer.licence`: 表記法: PostgreSQL ライセンス。概念実証ツール: GPL-2.0 以降
- `web.home.model.title`: 1 つのモデルから、たくさんの図
- `web.home.model.text`: このファイル 1 つに、購買プロセスで誰が何をするかという事実を 1 回だけ書きます。そこから {count} 種類のビューを描きます。ここではそのうち 3 つを示します。
- `web.home.model.label`: 共有ファイルの一部
- `web.home.range.title`: さまざまな仕事のための図
- `web.home.range.text`: 下の図はどれも、シンプルなテキストファイルから描かれています。ビジネスモデルキャンバス、組織図、ソフトウェア、データ、グラフ、計画、エンジニアリングモデルなどがあります。
- `web.home.range.all`: すべての図の種類を見る
- `web.home.tools.title`: 3 つの概念実証ツール
- `web.home.tools.text`: これらのツールは、表記法が実際に動く様子を示します。使い方はこれだけではありません。誰でも自分のツールを作れます。
- `web.home.designer.title`: ビジュアルデザイナー
- `web.home.designer.text`: 図またはテキストを変更します。変更はもう一方にすぐ反映されます。
- `web.home.viewer.title`: ビューア
- `web.home.viewer.text`: ファイルを開いて見て回れます。図のどの部分でも、その元のソースを読めます。
- `web.home.verifier.title`: 検証ツール
- `web.home.verifier.text`: ファイルをルールに照らして確認します。直す必要のある行がメッセージで示されます。
- `web.home.verifier.label`: 間違いが 1 つある小さなファイル
- `web.home.verifier.explain`: 検証ツールは {line} 行目を示し、そこで何を期待していたかを伝えます。
- `web.home.open.viewer`: ビューアを開く
- `web.home.open.verifier`: 検証ツールを開く
- `web.home.open.title`: オープンなもの
- `web.home.open.notation.title`: 表記法とその要件
- `web.home.open.notation.text`: standard フォルダーの内容はすべて PostgreSQL ライセンスのもとにあります。言語、図の種類ごとのルール、テストケースが含まれます。料金も契約も不要で、使用、複製、変更、共有ができます。著作権表示とライセンス文は一緒に残してください。
- `web.home.open.tools.title`: 概念実証ツール
- `web.home.open.tools.text`: ビューア、ビジュアルデザイナー、検証ツール、そして SBN 自身のドキュメント、例、Web サイトのコードは、GPL-2.0 以降の自由ソフトウェアです。表記法が動く様子を示すものです。
- `web.home.open.own.title`: 自分のツールを作る
- `web.home.open.own.text`: 表記法はあなたのツールに制限を設けず、ライセンスも自由に選べます。SBN のツールからコピーしたコードは GPL のままです。
- `web.home.open.more`: ライセンスのページ全体を読む
- `web.licence.summary.title`: 要点
- `web.licence.summary.notation`: standard フォルダーにある表記法とその要件は、PostgreSQL ライセンスのもとにあります。著作権表示とライセンス文を残せば、誰でも料金や契約なしで使用、複製、変更、共有できます。
- `web.licence.summary.tools`: 概念実証ツール（ビューア、ビジュアルデザイナー、検証ツール）と、SBN 自身のドキュメント、例、Web サイトのコードは、GPL-2.0 以降のもとにあります。
- `web.licence.summary.own`: 誰でも、どのようなライセンスでも、SBN 用の自分のツールを作れます。SBN のツールからコピーしたコードは GPL のままです。
- `web.licence.summary.note`: この要約は法的助言ではありません。適用されるのは、以下のライセンス全文です。
- `web.open.note.download`: 以下の概念実証ツールは GPL-2.0 以降のもとにあります。これらが描く表記法は PostgreSQL ライセンスのもとにあります。SBN を使うのに、これらのツールは必須ではありません。
- `web.open.note.standard`: 標準に含まれるものはすべて PostgreSQL ライセンスのもとにあります。料金も契約も不要で、使用、複製、変更、共有ができます。著作権表示とライセンス文は一緒に残してください。
- `web.theme.forest`: フォレスト
- `web.theme.graphite`: グラファイト
- `shell.display.forest`: フォレスト
- `shell.display.graphite`: グラファイト
- `shell.about.licence`: SBN の概念実証ツールは、GPL-2.0-or-later のもとで公開されている自由ソフトウェアです。SBN の表記法は PostgreSQL ライセンスのもとで公開されています。SBN は ScratchBird Software Inc. が支援しています。ScratchWeaver では、同じメニューのまま、共同作業、レイアウトのライブ共有、管理されたコネクタ、テンプレート、より多くの出力形式を利用できます。

*zh-Hans*
- `web.project.bar`: 该记法按 {notation} 开放。概念验证工具是依据 {licence} 的自由软件。赞助方：{sponsor}
- `web.project.notation`: PostgreSQL 许可证
- `web.footer.licence`: 记法：PostgreSQL 许可证。概念验证工具：GPL-2.0 或更高版本
- `web.home.model.title`: 一个模型，多种图
- `web.home.model.text`: 这一个文件只写一次事实：采购流程中谁做什么。然后它用 {count} 种不同的视图画出来。这里展示其中三种。
- `web.home.model.label`: 共享文件的一部分
- `web.home.range.title`: 适用于多种工作的图
- `web.home.range.text`: 下面每幅图都由一个纯文本文件画出。其中有商业模式画布、组织结构图、软件、数据、图表、计划和工程模型。
- `web.home.range.all`: 查看所有图表类型
- `web.home.tools.title`: 三个概念验证工具
- `web.home.tools.text`: 这些工具展示该记法的实际运行。它们不是使用该记法的唯一方式：任何人都可以制作自己的工具。
- `web.home.designer.title`: 可视化设计器
- `web.home.designer.text`: 修改图或文本。每一处改动都会显示在另一侧。
- `web.home.viewer.title`: 查看器
- `web.home.viewer.text`: 打开文件，四处看看。可以读到图中任何部分背后的源文本。
- `web.home.verifier.title`: 验证器
- `web.home.verifier.text`: 按规则检查文件。消息会指出需要修改的那一行。
- `web.home.verifier.label`: 有一处错误的小文件
- `web.home.verifier.explain`: 验证器指出第 {line} 行，并说明那里应该是什么。
- `web.home.open.viewer`: 打开查看器
- `web.home.open.verifier`: 打开验证器
- `web.home.open.title`: 哪些是开放的
- `web.home.open.notation.title`: 记法及其要求
- `web.home.open.notation.text`: standard 文件夹中的全部内容都按 PostgreSQL 许可证提供：语言、每种图表类型的规则和测试用例。无需付费，也无需签订协议，即可使用、复制、修改和分享。请随附保留版权声明和许可证文本。
- `web.home.open.tools.title`: 概念验证工具
- `web.home.open.tools.text`: 查看器、可视化设计器和验证器，以及 SBN 自己的文档、示例和网站代码，都是依据 GPL-2.0 或更高版本的自由软件。它们展示该记法的实际运行。
- `web.home.open.own.title`: 制作自己的工具
- `web.home.open.own.text`: 该记法不限制你的工具，它们可以使用任何许可证。从 SBN 工具中复制的代码仍然遵循 GPL。
- `web.home.open.more`: 阅读完整的许可证页面
- `web.licence.summary.title`: 简而言之
- `web.licence.summary.notation`: standard 文件夹中的记法及其要求按 PostgreSQL 许可证提供。只要保留版权声明和许可证文本，任何人都可以免费、无需协议地使用、复制、修改和分享。
- `web.licence.summary.tools`: 概念验证工具（查看器、可视化设计器和验证器）以及 SBN 自己的文档、示例和网站代码，按 GPL-2.0 或更高版本提供。
- `web.licence.summary.own`: 任何人都可以为 SBN 制作自己的工具，并使用任何许可证。从 SBN 工具中复制的代码仍然遵循 GPL。
- `web.licence.summary.note`: 本摘要不构成法律意见。适用的是下面的完整许可证文本。
- `web.open.note.download`: 下面的概念验证工具按 GPL-2.0 或更高版本提供。它们所画的记法按 PostgreSQL 许可证提供。使用 SBN 并不一定需要这些工具。
- `web.open.note.standard`: 标准中的全部内容都按 PostgreSQL 许可证提供。无需付费，也无需签订协议，即可使用、复制、修改和分享。请随附保留版权声明和许可证文本。
- `web.theme.forest`: 森林
- `web.theme.graphite`: 石墨
- `shell.display.forest`: 森林
- `shell.display.graphite`: 石墨
- `shell.about.licence`: SBN 的概念验证工具是依据 GPL-2.0-or-later 的自由软件。SBN 记法按 PostgreSQL 许可证开放。SBN 由 ScratchBird Software Inc. 赞助。ScratchWeaver在相同菜单的基础上增加了协作、实时布局共享、托管连接器、模板和更多输出格式。

*zh-Hant*
- `web.project.bar`: 此記法依 {notation} 開放。概念驗證工具是依 {licence} 授權的自由軟體。贊助者：{sponsor}
- `web.project.notation`: PostgreSQL 授權條款
- `web.footer.licence`: 記法：PostgreSQL 授權條款。概念驗證工具：GPL-2.0 或更新版本
- `web.home.model.title`: 一個模型，多種圖
- `web.home.model.text`: 這一個檔案只寫一次事實：採購流程中誰做什麼。然後它用 {count} 種不同的檢視畫出來。這裡展示其中三種。
- `web.home.model.label`: 共用檔案的一部分
- `web.home.range.title`: 適用於多種工作的圖
- `web.home.range.text`: 下面每幅圖都由一個純文字檔畫出。其中有商業模式圖、組織圖、軟體、資料、圖表、計畫和工程模型。
- `web.home.range.all`: 查看所有圖表類型
- `web.home.tools.title`: 三個概念驗證工具
- `web.home.tools.text`: 這些工具展示此記法的實際運作。它們不是使用此記法的唯一方式：任何人都可以製作自己的工具。
- `web.home.designer.title`: 視覺化設計工具
- `web.home.designer.text`: 修改圖或文字。每一處變更都會顯示在另一側。
- `web.home.viewer.title`: 檢視器
- `web.home.viewer.text`: 開啟檔案，四處看看。可以讀到圖中任何部分背後的原始碼。
- `web.home.verifier.title`: 驗證器
- `web.home.verifier.text`: 依規則檢查檔案。訊息會指出需要修改的那一行。
- `web.home.verifier.label`: 有一處錯誤的小檔案
- `web.home.verifier.explain`: 驗證器指出第 {line} 行，並說明那裡應該是什麼。
- `web.home.open.viewer`: 開啟檢視器
- `web.home.open.verifier`: 開啟驗證器
- `web.home.open.title`: 哪些是開放的
- `web.home.open.notation.title`: 記法及其要求
- `web.home.open.notation.text`: standard 資料夾中的全部內容都依 PostgreSQL 授權條款提供：語言、每種圖表類型的規則和測試案例。無需付費，也無需簽訂協議，即可使用、複製、修改和分享。請隨附保留著作權聲明和授權條款文字。
- `web.home.open.tools.title`: 概念驗證工具
- `web.home.open.tools.text`: 檢視器、視覺化設計工具和驗證器，以及 SBN 自己的文件、範例和網站程式碼，都是依 GPL-2.0 或更新版本授權的自由軟體。它們展示此記法的實際運作。
- `web.home.open.own.title`: 製作自己的工具
- `web.home.open.own.text`: 此記法不限制你的工具，它們可以使用任何授權條款。從 SBN 工具複製的程式碼仍然遵循 GPL。
- `web.home.open.more`: 閱讀完整的授權條款頁面
- `web.licence.summary.title`: 簡而言之
- `web.licence.summary.notation`: standard 資料夾中的記法及其要求依 PostgreSQL 授權條款提供。只要保留著作權聲明和授權條款文字，任何人都可以免費、無需協議地使用、複製、修改和分享。
- `web.licence.summary.tools`: 概念驗證工具（檢視器、視覺化設計工具和驗證器）以及 SBN 自己的文件、範例和網站程式碼，依 GPL-2.0 或更新版本提供。
- `web.licence.summary.own`: 任何人都可以為 SBN 製作自己的工具，並使用任何授權條款。從 SBN 工具複製的程式碼仍然遵循 GPL。
- `web.licence.summary.note`: 本摘要不構成法律意見。適用的是下面的完整授權條款文字。
- `web.open.note.download`: 下面的概念驗證工具依 GPL-2.0 或更新版本提供。它們所畫的記法依 PostgreSQL 授權條款提供。使用 SBN 並不一定需要這些工具。
- `web.open.note.standard`: 標準中的全部內容都依 PostgreSQL 授權條款提供。無需付費，也無需簽訂協議，即可使用、複製、修改和分享。請隨附保留著作權聲明和授權條款文字。
- `web.theme.forest`: 森林
- `web.theme.graphite`: 石墨
- `shell.display.forest`: 森林
- `shell.display.graphite`: 石墨
- `shell.about.licence`: SBN 的概念驗證工具是依 GPL-2.0-or-later 授權的自由軟體。SBN 記法依 PostgreSQL 授權條款開放。SBN 由 ScratchBird Software Inc. 贊助。ScratchWeaver以相同的功能表提供共同作業、即時版面配置共用、受管理的連接器、範本和更多輸出格式。

*ko*
- `web.project.bar`: 표기법은 {notation}에 따라 공개되어 있습니다. 개념 증명 도구는 {licence}에 따른 자유 소프트웨어입니다. 후원: {sponsor}
- `web.project.notation`: PostgreSQL 라이선스
- `web.footer.licence`: 표기법: PostgreSQL 라이선스. 개념 증명 도구: GPL-2.0 이상
- `web.home.model.title`: 하나의 모델, 여러 그림
- `web.home.model.text`: 이 파일 하나에 구매 과정에서 누가 무엇을 하는지를 한 번만 적습니다. 그런 다음 {count}가지 서로 다른 뷰로 그립니다. 여기에는 그중 세 가지를 보여 줍니다.
- `web.home.model.label`: 공유 파일의 일부
- `web.home.range.title`: 다양한 일을 위한 그림
- `web.home.range.text`: 아래 그림은 모두 간단한 텍스트 파일로 그린 것입니다. 비즈니스 모델 캔버스, 조직도, 소프트웨어, 데이터, 차트, 계획, 엔지니어링 모델이 있습니다.
- `web.home.range.all`: 모든 다이어그램 유형 보기
- `web.home.tools.title`: 개념 증명 도구 세 가지
- `web.home.tools.text`: 이 도구들은 표기법이 실제로 동작하는 모습을 보여 줍니다. 이것이 유일한 사용법은 아닙니다. 누구나 자신의 도구를 만들 수 있습니다.
- `web.home.designer.title`: 비주얼 디자이너
- `web.home.designer.text`: 그림이나 텍스트를 바꾸세요. 바꾼 내용은 다른 쪽에 바로 나타납니다.
- `web.home.viewer.title`: 뷰어
- `web.home.viewer.text`: 파일을 열고 둘러보세요. 그림의 어느 부분이든 그 뒤에 있는 소스를 읽을 수 있습니다.
- `web.home.verifier.title`: 검증기
- `web.home.verifier.text`: 파일이 규칙에 맞는지 확인합니다. 고쳐야 할 줄을 메시지가 알려 줍니다.
- `web.home.verifier.label`: 실수가 하나 있는 작은 파일
- `web.home.verifier.explain`: 검증기는 {line}번째 줄을 가리키며 그곳에서 무엇을 기대했는지 알려 줍니다.
- `web.home.open.viewer`: 뷰어 열기
- `web.home.open.verifier`: 검증기 열기
- `web.home.open.title`: 무엇이 공개되어 있나요
- `web.home.open.notation.title`: 표기법과 그 요구 사항
- `web.home.open.notation.text`: standard 폴더의 모든 내용은 PostgreSQL 라이선스에 따릅니다. 언어, 다이어그램 유형별 규칙, 테스트 사례가 포함됩니다. 비용이나 계약 없이 사용, 복사, 수정, 공유할 수 있습니다. 저작권 고지와 라이선스 문구는 함께 유지해 주세요.
- `web.home.open.tools.title`: 개념 증명 도구
- `web.home.open.tools.text`: 뷰어, 비주얼 디자이너, 검증기와 SBN 자체의 문서, 예제, 웹사이트 코드는 GPL-2.0 이상에 따른 자유 소프트웨어입니다. 표기법이 동작하는 모습을 보여 줍니다.
- `web.home.open.own.title`: 나만의 도구 만들기
- `web.home.open.own.text`: 표기법은 여러분의 도구에 어떤 제한도 두지 않으며, 어떤 라이선스든 쓸 수 있습니다. SBN 도구에서 복사한 코드는 계속 GPL을 따릅니다.
- `web.home.open.more`: 라이선스 전체 페이지 읽기
- `web.licence.summary.title`: 요약
- `web.licence.summary.notation`: standard 폴더에 있는 표기법과 그 요구 사항은 PostgreSQL 라이선스에 따릅니다. 저작권 고지와 라이선스 문구를 함께 두면 누구나 비용이나 계약 없이 사용, 복사, 수정, 공유할 수 있습니다.
- `web.licence.summary.tools`: 개념 증명 도구(뷰어, 비주얼 디자이너, 검증기)와 SBN 자체의 문서, 예제, 웹사이트 코드는 GPL-2.0 이상에 따릅니다.
- `web.licence.summary.own`: 누구나 SBN용 도구를 직접 만들 수 있으며 어떤 라이선스든 쓸 수 있습니다. SBN 도구에서 복사한 코드는 계속 GPL을 따릅니다.
- `web.licence.summary.note`: 이 요약은 법률 자문이 아닙니다. 적용되는 것은 아래의 라이선스 전문입니다.
- `web.open.note.download`: 아래의 개념 증명 도구는 GPL-2.0 이상에 따릅니다. 이 도구가 그리는 표기법은 PostgreSQL 라이선스에 따릅니다. SBN을 쓰는 데 이 도구가 꼭 필요하지는 않습니다.
- `web.open.note.standard`: 표준에 포함된 모든 내용은 PostgreSQL 라이선스에 따릅니다. 비용이나 계약 없이 사용, 복사, 수정, 공유할 수 있습니다. 저작권 고지와 라이선스 문구는 함께 유지해 주세요.
- `web.theme.forest`: 숲
- `web.theme.graphite`: 흑연
- `shell.display.forest`: 숲
- `shell.display.graphite`: 흑연
- `shell.about.licence`: SBN의 개념 증명 도구는 GPL-2.0-or-later에 따른 자유 소프트웨어입니다. SBN 표기법은 PostgreSQL 라이선스에 따라 공개되어 있습니다. SBN은 ScratchBird Software Inc.가 후원합니다. ScratchWeaver는 동일한 메뉴에 공동 작업, 실시간 레이아웃 공유, 관리형 커넥터, 템플릿 및 더 많은 출력 형식을 추가합니다.

*cs*
- `web.project.bar`: Notace je otevřená pod licencí {notation}. Nástroje typu proof of concept jsou svobodný software pod licencí {licence}. Sponzoruje {sponsor}
- `web.project.notation`: licencí PostgreSQL
- `web.footer.licence`: Notace: licence PostgreSQL. Nástroje proof of concept: GPL-2.0 nebo novější
- `web.home.model.title`: Jeden model, mnoho obrázků
- `web.home.model.text`: Tento jediný soubor uvádí fakta jen jednou: kdo co dělá v nákupním procesu. Pak je vykreslí v {count} různých pohledech. Tři z nich vidíte zde.
- `web.home.model.label`: Část společného souboru
- `web.home.range.title`: Obrázky pro mnoho druhů práce
- `web.home.range.text`: Každý obrázek níže je nakreslen z prostého textového souboru. Najdete mezi nimi plátno obchodního modelu, organizační schéma, software, data, graf, plán a inženýrský model.
- `web.home.range.all`: Zobrazit všechny typy diagramů
- `web.home.tools.title`: Tři nástroje typu proof of concept
- `web.home.tools.text`: Tyto nástroje ukazují, že notace funguje. Nejsou jediným způsobem, jak ji používat: každý si může vytvořit vlastní.
- `web.home.designer.title`: Vizuální návrhář
- `web.home.designer.text`: Změňte obrázek nebo text. Každá změna se objeví i na druhé straně.
- `web.home.viewer.title`: Prohlížeč
- `web.home.viewer.text`: Otevřete soubor a rozhlédněte se. Přečtěte si zdroj kterékoli části obrázku.
- `web.home.verifier.title`: Ověřovač
- `web.home.verifier.text`: Zkontrolujte soubor podle pravidel. Zpráva ukáže řádek, který je třeba opravit.
- `web.home.verifier.label`: Malý soubor s jednou chybou
- `web.home.verifier.explain`: Ověřovač ukáže na řádek {line} a řekne, co tam očekával.
- `web.home.open.viewer`: Otevřít prohlížeč
- `web.home.open.verifier`: Otevřít ověřovač
- `web.home.open.title`: Co je otevřené
- `web.home.open.notation.title`: Notace a její požadavky
- `web.home.open.notation.text`: Vše ve složce standard je pod licencí PostgreSQL: jazyk, pravidla pro každý typ diagramu a testovací případy. Můžete to používat, kopírovat, měnit a sdílet bez poplatku a bez smlouvy. Oznámení o autorských právech a text licence ponechte s ním.
- `web.home.open.tools.title`: Nástroje typu proof of concept
- `web.home.open.tools.text`: Prohlížeč, vizuální návrhář a ověřovač spolu s vlastní dokumentací, příklady a kódem webu SBN jsou svobodný software pod licencí GPL-2.0 nebo novější. Ukazují, že notace funguje.
- `web.home.open.own.title`: Vytvořte si vlastní nástroje
- `web.home.open.own.text`: Notace nijak neomezuje vaše nástroje a mohou mít libovolnou licenci. Kód zkopírovaný z nástrojů SBN zůstává pod licencí GPL.
- `web.home.open.more`: Přečíst si celou stránku o licenci
- `web.licence.summary.title`: Stručně
- `web.licence.summary.notation`: Notace a její požadavky ve složce standard jsou pod licencí PostgreSQL. Kdokoli je smí bez poplatku a bez smlouvy používat, kopírovat, měnit a sdílet, pokud s nimi zůstane oznámení o autorských právech a text licence.
- `web.licence.summary.tools`: Nástroje typu proof of concept (prohlížeč, vizuální návrhář a ověřovač) a vlastní dokumentace, příklady a kód webu SBN jsou pod licencí GPL-2.0 nebo novější.
- `web.licence.summary.own`: Kdokoli může vytvořit vlastní nástroje pro SBN pod libovolnou licencí. Kód zkopírovaný z nástrojů SBN zůstává pod licencí GPL.
- `web.licence.summary.note`: Toto shrnutí není právní poradenství. Platí úplná znění licencí uvedená níže.
- `web.open.note.download`: Nástroje typu proof of concept níže jsou pod licencí GPL-2.0 nebo novější. Notace, kterou kreslí, je pod licencí PostgreSQL. K používání SBN tyto nástroje nepotřebujete.
- `web.open.note.standard`: Vše ve standardu je pod licencí PostgreSQL. Můžete to používat, kopírovat, měnit a sdílet bez poplatku a bez smlouvy. Oznámení o autorských právech a text licence ponechte s ním.
- `web.theme.forest`: Les
- `web.theme.graphite`: Grafit
- `shell.display.forest`: Les
- `shell.display.graphite`: Grafit
- `shell.about.licence`: Nástroje SBN typu proof of concept jsou svobodný software pod licencí GPL-2.0-or-later. Notace SBN je otevřená pod licencí PostgreSQL. SBN sponzoruje ScratchBird Software Inc. ScratchWeaver, komerční edice, přidává spolupráci, sdílení rozvržení naživo, spravované konektory, šablony a další výstupní formáty se stejnými nabídkami.

*id*
- `web.project.bar`: Notasi ini terbuka di bawah {notation}. Alat pembuktian konsep adalah perangkat lunak bebas di bawah {licence}. Disponsori oleh {sponsor}
- `web.project.notation`: Lisensi PostgreSQL
- `web.footer.licence`: Notasi: Lisensi PostgreSQL. Alat pembuktian konsep: GPL-2.0 atau yang lebih baru
- `web.home.model.title`: Satu model, banyak gambar
- `web.home.model.text`: Satu berkas ini menyatakan fakta sekali saja: siapa melakukan apa dalam proses pembelian. Lalu berkas itu menggambarnya dalam {count} tampilan berbeda. Tiga di antaranya ditampilkan di sini.
- `web.home.model.label`: Bagian dari berkas bersama
- `web.home.range.title`: Gambar untuk berbagai jenis pekerjaan
- `web.home.range.text`: Setiap gambar di bawah dibuat dari berkas teks biasa. Ada kanvas model bisnis, bagan organisasi, perangkat lunak, data, grafik, rencana, dan model rekayasa.
- `web.home.range.all`: Lihat semua jenis diagram
- `web.home.tools.title`: Tiga alat pembuktian konsep
- `web.home.tools.text`: Alat-alat ini memperlihatkan notasi bekerja. Ini bukan satu-satunya cara memakainya: siapa pun boleh membuat alatnya sendiri.
- `web.home.designer.title`: Perancang visual
- `web.home.designer.text`: Ubah gambar atau teksnya. Setiap perubahan muncul di sisi lainnya.
- `web.home.viewer.title`: Penampil
- `web.home.viewer.text`: Buka berkas dan lihat-lihat. Baca sumber di balik bagian mana pun dari gambar.
- `web.home.verifier.title`: Pemverifikasi
- `web.home.verifier.text`: Periksa berkas menurut aturan. Sebuah pesan menunjuk baris yang perlu diperbaiki.
- `web.home.verifier.label`: Berkas kecil dengan satu kesalahan
- `web.home.verifier.explain`: Pemverifikasi menunjuk baris {line} dan menyebut apa yang diharapkan di sana.
- `web.home.open.viewer`: Buka penampil
- `web.home.open.verifier`: Buka pemverifikasi
- `web.home.open.title`: Apa yang terbuka
- `web.home.open.notation.title`: Notasi dan persyaratannya
- `web.home.open.notation.text`: Semua yang ada di folder standard berada di bawah Lisensi PostgreSQL: bahasanya, aturan untuk setiap jenis diagram, dan kasus ujinya. Gunakan, salin, ubah, dan bagikan tanpa biaya dan tanpa perjanjian. Sertakan pemberitahuan hak cipta dan teks lisensi bersamanya.
- `web.home.open.tools.title`: Alat pembuktian konsep
- `web.home.open.tools.text`: Penampil, perancang visual, dan pemverifikasi, bersama dokumentasi, contoh, dan kode situs web SBN sendiri, adalah perangkat lunak bebas di bawah GPL-2.0 atau yang lebih baru. Semuanya memperlihatkan notasi bekerja.
- `web.home.open.own.title`: Buat alat Anda sendiri
- `web.home.open.own.text`: Notasi tidak membatasi alat Anda, dan alat itu boleh memakai lisensi apa pun. Kode yang Anda salin dari alat SBN tetap berada di bawah GPL.
- `web.home.open.more`: Baca halaman lisensi selengkapnya
- `web.licence.summary.title`: Singkatnya
- `web.licence.summary.notation`: Notasi dan persyaratannya, di folder standard, berada di bawah Lisensi PostgreSQL. Siapa pun boleh menggunakan, menyalin, mengubah, dan membagikannya tanpa biaya atau perjanjian, asalkan pemberitahuan hak cipta dan teks lisensi tetap menyertainya.
- `web.licence.summary.tools`: Alat pembuktian konsep (penampil, perancang visual, dan pemverifikasi), serta dokumentasi, contoh, dan kode situs web SBN sendiri, berada di bawah GPL-2.0 atau yang lebih baru.
- `web.licence.summary.own`: Siapa pun boleh membuat alat sendiri untuk SBN, dengan lisensi apa pun. Kode yang disalin dari alat SBN tetap berada di bawah GPL.
- `web.licence.summary.note`: Ringkasan ini bukan nasihat hukum. Yang berlaku adalah teks lengkap lisensi di bawah ini.
- `web.open.note.download`: Alat pembuktian konsep di bawah ini berada di bawah GPL-2.0 atau yang lebih baru. Notasi yang digambarnya berada di bawah Lisensi PostgreSQL. Anda tidak perlu alat ini untuk memakai SBN.
- `web.open.note.standard`: Semua yang ada dalam standar berada di bawah Lisensi PostgreSQL. Gunakan, salin, ubah, dan bagikan tanpa biaya dan tanpa perjanjian. Sertakan pemberitahuan hak cipta dan teks lisensi bersamanya.
- `web.theme.forest`: Hutan
- `web.theme.graphite`: Grafit
- `shell.display.forest`: Hutan
- `shell.display.graphite`: Grafit
- `shell.about.licence`: Alat pembuktian konsep SBN adalah perangkat lunak bebas di bawah GPL-2.0-or-later. Notasi SBN terbuka di bawah Lisensi PostgreSQL. SBN disponsori oleh ScratchBird Software Inc. ScratchWeaver, edisi komersial, menambahkan kolaborasi, berbagi tata letak langsung, konektor terkelola, templat, dan lebih banyak format keluaran dengan menu yang sama.

*it*
- `web.project.bar`: La notazione è aperta con la {notation}. Gli strumenti di prova di fattibilità sono software libero con {licence}. Sponsorizzato da {sponsor}
- `web.project.notation`: Licenza PostgreSQL
- `web.footer.licence`: Notazione: licenza PostgreSQL. Strumenti di prova di fattibilità: GPL-2.0 o successiva
- `web.home.model.title`: Un modello, tante immagini
- `web.home.model.text`: Questo unico file dichiara i fatti una volta sola: chi fa che cosa in un processo di acquisto. Poi li disegna in {count} viste diverse. Qui ne vedi tre.
- `web.home.model.label`: Parte del file condiviso
- `web.home.range.title`: Immagini per molti tipi di lavoro
- `web.home.range.text`: Ogni immagine qui sotto è disegnata da un semplice file di testo. Ci sono una tela del modello di business, un organigramma, software, dati, un grafico, un piano e un modello di ingegneria.
- `web.home.range.all`: Vedi tutti i tipi di diagramma
- `web.home.tools.title`: Tre strumenti di prova di fattibilità
- `web.home.tools.text`: Questi strumenti mostrano la notazione al lavoro. Non sono l’unico modo di usarla: chiunque può creare i propri.
- `web.home.designer.title`: Progettista visuale
- `web.home.designer.text`: Modifica l’immagine o il testo. Ogni modifica compare anche dall’altra parte.
- `web.home.viewer.title`: Visualizzatore
- `web.home.viewer.text`: Apri un file e dai un’occhiata. Leggi il sorgente dietro ogni parte dell’immagine.
- `web.home.verifier.title`: Verificatore
- `web.home.verifier.text`: Controlla un file in base alle regole. Un messaggio indica la riga da correggere.
- `web.home.verifier.label`: Un piccolo file con un errore
- `web.home.verifier.explain`: Il verificatore indica la riga {line} e dice che cosa si aspettava lì.
- `web.home.open.viewer`: Apri il visualizzatore
- `web.home.open.verifier`: Apri il verificatore
- `web.home.open.title`: Che cosa è aperto
- `web.home.open.notation.title`: La notazione e i suoi requisiti
- `web.home.open.notation.text`: Tutto ciò che si trova nella cartella standard è con licenza PostgreSQL: il linguaggio, le regole di ogni tipo di diagramma e i casi di prova. Puoi usarlo, copiarlo, modificarlo e condividerlo, senza costi e senza accordi. Conserva con esso l’avviso di copyright e il testo della licenza.
- `web.home.open.tools.title`: Gli strumenti di prova di fattibilità
- `web.home.open.tools.text`: Il visualizzatore, il progettista visuale e il verificatore, con la documentazione, gli esempi e il codice del sito di SBN, sono software libero con GPL-2.0 o successiva. Mostrano la notazione al lavoro.
- `web.home.open.own.title`: Crea i tuoi strumenti
- `web.home.open.own.text`: La notazione non pone limiti ai tuoi strumenti, che possono usare qualsiasi licenza. Il codice copiato dagli strumenti SBN resta sotto GPL.
- `web.home.open.more`: Leggi la pagina completa sulla licenza
- `web.licence.summary.title`: In breve
- `web.licence.summary.notation`: La notazione e i suoi requisiti, nella cartella standard, sono con licenza PostgreSQL. Chiunque può usarli, copiarli, modificarli e condividerli senza costi o accordi, se restano con essi l’avviso di copyright e il testo della licenza.
- `web.licence.summary.tools`: Gli strumenti di prova di fattibilità (visualizzatore, progettista visuale e verificatore), e la documentazione, gli esempi e il codice del sito di SBN, sono con GPL-2.0 o successiva.
- `web.licence.summary.own`: Chiunque può creare i propri strumenti per SBN, con qualsiasi licenza. Il codice copiato dagli strumenti SBN resta sotto GPL.
- `web.licence.summary.note`: Questo riassunto non è una consulenza legale. Valgono i testi completi delle licenze riportati sotto.
- `web.open.note.download`: Gli strumenti di prova di fattibilità qui sotto sono con GPL-2.0 o successiva. La notazione che disegnano è con licenza PostgreSQL. Non servono questi strumenti per usare SBN.
- `web.open.note.standard`: Tutto ciò che è nello standard è con licenza PostgreSQL. Puoi usarlo, copiarlo, modificarlo e condividerlo, senza costi e senza accordi. Conserva con esso l’avviso di copyright e il testo della licenza.
- `web.theme.forest`: Foresta
- `web.theme.graphite`: Grafite
- `shell.display.forest`: Foresta
- `shell.display.graphite`: Grafite
- `shell.about.licence`: Gli strumenti di prova di fattibilità di SBN sono software libero con GPL-2.0-or-later. La notazione SBN è aperta con la licenza PostgreSQL. SBN è sponsorizzato da ScratchBird Software Inc. ScratchWeaver, l'edizione commerciale, aggiunge collaborazione, condivisione del layout in tempo reale, connettori gestiti, modelli e altri formati di output con gli stessi menu.

*pl*
- `web.project.bar`: Notacja jest otwarta na licencji {notation}. Narzędzia typu proof of concept to wolne oprogramowanie na licencji {licence}. Sponsor: {sponsor}
- `web.project.notation`: licencji PostgreSQL
- `web.footer.licence`: Notacja: licencja PostgreSQL. Narzędzia proof of concept: GPL-2.0 lub nowsza
- `web.home.model.title`: Jeden model, wiele obrazów
- `web.home.model.text`: Ten jeden plik podaje fakty tylko raz: kto co robi w procesie zakupów. Potem rysuje je w {count} różnych widokach. Trzy z nich widać tutaj.
- `web.home.model.label`: Fragment wspólnego pliku
- `web.home.range.title`: Obrazy do wielu rodzajów pracy
- `web.home.range.text`: Każdy obraz poniżej jest narysowany z prostego pliku tekstowego. Są wśród nich kanwa modelu biznesowego, schemat organizacyjny, oprogramowanie, dane, wykres, plan i model inżynierski.
- `web.home.range.all`: Zobacz wszystkie typy diagramów
- `web.home.tools.title`: Trzy narzędzia typu proof of concept
- `web.home.tools.text`: Te narzędzia pokazują, że notacja działa. Nie są jedynym sposobem jej używania: każdy może zrobić własne.
- `web.home.designer.title`: Projektant wizualny
- `web.home.designer.text`: Zmień obraz lub tekst. Każda zmiana pojawia się po drugiej stronie.
- `web.home.viewer.title`: Przeglądarka
- `web.home.viewer.text`: Otwórz plik i rozejrzyj się. Przeczytaj źródło dowolnej części obrazu.
- `web.home.verifier.title`: Weryfikator
- `web.home.verifier.text`: Sprawdź plik pod kątem reguł. Komunikat wskazuje wiersz do poprawienia.
- `web.home.verifier.label`: Mały plik z jednym błędem
- `web.home.verifier.explain`: Weryfikator wskazuje wiersz {line} i podaje, czego tam oczekiwał.
- `web.home.open.viewer`: Otwórz przeglądarkę
- `web.home.open.verifier`: Otwórz weryfikator
- `web.home.open.title`: Co jest otwarte
- `web.home.open.notation.title`: Notacja i jej wymagania
- `web.home.open.notation.text`: Wszystko w folderze standard jest na licencji PostgreSQL: język, reguły dla każdego typu diagramu i przypadki testowe. Możesz tego używać, kopiować, zmieniać i udostępniać, bez opłat i bez umowy. Zachowaj przy tym informację o prawach autorskich i tekst licencji.
- `web.home.open.tools.title`: Narzędzia typu proof of concept
- `web.home.open.tools.text`: Przeglądarka, projektant wizualny i weryfikator oraz własna dokumentacja, przykłady i kod strony SBN to wolne oprogramowanie na licencji GPL-2.0 lub nowszej. Pokazują, że notacja działa.
- `web.home.open.own.title`: Zrób własne narzędzia
- `web.home.open.own.text`: Notacja nie ogranicza twoich narzędzi, a mogą one mieć dowolną licencję. Kod skopiowany z narzędzi SBN pozostaje na licencji GPL.
- `web.home.open.more`: Przeczytaj całą stronę o licencji
- `web.licence.summary.title`: W skrócie
- `web.licence.summary.notation`: Notacja i jej wymagania, w folderze standard, są na licencji PostgreSQL. Każdy może ich używać, kopiować, zmieniać i udostępniać bez opłat i bez umowy, jeśli zachowa informację o prawach autorskich i tekst licencji.
- `web.licence.summary.tools`: Narzędzia proof of concept (przeglądarka, projektant wizualny i weryfikator) oraz własna dokumentacja, przykłady i kod strony SBN są na licencji GPL-2.0 lub nowszej.
- `web.licence.summary.own`: Każdy może zrobić własne narzędzia dla SBN, na dowolnej licencji. Kod skopiowany z narzędzi SBN pozostaje na licencji GPL.
- `web.licence.summary.note`: To podsumowanie nie jest poradą prawną. Obowiązują pełne teksty licencji podane poniżej.
- `web.open.note.download`: Narzędzia proof of concept poniżej są na licencji GPL-2.0 lub nowszej. Notacja, którą rysują, jest na licencji PostgreSQL. Do używania SBN nie potrzebujesz tych narzędzi.
- `web.open.note.standard`: Wszystko w standardzie jest na licencji PostgreSQL. Możesz tego używać, kopiować, zmieniać i udostępniać, bez opłat i bez umowy. Zachowaj przy tym informację o prawach autorskich i tekst licencji.
- `web.theme.forest`: Las
- `web.theme.graphite`: Grafit
- `shell.display.forest`: Las
- `shell.display.graphite`: Grafit
- `shell.about.licence`: Narzędzia SBN typu proof of concept to wolne oprogramowanie na licencji GPL-2.0-or-later. Notacja SBN jest otwarta na licencji PostgreSQL. SBN jest sponsorowany przez ScratchBird Software Inc. ScratchWeaver, wydanie komercyjne, dodaje współpracę, udostępnianie układu na żywo, zarządzane łączniki, szablony i więcej formatów wyjściowych, z tymi samymi menu.

*pt-BR*
- `web.project.bar`: A notação é aberta sob a {notation}. As ferramentas de prova de conceito são software livre sob {licence}. Patrocinado por {sponsor}
- `web.project.notation`: Licença PostgreSQL
- `web.footer.licence`: Notação: licença PostgreSQL. Ferramentas de prova de conceito: GPL-2.0 ou posterior
- `web.home.model.title`: Um modelo, várias imagens
- `web.home.model.text`: Este único arquivo declara os fatos uma só vez: quem faz o quê em um processo de compras. Depois ele os desenha em {count} visualizações diferentes. Três delas aparecem aqui.
- `web.home.model.label`: Parte do arquivo compartilhado
- `web.home.range.title`: Imagens para muitos tipos de trabalho
- `web.home.range.text`: Cada imagem abaixo é desenhada a partir de um arquivo de texto simples. Há uma tela de modelo de negócio, um organograma, software, dados, um gráfico, um plano e um modelo de engenharia.
- `web.home.range.all`: Ver todos os tipos de diagrama
- `web.home.tools.title`: Três ferramentas de prova de conceito
- `web.home.tools.text`: Estas ferramentas mostram a notação funcionando. Não são a única forma de usá-la: qualquer pessoa pode criar as suas.
- `web.home.designer.title`: Designer visual
- `web.home.designer.text`: Altere a imagem ou o texto. Cada mudança aparece do outro lado.
- `web.home.viewer.title`: Visualizador
- `web.home.viewer.text`: Abra um arquivo e explore. Leia o código-fonte por trás de qualquer parte da imagem.
- `web.home.verifier.title`: Verificador
- `web.home.verifier.text`: Verifique um arquivo com as regras. Uma mensagem aponta a linha que precisa de correção.
- `web.home.verifier.label`: Um arquivo pequeno com um erro
- `web.home.verifier.explain`: O verificador aponta a linha {line} e diz o que esperava ali.
- `web.home.open.viewer`: Abrir o visualizador
- `web.home.open.verifier`: Abrir o verificador
- `web.home.open.title`: O que é aberto
- `web.home.open.notation.title`: A notação e seus requisitos
- `web.home.open.notation.text`: Tudo na pasta standard está sob a licença PostgreSQL: a linguagem, as regras de cada tipo de diagrama e os casos de teste. Você pode usar, copiar, modificar e compartilhar, sem custo e sem acordo. Mantenha junto o aviso de direitos autorais e o texto da licença.
- `web.home.open.tools.title`: As ferramentas de prova de conceito
- `web.home.open.tools.text`: O visualizador, o designer visual e o verificador, junto com a documentação, os exemplos e o código do site do SBN, são software livre sob GPL-2.0 ou posterior. Eles mostram a notação funcionando.
- `web.home.open.own.title`: Crie suas próprias ferramentas
- `web.home.open.own.text`: A notação não impõe limite às suas ferramentas, e elas podem usar qualquer licença. O código copiado das ferramentas do SBN continua sob a GPL.
- `web.home.open.more`: Ler a página completa da licença
- `web.licence.summary.title`: Em resumo
- `web.licence.summary.notation`: A notação e seus requisitos, na pasta standard, estão sob a licença PostgreSQL. Qualquer pessoa pode usá-los, copiá-los, modificá-los e compartilhá-los sem custo ou acordo, se o aviso de direitos autorais e o texto da licença permanecerem com eles.
- `web.licence.summary.tools`: As ferramentas de prova de conceito (visualizador, designer visual e verificador), e a documentação, os exemplos e o código do site do SBN, estão sob GPL-2.0 ou posterior.
- `web.licence.summary.own`: Qualquer pessoa pode criar suas próprias ferramentas para o SBN, sob qualquer licença. O código copiado das ferramentas do SBN continua sob a GPL.
- `web.licence.summary.note`: Este resumo não é aconselhamento jurídico. O que vale são os textos completos das licenças abaixo.
- `web.open.note.download`: As ferramentas de prova de conceito abaixo estão sob GPL-2.0 ou posterior. A notação que elas desenham está sob a licença PostgreSQL. Você não precisa dessas ferramentas para usar o SBN.
- `web.open.note.standard`: Tudo no padrão está sob a licença PostgreSQL. Você pode usar, copiar, modificar e compartilhar, sem custo e sem acordo. Mantenha junto o aviso de direitos autorais e o texto da licença.
- `web.theme.forest`: Floresta
- `web.theme.graphite`: Grafite
- `shell.display.forest`: Floresta
- `shell.display.graphite`: Grafite
- `shell.about.licence`: As ferramentas de prova de conceito do SBN são software livre sob GPL-2.0-or-later. A notação SBN é aberta sob a licença PostgreSQL. O SBN é patrocinado pela ScratchBird Software Inc. ScratchWeaver, a edição comercial, acrescenta colaboração, compartilhamento de layout em tempo real, conectores gerenciados, modelos e mais formatos de saída, com os mesmos menus.

*ru*
- `web.project.bar`: Нотация открыта по лицензии {notation}. Инструменты для проверки концепции — свободное программное обеспечение по лицензии {licence}. Спонсор: {sponsor}
- `web.project.notation`: лицензии PostgreSQL
- `web.footer.licence`: Нотация: лицензия PostgreSQL. Инструменты для проверки концепции: GPL-2.0 или новее
- `web.home.model.title`: Одна модель — много картинок
- `web.home.model.text`: В этом одном файле факты записаны один раз: кто что делает в процессе закупок. Затем он рисует их в {count} разных видах. Здесь показаны три из них.
- `web.home.model.label`: Часть общего файла
- `web.home.range.title`: Картинки для самых разных задач
- `web.home.range.text`: Каждая картинка ниже нарисована по простому текстовому файлу. Среди них канва бизнес-модели, схема организации, программное обеспечение, данные, график, план и инженерная модель.
- `web.home.range.all`: Посмотреть все типы диаграмм
- `web.home.tools.title`: Три инструмента для проверки концепции
- `web.home.tools.text`: Эти инструменты показывают нотацию в работе. Это не единственный способ её использовать: каждый может сделать свои.
- `web.home.designer.title`: Визуальный конструктор
- `web.home.designer.text`: Меняйте картинку или текст. Каждое изменение появляется с другой стороны.
- `web.home.viewer.title`: Средство просмотра
- `web.home.viewer.text`: Откройте файл и осмотритесь. Читайте исходный текст любой части картинки.
- `web.home.verifier.title`: Средство проверки
- `web.home.verifier.text`: Проверьте файл по правилам. Сообщение указывает строку, которую нужно исправить.
- `web.home.verifier.label`: Небольшой файл с одной ошибкой
- `web.home.verifier.explain`: Средство проверки указывает на строку {line} и сообщает, что ожидалось в этом месте.
- `web.home.open.viewer`: Открыть средство просмотра
- `web.home.open.verifier`: Открыть средство проверки
- `web.home.open.title`: Что открыто
- `web.home.open.notation.title`: Нотация и её требования
- `web.home.open.notation.text`: Всё в папке standard распространяется по лицензии PostgreSQL: язык, правила для каждого типа диаграмм и тестовые случаи. Можно использовать, копировать, изменять и распространять без платы и без соглашения. Уведомление об авторских правах и текст лицензии нужно сохранять вместе с ним.
- `web.home.open.tools.title`: Инструменты для проверки концепции
- `web.home.open.tools.text`: Средство просмотра, визуальный конструктор и средство проверки, а также собственные документация, примеры и код сайта SBN — свободное программное обеспечение по лицензии GPL-2.0 или новее. Они показывают нотацию в работе.
- `web.home.open.own.title`: Сделайте свои инструменты
- `web.home.open.own.text`: Нотация не ограничивает ваши инструменты, и они могут иметь любую лицензию. Код, скопированный из инструментов SBN, остаётся под GPL.
- `web.home.open.more`: Читать страницу о лицензии целиком
- `web.licence.summary.title`: Коротко
- `web.licence.summary.notation`: Нотация и её требования в папке standard распространяются по лицензии PostgreSQL. Любой может использовать, копировать, изменять и распространять их без платы и соглашения, если вместе с ними сохраняются уведомление об авторских правах и текст лицензии.
- `web.licence.summary.tools`: Инструменты для проверки концепции (средство просмотра, визуальный конструктор и средство проверки), а также документация, примеры и код сайта SBN распространяются по лицензии GPL-2.0 или новее.
- `web.licence.summary.own`: Любой может сделать собственные инструменты для SBN под любой лицензией. Код, скопированный из инструментов SBN, остаётся под GPL.
- `web.licence.summary.note`: Это краткое изложение не является юридической консультацией. Действуют полные тексты лицензий, приведённые ниже.
- `web.open.note.download`: Инструменты для проверки концепции ниже распространяются по лицензии GPL-2.0 или новее. Нотация, которую они рисуют, — по лицензии PostgreSQL. Чтобы пользоваться SBN, эти инструменты не обязательны.
- `web.open.note.standard`: Всё в стандарте распространяется по лицензии PostgreSQL. Можно использовать, копировать, изменять и распространять без платы и без соглашения. Уведомление об авторских правах и текст лицензии нужно сохранять вместе с ним.
- `web.theme.forest`: Лес
- `web.theme.graphite`: Графит
- `shell.display.forest`: Лес
- `shell.display.graphite`: Графит
- `shell.about.licence`: Инструменты SBN для проверки концепции — свободное программное обеспечение по лицензии GPL-2.0-or-later. Нотация SBN открыта по лицензии PostgreSQL. SBN спонсируется ScratchBird Software Inc. ScratchWeaver, коммерческая редакция, добавляет совместную работу, общий доступ к компоновке в реальном времени, управляемые коннекторы, шаблоны и дополнительные форматы вывода при тех же меню.

*sv*
- `web.project.bar`: Notationen är öppen under {notation}. Verktygen för proof of concept är fri programvara under {licence}. Sponsrad av {sponsor}
- `web.project.notation`: PostgreSQL-licensen
- `web.footer.licence`: Notation: PostgreSQL-licensen. Verktyg för proof of concept: GPL-2.0 eller senare
- `web.home.model.title`: En modell, många bilder
- `web.home.model.text`: Den här enda filen anger fakta en gång: vem som gör vad i en inköpsprocess. Sedan ritar den upp dem i {count} olika vyer. Tre av dem visas här.
- `web.home.model.label`: Del av den gemensamma filen
- `web.home.range.title`: Bilder för många slags arbete
- `web.home.range.text`: Varje bild nedan är ritad från en vanlig textfil. Bland dem finns en affärsmodellsduk, ett organisationsschema, programvara, data, ett diagram, en plan och en teknisk modell.
- `web.home.range.all`: Se alla diagramtyper
- `web.home.tools.title`: Tre verktyg för proof of concept
- `web.home.tools.text`: De här verktygen visar notationen i funktion. De är inte det enda sättet att använda den: vem som helst får göra egna.
- `web.home.designer.title`: Visuell designer
- `web.home.designer.text`: Ändra bilden eller texten. Varje ändring syns på andra sidan.
- `web.home.viewer.title`: Visare
- `web.home.viewer.text`: Öppna en fil och titta runt. Läs källtexten bakom varje del av bilden.
- `web.home.verifier.title`: Verifierare
- `web.home.verifier.text`: Kontrollera en fil mot reglerna. Ett meddelande pekar ut raden som behöver rättas.
- `web.home.verifier.label`: En liten fil med ett fel
- `web.home.verifier.explain`: Verifieraren pekar på rad {line} och säger vad den väntade sig där.
- `web.home.open.viewer`: Öppna visaren
- `web.home.open.verifier`: Öppna verifieraren
- `web.home.open.title`: Vad som är öppet
- `web.home.open.notation.title`: Notationen och dess krav
- `web.home.open.notation.text`: Allt i mappen standard står under PostgreSQL-licensen: språket, reglerna för varje diagramtyp och testfallen. Du får använda, kopiera, ändra och dela det, utan avgift och utan avtal. Behåll upphovsrättsmeddelandet och licenstexten tillsammans med det.
- `web.home.open.tools.title`: Verktygen för proof of concept
- `web.home.open.tools.text`: Visaren, den visuella designern och verifieraren, med SBN:s egen dokumentation, exempel och webbplatskod, är fri programvara under GPL-2.0 eller senare. De visar notationen i funktion.
- `web.home.open.own.title`: Gör egna verktyg
- `web.home.open.own.text`: Notationen sätter inga gränser för dina verktyg, och de får ha vilken licens som helst. Kod som du kopierar från SBN:s verktyg förblir under GPL.
- `web.home.open.more`: Läs hela licenssidan
- `web.licence.summary.title`: Kort sagt
- `web.licence.summary.notation`: Notationen och dess krav, i mappen standard, står under PostgreSQL-licensen. Vem som helst får använda, kopiera, ändra och dela dem utan avgift eller avtal, om upphovsrättsmeddelandet och licenstexten följer med.
- `web.licence.summary.tools`: Verktygen för proof of concept (visare, visuell designer och verifierare) samt SBN:s egen dokumentation, exempel och webbplatskod står under GPL-2.0 eller senare.
- `web.licence.summary.own`: Vem som helst får göra egna verktyg för SBN, under vilken licens som helst. Kod som kopieras från SBN:s verktyg förblir under GPL.
- `web.licence.summary.note`: Den här sammanfattningen är inte juridisk rådgivning. Det som gäller är de fullständiga licenstexterna nedan.
- `web.open.note.download`: Verktygen för proof of concept nedan står under GPL-2.0 eller senare. Notationen de ritar står under PostgreSQL-licensen. Du behöver inte dessa verktyg för att använda SBN.
- `web.open.note.standard`: Allt i standarden står under PostgreSQL-licensen. Du får använda, kopiera, ändra och dela det, utan avgift och utan avtal. Behåll upphovsrättsmeddelandet och licenstexten tillsammans med det.
- `web.theme.forest`: Skog
- `web.theme.graphite`: Grafit
- `shell.display.forest`: Skog
- `shell.display.graphite`: Grafit
- `shell.about.licence`: SBN:s verktyg för proof of concept är fri programvara under GPL-2.0-or-later. SBN-notationen är öppen under PostgreSQL-licensen. SBN sponsras av ScratchBird Software Inc. ScratchWeaver, den kommersiella utgåvan, lägger till samarbete, delning av layout i realtid, hanterade anslutningar, mallar och fler utdataformat med samma menyer.

**Provenance record (added with `prov.record@1`)**
- New strings for native review in fr, de, es and ja: `gallery.prov.record@1.name` and `.summary` ("Registre de provenance", "Herkunftsaufzeichnung", "Registro de procedencia", "来歴の記録" are the drafter's choices; the English name is "Provenance record"; "entity", "activity" and "agent" are not used in the card, which speaks of what was made, what happened and who was responsible). The strings that carry the number of profiles ("219 bounded profiles", "all 219 adopted profiles") and of conformance cases ("1775 test cases to check against" and the sentence with 1775) changed in all five languages (only the digits); the stamps were refreshed with `language-source.mjs --stamp`. The drawn words (the band names, the kind words, `Relations`, `none written`, `no element`, `line not drawn` and the caption words) are fixed English, the open point of the drawn labels.

**Linked glossary (added with `term.glossary@1`)**
- New strings for native review in fr, de, es and ja: `gallery.term.glossary@1.name` and `.summary` ("Glossaire lié", "Verknüpftes Glossar", "Glosario enlazado", "リンク付き用語集" are the drafter's choices; the English name is "Linked glossary"). The strings that carry the number of profiles ("220 bounded profiles", "all 220 adopted profiles") and of conformance cases ("1802 test cases to check against" and the sentence with 1802) changed in all five languages (only the digits); the stamps were refreshed with `language-source.mjs --stamp`. The drawn words (the headings `Terms` and `Broader and narrower`, the column headings, the group words `broader`, `narrower`, `related` and `replaced by`, `Scope:`, `Source:`, `Note:`, `not in this glossary`, `(repeats)`, `none written` and the caption words) are fixed English, the open point of the drawn labels.
- 2026-12-23: the gallery's third look is now Forest on every card (the Sketch look was not visibly hand drawn). The line about the looks on the home card and gallery (`c.5e80758c`, was `c.e4ee75ca`) was re-translated in fr, de, es and ja ("in forest green": fr "en vert forêt", de "in Waldgrün", es "en verde bosque", ja フォレストグリーン) and re-stamped. The Sketch label (`gallery.look.sketch`) is kept for when a card qualifies again. The other locales (cs, id, it, ko, pl, pt-BR, ru, sv, zh-Hans, zh-Hant) carry no website page text, so none holds this string.
- 2026-12-23 (later the same day, hand-drawn look merged): the gallery's third look is Sketch again on 122 cards and Forest on 98 (see CHANGELOG). The earlier note above is superseded for the home line: `c.5e80758c` is gone and the new key is `c.a0449f18`, "Every diagram type in the gallery can be shown standard, in night colours, and sketched or in forest green." Hand translations for native review: fr "…en couleurs de nuit, et en croquis ou en vert forêt.", de "…in Nachtfarben und als Skizze oder in Waldgrün anzeigen.", es "…en colores de noche y como boceto o en verde bosque.", ja "…標準、夜の色、そしてスケッチ風またはフォレストグリーンの外観で表示できます。" (words to check: fr "croquis", de "Skizze", es "boceto", ja スケッチ風). Stamps refreshed with `language-source.mjs --stamp` for fr, de, es and ja. `gallery.look.sketch` and `gallery.look.forest` are unchanged.


**Live home page: editable hero sheet and view switcher (machine drafts; native review pending)**
- 47 new keys in `website.json` of every language: the editable sheet (`web.home.live.*`), the view switcher (`web.home.views.*`) and the 27 view names (`web.home.views.name.<view id>`, one for each view of `examples/projections/views.sbnd`). All written by the drafting assistant in one pass with the per-language glossary and earlier site terms; none has had a native review or a back-translation. The fr, de, es and ja stamps were refreshed with `language-source.mjs --stamp`.
- Words to check with a native reader: "viewer" (the tool that draws; fr Visualiseur, de Viewer, es visor, ja ビューア, as on the home page), "verifier" (fr vérificateur, de Prüfer, es verificador, ja 検証ツール), "Reset" and the longer accessible name of that button (`web.home.live.reset.label` must contain the visible word), "view" in the sense of one drawing of the shared file (fr vue, de Ansicht, es vista, ja ビュー), the `{number} of {count}` caption order, and the phrase "Try it" (an invitation, not a command). The named methods (Gane–Sarson, Yourdon, Chen, RACI, CRUD, SWOT, SIPOC, Gantt) are kept as the field writes them, with a local word for "chart", "diagram" and "matrix"; ja writes Gane–Sarson as ゲイン＝サーソン and Yourdon as ヨードン, which a reader who knows the field should confirm.
- Not translated, by design: the title of each view in the caption under the picture and in the tooltip of a tab (it is the file's own title and is shown as the author wrote it), the words drawn inside the pictures (the open point of the drawn labels), and the verifier's message under the sheet (it is the verifier's own English text, quoted as it is).
- Not claimed: that "wip" (work in progress), which stays as the file writes it, is understood; the line in the Try-it note quotes the file.

*en*
- `web.home.live.try`: Try it: change a line, such as wip 3 to wip 2. Nothing is saved.
- `web.home.live.line`: Line {line} of the file
- `web.home.live.reset`: Reset
- `web.home.live.reset.label`: Reset the file to the original
- `web.home.live.loading`: Loading the viewer…
- `web.home.live.drawing`: Drawing your change…
- `web.home.live.drawn`: The picture shows your change.
- `web.home.live.restored`: The original picture is back.
- `web.home.live.pins`: The numbered marks on the picture are hidden while you edit.
- `web.home.live.problem`: The verifier found a problem on line {line}:
- `web.home.live.problem.hidden`: The verifier found a problem on line {line}, which is not shown here:
- `web.home.live.kept`: The picture still shows your last good version.
- `web.home.live.failed`: The viewer could not be loaded, so the picture cannot change.
- `web.home.live.draw`: The viewer could not draw this file:
- `web.home.views.text`: This one file states the facts once: who does what in a purchasing process. It then draws them in {count} different views. Choose a view to see it.
- `web.home.views.label`: Views of the same file
- `web.home.views.keys`: Move between views with the arrow keys. Press Enter to show one.
- `web.home.views.line`: The line in the file that asks for this view
- `web.home.views.caption`: View {number} of {count}: {title}
- `web.home.views.failed`: That picture could not be loaded.
- `web.home.views.name.flowchart`: Flowchart
- `web.home.views.name.responsibility_graph`: Responsibility graph
- `web.home.views.name.raci`: RACI matrix
- `web.home.views.name.crud`: CRUD matrix
- `web.home.views.name.dfd_gane`: Data flow (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Data flow (Yourdon)
- `web.home.views.name.structure`: Classes and interfaces
- `web.home.views.name.usecases`: Use cases
- `web.home.views.name.requirements`: Requirements
- `web.home.views.name.erd`: Entities and fields
- `web.home.views.name.chen`: Chen diagram
- `web.home.views.name.chart_bar`: Bar chart
- `web.home.views.name.chart_line`: Line chart
- `web.home.views.name.chart_area`: Area chart
- `web.home.views.name.chart_pie`: Pie chart
- `web.home.views.name.chart_donut`: Donut chart
- `web.home.views.name.scatter`: Scatter chart
- `web.home.views.name.time_series`: Time series
- `web.home.views.name.record_table`: Records table
- `web.home.views.name.decision_table`: Decision table
- `web.home.views.name.gantt`: Schedule (Gantt)
- `web.home.views.name.schedule_table`: Schedule table
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Service journey
- `web.home.views.name.matrix_general`: Relationship matrix
- `web.home.views.name.shape_atlas`: Shape atlas

*fr*
- `web.home.live.try`: Essayez : changez une ligne, par exemple wip 3 en wip 2. Rien n’est enregistré.
- `web.home.live.line`: Ligne {line} du fichier
- `web.home.live.reset`: Réinitialiser
- `web.home.live.reset.label`: Réinitialiser le fichier d’origine
- `web.home.live.loading`: Chargement du visualiseur…
- `web.home.live.drawing`: Dessin de votre modification…
- `web.home.live.drawn`: L’image montre votre modification.
- `web.home.live.restored`: L’image d’origine est de retour.
- `web.home.live.pins`: Les repères numérotés de l’image sont masqués pendant que vous modifiez.
- `web.home.live.problem`: Le vérificateur a trouvé un problème à la ligne {line} :
- `web.home.live.problem.hidden`: Le vérificateur a trouvé un problème à la ligne {line}, qui n’est pas montrée ici :
- `web.home.live.kept`: L’image montre toujours votre dernière bonne version.
- `web.home.live.failed`: Le visualiseur n’a pas pu être chargé : l’image ne peut donc pas changer.
- `web.home.live.draw`: Le visualiseur n’a pas pu dessiner ce fichier :
- `web.home.views.text`: Ce seul fichier énonce les faits une fois : qui fait quoi dans un processus d’achat. Il les dessine ensuite dans {count} vues différentes. Choisissez une vue pour la voir.
- `web.home.views.label`: Vues du même fichier
- `web.home.views.keys`: Passez d’une vue à l’autre avec les flèches. Appuyez sur Entrée pour en afficher une.
- `web.home.views.line`: La ligne du fichier qui demande cette vue
- `web.home.views.caption`: Vue {number} sur {count} : {title}
- `web.home.views.failed`: Cette image n’a pas pu être chargée.
- `web.home.views.name.flowchart`: Organigramme de flux
- `web.home.views.name.responsibility_graph`: Graphe des responsabilités
- `web.home.views.name.raci`: Matrice RACI
- `web.home.views.name.crud`: Matrice CRUD
- `web.home.views.name.dfd_gane`: Flux de données (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Flux de données (Yourdon)
- `web.home.views.name.structure`: Classes et interfaces
- `web.home.views.name.usecases`: Cas d’utilisation
- `web.home.views.name.requirements`: Exigences
- `web.home.views.name.erd`: Entités et champs
- `web.home.views.name.chen`: Diagramme de Chen
- `web.home.views.name.chart_bar`: Histogramme
- `web.home.views.name.chart_line`: Courbe
- `web.home.views.name.chart_area`: Graphique en aires
- `web.home.views.name.chart_pie`: Graphique en secteurs
- `web.home.views.name.chart_donut`: Graphique en anneau
- `web.home.views.name.scatter`: Nuage de points
- `web.home.views.name.time_series`: Série temporelle
- `web.home.views.name.record_table`: Tableau d’enregistrements
- `web.home.views.name.decision_table`: Table de décision
- `web.home.views.name.gantt`: Calendrier (Gantt)
- `web.home.views.name.schedule_table`: Tableau du calendrier
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Parcours de service
- `web.home.views.name.matrix_general`: Matrice de relations
- `web.home.views.name.shape_atlas`: Atlas de formes

*de*
- `web.home.live.try`: Probieren Sie es aus: Ändern Sie eine Zeile, zum Beispiel wip 3 in wip 2. Nichts wird gespeichert.
- `web.home.live.line`: Zeile {line} der Datei
- `web.home.live.reset`: Zurücksetzen
- `web.home.live.reset.label`: Zurücksetzen auf die ursprüngliche Datei
- `web.home.live.loading`: Der Viewer wird geladen …
- `web.home.live.drawing`: Ihre Änderung wird gezeichnet …
- `web.home.live.drawn`: Das Bild zeigt Ihre Änderung.
- `web.home.live.restored`: Das ursprüngliche Bild ist wieder da.
- `web.home.live.pins`: Die nummerierten Markierungen im Bild sind ausgeblendet, solange Sie bearbeiten.
- `web.home.live.problem`: Der Prüfer hat in Zeile {line} ein Problem gefunden:
- `web.home.live.problem.hidden`: Der Prüfer hat in Zeile {line} ein Problem gefunden, die hier nicht gezeigt wird:
- `web.home.live.kept`: Das Bild zeigt weiterhin Ihre letzte gute Fassung.
- `web.home.live.failed`: Der Viewer konnte nicht geladen werden, darum kann sich das Bild nicht ändern.
- `web.home.live.draw`: Der Viewer konnte diese Datei nicht zeichnen:
- `web.home.views.text`: Diese eine Datei hält die Fakten nur einmal fest: wer in einem Einkaufsprozess was tut. Dann zeichnet sie diese in {count} verschiedenen Ansichten. Wählen Sie eine Ansicht aus, um sie zu sehen.
- `web.home.views.label`: Ansichten derselben Datei
- `web.home.views.keys`: Mit den Pfeiltasten wechseln Sie zwischen den Ansichten. Mit der Eingabetaste zeigen Sie eine an.
- `web.home.views.line`: Die Zeile in der Datei, die diese Ansicht anfordert
- `web.home.views.caption`: Ansicht {number} von {count}: {title}
- `web.home.views.failed`: Dieses Bild konnte nicht geladen werden.
- `web.home.views.name.flowchart`: Flussdiagramm
- `web.home.views.name.responsibility_graph`: Verantwortungsgraph
- `web.home.views.name.raci`: RACI-Matrix
- `web.home.views.name.crud`: CRUD-Matrix
- `web.home.views.name.dfd_gane`: Datenfluss (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Datenfluss (Yourdon)
- `web.home.views.name.structure`: Klassen und Schnittstellen
- `web.home.views.name.usecases`: Anwendungsfälle
- `web.home.views.name.requirements`: Anforderungen
- `web.home.views.name.erd`: Entitäten und Felder
- `web.home.views.name.chen`: Chen-Diagramm
- `web.home.views.name.chart_bar`: Balkendiagramm
- `web.home.views.name.chart_line`: Liniendiagramm
- `web.home.views.name.chart_area`: Flächendiagramm
- `web.home.views.name.chart_pie`: Kreisdiagramm
- `web.home.views.name.chart_donut`: Ringdiagramm
- `web.home.views.name.scatter`: Streudiagramm
- `web.home.views.name.time_series`: Zeitreihe
- `web.home.views.name.record_table`: Datensatztabelle
- `web.home.views.name.decision_table`: Entscheidungstabelle
- `web.home.views.name.gantt`: Zeitplan (Gantt)
- `web.home.views.name.schedule_table`: Zeitplantabelle
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Serviceablauf
- `web.home.views.name.matrix_general`: Beziehungsmatrix
- `web.home.views.name.shape_atlas`: Formenatlas

*es*
- `web.home.live.try`: Pruébelo: cambie una línea, por ejemplo wip 3 por wip 2. No se guarda nada.
- `web.home.live.line`: Línea {line} del archivo
- `web.home.live.reset`: Restablecer
- `web.home.live.reset.label`: Restablecer el archivo original
- `web.home.live.loading`: Cargando el visor…
- `web.home.live.drawing`: Dibujando su cambio…
- `web.home.live.drawn`: La imagen muestra su cambio.
- `web.home.live.restored`: La imagen original ha vuelto.
- `web.home.live.pins`: Las marcas numeradas de la imagen se ocultan mientras edita.
- `web.home.live.problem`: El verificador encontró un problema en la línea {line}:
- `web.home.live.problem.hidden`: El verificador encontró un problema en la línea {line}, que no se muestra aquí:
- `web.home.live.kept`: La imagen sigue mostrando su última versión correcta.
- `web.home.live.failed`: No se pudo cargar el visor, así que la imagen no puede cambiar.
- `web.home.live.draw`: El visor no pudo dibujar este archivo:
- `web.home.views.text`: Este único archivo expone los hechos una sola vez: quién hace qué en un proceso de compras. Después los dibuja en {count} vistas distintas. Elija una vista para verla.
- `web.home.views.label`: Vistas del mismo archivo
- `web.home.views.keys`: Cambie de vista con las teclas de flecha. Pulse Intro para mostrar una.
- `web.home.views.line`: La línea del archivo que pide esta vista
- `web.home.views.caption`: Vista {number} de {count}: {title}
- `web.home.views.failed`: No se pudo cargar esa imagen.
- `web.home.views.name.flowchart`: Diagrama de flujo
- `web.home.views.name.responsibility_graph`: Grafo de responsabilidades
- `web.home.views.name.raci`: Matriz RACI
- `web.home.views.name.crud`: Matriz CRUD
- `web.home.views.name.dfd_gane`: Flujo de datos (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Flujo de datos (Yourdon)
- `web.home.views.name.structure`: Clases e interfaces
- `web.home.views.name.usecases`: Casos de uso
- `web.home.views.name.requirements`: Requisitos
- `web.home.views.name.erd`: Entidades y campos
- `web.home.views.name.chen`: Diagrama de Chen
- `web.home.views.name.chart_bar`: Gráfico de barras
- `web.home.views.name.chart_line`: Gráfico de líneas
- `web.home.views.name.chart_area`: Gráfico de áreas
- `web.home.views.name.chart_pie`: Gráfico circular
- `web.home.views.name.chart_donut`: Gráfico de anillo
- `web.home.views.name.scatter`: Gráfico de dispersión
- `web.home.views.name.time_series`: Serie temporal
- `web.home.views.name.record_table`: Tabla de registros
- `web.home.views.name.decision_table`: Tabla de decisión
- `web.home.views.name.gantt`: Calendario (Gantt)
- `web.home.views.name.schedule_table`: Tabla de calendario
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Recorrido del servicio
- `web.home.views.name.matrix_general`: Matriz de relaciones
- `web.home.views.name.shape_atlas`: Atlas de formas

*ja*
- `web.home.live.try`: 試してみましょう。たとえば wip 3 を wip 2 に変えてみてください。何も保存されません。
- `web.home.live.line`: ファイルの {line} 行目
- `web.home.live.reset`: リセット
- `web.home.live.reset.label`: リセット：元のファイルに戻す
- `web.home.live.loading`: ビューアを読み込んでいます…
- `web.home.live.drawing`: 変更を描いています…
- `web.home.live.drawn`: 図にあなたの変更が表示されています。
- `web.home.live.restored`: 元の図に戻りました。
- `web.home.live.pins`: 編集中は、図の番号付きの印を隠します。
- `web.home.live.problem`: 検証ツールが {line} 行目に問題を見つけました。
- `web.home.live.problem.hidden`: 検証ツールが {line} 行目に問題を見つけました（ここには表示されていない行です）。
- `web.home.live.kept`: 図は、直前の問題のない状態のままです。
- `web.home.live.failed`: ビューアを読み込めなかったため、図は変わりません。
- `web.home.live.draw`: ビューアはこのファイルを描けませんでした。
- `web.home.views.text`: このファイル 1 つに、購買プロセスで誰が何をするかという事実を 1 回だけ書きます。そこから {count} 種類のビューを描きます。ビューを選ぶと見られます。
- `web.home.views.label`: 同じファイルのビュー
- `web.home.views.keys`: 矢印キーでビューを切り替えます。Enter キーで表示します。
- `web.home.views.line`: このビューを求めるファイル内の行
- `web.home.views.caption`: ビュー {number}／{count}：{title}
- `web.home.views.failed`: その図を読み込めませんでした。
- `web.home.views.name.flowchart`: フローチャート
- `web.home.views.name.responsibility_graph`: 責任のグラフ
- `web.home.views.name.raci`: RACI マトリクス
- `web.home.views.name.crud`: CRUD マトリクス
- `web.home.views.name.dfd_gane`: データフロー（ゲイン＝サーソン）
- `web.home.views.name.dfd_yourdon`: データフロー（ヨードン）
- `web.home.views.name.structure`: クラスとインターフェース
- `web.home.views.name.usecases`: ユースケース
- `web.home.views.name.requirements`: 要件
- `web.home.views.name.erd`: エンティティとフィールド
- `web.home.views.name.chen`: チェン図
- `web.home.views.name.chart_bar`: 棒グラフ
- `web.home.views.name.chart_line`: 折れ線グラフ
- `web.home.views.name.chart_area`: 面グラフ
- `web.home.views.name.chart_pie`: 円グラフ
- `web.home.views.name.chart_donut`: ドーナツグラフ
- `web.home.views.name.scatter`: 散布図
- `web.home.views.name.time_series`: 時系列
- `web.home.views.name.record_table`: レコード表
- `web.home.views.name.decision_table`: デシジョンテーブル
- `web.home.views.name.gantt`: スケジュール（ガント）
- `web.home.views.name.schedule_table`: スケジュール表
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: サービスの道のり
- `web.home.views.name.matrix_general`: 関係マトリクス
- `web.home.views.name.shape_atlas`: 図形アトラス

*it*
- `web.home.live.try`: Provalo: cambia una riga, per esempio wip 3 in wip 2. Non viene salvato nulla.
- `web.home.live.line`: Riga {line} del file
- `web.home.live.reset`: Reimposta
- `web.home.live.reset.label`: Reimposta il file originale
- `web.home.live.loading`: Caricamento del visualizzatore…
- `web.home.live.drawing`: Disegno della tua modifica…
- `web.home.live.drawn`: L’immagine mostra la tua modifica.
- `web.home.live.restored`: L’immagine originale è tornata.
- `web.home.live.pins`: I segni numerati sull’immagine sono nascosti mentre modifichi.
- `web.home.live.problem`: Il verificatore ha trovato un problema alla riga {line}:
- `web.home.live.problem.hidden`: Il verificatore ha trovato un problema alla riga {line}, che qui non è mostrata:
- `web.home.live.kept`: L’immagine mostra ancora la tua ultima versione corretta.
- `web.home.live.failed`: Non è stato possibile caricare il visualizzatore, quindi l’immagine non può cambiare.
- `web.home.live.draw`: Il visualizzatore non è riuscito a disegnare questo file:
- `web.home.views.text`: Questo unico file dichiara i fatti una volta sola: chi fa che cosa in un processo di acquisto. Poi li disegna in {count} viste diverse. Scegli una vista per vederla.
- `web.home.views.label`: Viste dello stesso file
- `web.home.views.keys`: Passa da una vista all’altra con le frecce. Premi Invio per mostrarne una.
- `web.home.views.line`: La riga del file che richiede questa vista
- `web.home.views.caption`: Vista {number} di {count}: {title}
- `web.home.views.failed`: Non è stato possibile caricare quell’immagine.
- `web.home.views.name.flowchart`: Diagramma di flusso
- `web.home.views.name.responsibility_graph`: Grafo delle responsabilità
- `web.home.views.name.raci`: Matrice RACI
- `web.home.views.name.crud`: Matrice CRUD
- `web.home.views.name.dfd_gane`: Flusso di dati (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Flusso di dati (Yourdon)
- `web.home.views.name.structure`: Classi e interfacce
- `web.home.views.name.usecases`: Casi d’uso
- `web.home.views.name.requirements`: Requisiti
- `web.home.views.name.erd`: Entità e campi
- `web.home.views.name.chen`: Diagramma di Chen
- `web.home.views.name.chart_bar`: Grafico a barre
- `web.home.views.name.chart_line`: Grafico a linee
- `web.home.views.name.chart_area`: Grafico ad aree
- `web.home.views.name.chart_pie`: Grafico a torta
- `web.home.views.name.chart_donut`: Grafico ad anello
- `web.home.views.name.scatter`: Grafico a dispersione
- `web.home.views.name.time_series`: Serie temporale
- `web.home.views.name.record_table`: Tabella dei record
- `web.home.views.name.decision_table`: Tabella decisionale
- `web.home.views.name.gantt`: Pianificazione (Gantt)
- `web.home.views.name.schedule_table`: Tabella della pianificazione
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Percorso del servizio
- `web.home.views.name.matrix_general`: Matrice delle relazioni
- `web.home.views.name.shape_atlas`: Atlante delle forme

*pt-BR*
- `web.home.live.try`: Experimente: mude uma linha, por exemplo wip 3 para wip 2. Nada é salvo.
- `web.home.live.line`: Linha {line} do arquivo
- `web.home.live.reset`: Redefinir
- `web.home.live.reset.label`: Redefinir para o arquivo original
- `web.home.live.loading`: Carregando o visualizador…
- `web.home.live.drawing`: Desenhando a sua mudança…
- `web.home.live.drawn`: A imagem mostra a sua mudança.
- `web.home.live.restored`: A imagem original voltou.
- `web.home.live.pins`: As marcas numeradas da imagem ficam ocultas enquanto você edita.
- `web.home.live.problem`: O verificador encontrou um problema na linha {line}:
- `web.home.live.problem.hidden`: O verificador encontrou um problema na linha {line}, que não aparece aqui:
- `web.home.live.kept`: A imagem ainda mostra a sua última versão correta.
- `web.home.live.failed`: Não foi possível carregar o visualizador, então a imagem não pode mudar.
- `web.home.live.draw`: O visualizador não conseguiu desenhar este arquivo:
- `web.home.views.text`: Este único arquivo declara os fatos uma só vez: quem faz o quê em um processo de compras. Depois ele os desenha em {count} visualizações diferentes. Escolha uma visualização para vê-la.
- `web.home.views.label`: Visualizações do mesmo arquivo
- `web.home.views.keys`: Use as setas para passar de uma visualização à outra. Pressione Enter para mostrar uma.
- `web.home.views.line`: A linha do arquivo que pede esta visualização
- `web.home.views.caption`: Visualização {number} de {count}: {title}
- `web.home.views.failed`: Não foi possível carregar essa imagem.
- `web.home.views.name.flowchart`: Fluxograma
- `web.home.views.name.responsibility_graph`: Grafo de responsabilidades
- `web.home.views.name.raci`: Matriz RACI
- `web.home.views.name.crud`: Matriz CRUD
- `web.home.views.name.dfd_gane`: Fluxo de dados (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Fluxo de dados (Yourdon)
- `web.home.views.name.structure`: Classes e interfaces
- `web.home.views.name.usecases`: Casos de uso
- `web.home.views.name.requirements`: Requisitos
- `web.home.views.name.erd`: Entidades e campos
- `web.home.views.name.chen`: Diagrama de Chen
- `web.home.views.name.chart_bar`: Gráfico de barras
- `web.home.views.name.chart_line`: Gráfico de linhas
- `web.home.views.name.chart_area`: Gráfico de área
- `web.home.views.name.chart_pie`: Gráfico de pizza
- `web.home.views.name.chart_donut`: Gráfico de rosca
- `web.home.views.name.scatter`: Gráfico de dispersão
- `web.home.views.name.time_series`: Série temporal
- `web.home.views.name.record_table`: Tabela de registros
- `web.home.views.name.decision_table`: Tabela de decisão
- `web.home.views.name.gantt`: Cronograma (Gantt)
- `web.home.views.name.schedule_table`: Tabela do cronograma
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Jornada do serviço
- `web.home.views.name.matrix_general`: Matriz de relações
- `web.home.views.name.shape_atlas`: Atlas de formas

*ru*
- `web.home.live.try`: Попробуйте: измените строку, например wip 3 на wip 2. Ничего не сохраняется.
- `web.home.live.line`: Строка {line} файла
- `web.home.live.reset`: Сбросить
- `web.home.live.reset.label`: Сбросить до исходного файла
- `web.home.live.loading`: Загрузка средства просмотра…
- `web.home.live.drawing`: Рисуем ваше изменение…
- `web.home.live.drawn`: На картинке видно ваше изменение.
- `web.home.live.restored`: Исходная картинка снова на месте.
- `web.home.live.pins`: Пока вы правите, номера-метки на картинке скрыты.
- `web.home.live.problem`: Средство проверки нашло проблему в строке {line}:
- `web.home.live.problem.hidden`: Средство проверки нашло проблему в строке {line}, которая здесь не показана:
- `web.home.live.kept`: На картинке по-прежнему ваша последняя удачная версия.
- `web.home.live.failed`: Не удалось загрузить средство просмотра, поэтому картинка не меняется.
- `web.home.live.draw`: Средство просмотра не смогло нарисовать этот файл:
- `web.home.views.text`: В этом одном файле факты записаны один раз: кто что делает в процессе закупок. Затем он рисует их в {count} разных видах. Выберите вид, чтобы увидеть его.
- `web.home.views.label`: Виды одного и того же файла
- `web.home.views.keys`: Переходите между видами стрелками. Нажмите Enter, чтобы показать вид.
- `web.home.views.line`: Строка файла, которая запрашивает этот вид
- `web.home.views.caption`: Вид {number} из {count}: {title}
- `web.home.views.failed`: Не удалось загрузить эту картинку.
- `web.home.views.name.flowchart`: Блок-схема
- `web.home.views.name.responsibility_graph`: Граф ответственности
- `web.home.views.name.raci`: Матрица RACI
- `web.home.views.name.crud`: Матрица CRUD
- `web.home.views.name.dfd_gane`: Поток данных (Гейн–Сарсон)
- `web.home.views.name.dfd_yourdon`: Поток данных (Йордон)
- `web.home.views.name.structure`: Классы и интерфейсы
- `web.home.views.name.usecases`: Варианты использования
- `web.home.views.name.requirements`: Требования
- `web.home.views.name.erd`: Сущности и поля
- `web.home.views.name.chen`: Диаграмма Чена
- `web.home.views.name.chart_bar`: Столбчатая диаграмма
- `web.home.views.name.chart_line`: Линейный график
- `web.home.views.name.chart_area`: Диаграмма с областями
- `web.home.views.name.chart_pie`: Круговая диаграмма
- `web.home.views.name.chart_donut`: Кольцевая диаграмма
- `web.home.views.name.scatter`: Точечная диаграмма
- `web.home.views.name.time_series`: Временной ряд
- `web.home.views.name.record_table`: Таблица записей
- `web.home.views.name.decision_table`: Таблица решений
- `web.home.views.name.gantt`: График работ (Гант)
- `web.home.views.name.schedule_table`: Таблица графика
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Путь клиента
- `web.home.views.name.matrix_general`: Матрица связей
- `web.home.views.name.shape_atlas`: Атлас форм

*sv*
- `web.home.live.try`: Prova själv: ändra en rad, till exempel wip 3 till wip 2. Ingenting sparas.
- `web.home.live.line`: Rad {line} i filen
- `web.home.live.reset`: Återställ
- `web.home.live.reset.label`: Återställ till den ursprungliga filen
- `web.home.live.loading`: Läser in visaren…
- `web.home.live.drawing`: Ritar din ändring…
- `web.home.live.drawn`: Bilden visar din ändring.
- `web.home.live.restored`: Den ursprungliga bilden är tillbaka.
- `web.home.live.pins`: De numrerade markeringarna på bilden är dolda medan du redigerar.
- `web.home.live.problem`: Verifieraren hittade ett problem på rad {line}:
- `web.home.live.problem.hidden`: Verifieraren hittade ett problem på rad {line}, som inte visas här:
- `web.home.live.kept`: Bilden visar fortfarande din senaste fungerande version.
- `web.home.live.failed`: Visaren kunde inte läsas in, så bilden kan inte ändras.
- `web.home.live.draw`: Visaren kunde inte rita den här filen:
- `web.home.views.text`: Den här enda filen anger fakta en gång: vem som gör vad i en inköpsprocess. Sedan ritar den upp dem i {count} olika vyer. Välj en vy för att se den.
- `web.home.views.label`: Vyer av samma fil
- `web.home.views.keys`: Byt vy med piltangenterna. Tryck på Retur för att visa en.
- `web.home.views.line`: Raden i filen som ber om den här vyn
- `web.home.views.caption`: Vy {number} av {count}: {title}
- `web.home.views.failed`: Den bilden kunde inte läsas in.
- `web.home.views.name.flowchart`: Flödesschema
- `web.home.views.name.responsibility_graph`: Ansvarsgraf
- `web.home.views.name.raci`: RACI-matris
- `web.home.views.name.crud`: CRUD-matris
- `web.home.views.name.dfd_gane`: Dataflöde (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Dataflöde (Yourdon)
- `web.home.views.name.structure`: Klasser och gränssnitt
- `web.home.views.name.usecases`: Användningsfall
- `web.home.views.name.requirements`: Krav
- `web.home.views.name.erd`: Entiteter och fält
- `web.home.views.name.chen`: Chen-diagram
- `web.home.views.name.chart_bar`: Stapeldiagram
- `web.home.views.name.chart_line`: Linjediagram
- `web.home.views.name.chart_area`: Ytdiagram
- `web.home.views.name.chart_pie`: Cirkeldiagram
- `web.home.views.name.chart_donut`: Ringdiagram
- `web.home.views.name.scatter`: Spridningsdiagram
- `web.home.views.name.time_series`: Tidsserie
- `web.home.views.name.record_table`: Posttabell
- `web.home.views.name.decision_table`: Beslutstabell
- `web.home.views.name.gantt`: Tidsplan (Gantt)
- `web.home.views.name.schedule_table`: Tidsplanstabell
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Tjänsteresa
- `web.home.views.name.matrix_general`: Relationsmatris
- `web.home.views.name.shape_atlas`: Formatlas

*pl*
- `web.home.live.try`: Wypróbuj: zmień wiersz, na przykład wip 3 na wip 2. Nic nie jest zapisywane.
- `web.home.live.line`: Wiersz {line} pliku
- `web.home.live.reset`: Resetuj
- `web.home.live.reset.label`: Resetuj do oryginalnego pliku
- `web.home.live.loading`: Wczytywanie przeglądarki…
- `web.home.live.drawing`: Rysowanie Twojej zmiany…
- `web.home.live.drawn`: Obraz pokazuje Twoją zmianę.
- `web.home.live.restored`: Oryginalny obraz wrócił.
- `web.home.live.pins`: Ponumerowane znaczniki na obrazie są ukryte, dopóki edytujesz.
- `web.home.live.problem`: Weryfikator znalazł problem w wierszu {line}:
- `web.home.live.problem.hidden`: Weryfikator znalazł problem w wierszu {line}, którego tu nie widać:
- `web.home.live.kept`: Obraz nadal pokazuje ostatnią poprawną wersję.
- `web.home.live.failed`: Nie udało się wczytać przeglądarki, więc obraz nie może się zmienić.
- `web.home.live.draw`: Przeglądarka nie mogła narysować tego pliku:
- `web.home.views.text`: Ten jeden plik podaje fakty tylko raz: kto co robi w procesie zakupów. Potem rysuje je w {count} różnych widokach. Wybierz widok, aby go zobaczyć.
- `web.home.views.label`: Widoki tego samego pliku
- `web.home.views.keys`: Przechodź między widokami strzałkami. Naciśnij Enter, aby pokazać widok.
- `web.home.views.line`: Wiersz pliku, który prosi o ten widok
- `web.home.views.caption`: Widok {number} z {count}: {title}
- `web.home.views.failed`: Nie udało się wczytać tego obrazu.
- `web.home.views.name.flowchart`: Schemat blokowy
- `web.home.views.name.responsibility_graph`: Graf odpowiedzialności
- `web.home.views.name.raci`: Macierz RACI
- `web.home.views.name.crud`: Macierz CRUD
- `web.home.views.name.dfd_gane`: Przepływ danych (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Przepływ danych (Yourdon)
- `web.home.views.name.structure`: Klasy i interfejsy
- `web.home.views.name.usecases`: Przypadki użycia
- `web.home.views.name.requirements`: Wymagania
- `web.home.views.name.erd`: Encje i pola
- `web.home.views.name.chen`: Diagram Chena
- `web.home.views.name.chart_bar`: Wykres słupkowy
- `web.home.views.name.chart_line`: Wykres liniowy
- `web.home.views.name.chart_area`: Wykres warstwowy
- `web.home.views.name.chart_pie`: Wykres kołowy
- `web.home.views.name.chart_donut`: Wykres pierścieniowy
- `web.home.views.name.scatter`: Wykres punktowy
- `web.home.views.name.time_series`: Szereg czasowy
- `web.home.views.name.record_table`: Tabela rekordów
- `web.home.views.name.decision_table`: Tabela decyzyjna
- `web.home.views.name.gantt`: Harmonogram (Gantt)
- `web.home.views.name.schedule_table`: Tabela harmonogramu
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Ścieżka usługi
- `web.home.views.name.matrix_general`: Macierz relacji
- `web.home.views.name.shape_atlas`: Atlas kształtów

*cs*
- `web.home.live.try`: Zkuste to: změňte řádek, například wip 3 na wip 2. Nic se neukládá.
- `web.home.live.line`: Řádek {line} souboru
- `web.home.live.reset`: Obnovit
- `web.home.live.reset.label`: Obnovit původní soubor
- `web.home.live.loading`: Načítání prohlížeče…
- `web.home.live.drawing`: Kreslení vaší změny…
- `web.home.live.drawn`: Obrázek ukazuje vaši změnu.
- `web.home.live.restored`: Původní obrázek je zpět.
- `web.home.live.pins`: Číslované značky v obrázku jsou při úpravách skryté.
- `web.home.live.problem`: Ověřovač našel problém na řádku {line}:
- `web.home.live.problem.hidden`: Ověřovač našel problém na řádku {line}, který se zde nezobrazuje:
- `web.home.live.kept`: Obrázek stále ukazuje vaši poslední dobrou verzi.
- `web.home.live.failed`: Prohlížeč se nepodařilo načíst, takže se obrázek nemůže změnit.
- `web.home.live.draw`: Prohlížeč tento soubor nedokázal nakreslit:
- `web.home.views.text`: Tento jediný soubor uvádí fakta jen jednou: kdo co dělá v nákupním procesu. Pak je vykreslí v {count} různých pohledech. Vyberte pohled, abyste ho viděli.
- `web.home.views.label`: Pohledy téhož souboru
- `web.home.views.keys`: Mezi pohledy se pohybujte šipkami. Klávesou Enter jeden zobrazíte.
- `web.home.views.line`: Řádek v souboru, který o tento pohled žádá
- `web.home.views.caption`: Pohled {number} z {count}: {title}
- `web.home.views.failed`: Tento obrázek se nepodařilo načíst.
- `web.home.views.name.flowchart`: Vývojový diagram
- `web.home.views.name.responsibility_graph`: Graf odpovědností
- `web.home.views.name.raci`: Matice RACI
- `web.home.views.name.crud`: Matice CRUD
- `web.home.views.name.dfd_gane`: Tok dat (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Tok dat (Yourdon)
- `web.home.views.name.structure`: Třídy a rozhraní
- `web.home.views.name.usecases`: Případy užití
- `web.home.views.name.requirements`: Požadavky
- `web.home.views.name.erd`: Entity a pole
- `web.home.views.name.chen`: Chenův diagram
- `web.home.views.name.chart_bar`: Sloupcový graf
- `web.home.views.name.chart_line`: Spojnicový graf
- `web.home.views.name.chart_area`: Plošný graf
- `web.home.views.name.chart_pie`: Výsečový graf
- `web.home.views.name.chart_donut`: Prstencový graf
- `web.home.views.name.scatter`: Bodový graf
- `web.home.views.name.time_series`: Časová řada
- `web.home.views.name.record_table`: Tabulka záznamů
- `web.home.views.name.decision_table`: Rozhodovací tabulka
- `web.home.views.name.gantt`: Harmonogram (Gantt)
- `web.home.views.name.schedule_table`: Tabulka harmonogramu
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Cesta službou
- `web.home.views.name.matrix_general`: Matice vztahů
- `web.home.views.name.shape_atlas`: Atlas tvarů

*id*
- `web.home.live.try`: Coba sendiri: ubah satu baris, misalnya wip 3 menjadi wip 2. Tidak ada yang disimpan.
- `web.home.live.line`: Baris {line} dari berkas
- `web.home.live.reset`: Atur ulang
- `web.home.live.reset.label`: Atur ulang ke berkas asli
- `web.home.live.loading`: Memuat penampil…
- `web.home.live.drawing`: Menggambar perubahan Anda…
- `web.home.live.drawn`: Gambar menampilkan perubahan Anda.
- `web.home.live.restored`: Gambar asli sudah kembali.
- `web.home.live.pins`: Tanda bernomor pada gambar disembunyikan selama Anda mengedit.
- `web.home.live.problem`: Pemverifikasi menemukan masalah di baris {line}:
- `web.home.live.problem.hidden`: Pemverifikasi menemukan masalah di baris {line}, yang tidak ditampilkan di sini:
- `web.home.live.kept`: Gambar masih menampilkan versi terakhir Anda yang baik.
- `web.home.live.failed`: Penampil tidak dapat dimuat, jadi gambar tidak bisa berubah.
- `web.home.live.draw`: Penampil tidak dapat menggambar berkas ini:
- `web.home.views.text`: Satu berkas ini menyatakan fakta sekali saja: siapa melakukan apa dalam proses pembelian. Lalu berkas itu menggambarnya dalam {count} tampilan berbeda. Pilih satu tampilan untuk melihatnya.
- `web.home.views.label`: Tampilan dari berkas yang sama
- `web.home.views.keys`: Pindah antartampilan dengan tombol panah. Tekan Enter untuk menampilkannya.
- `web.home.views.line`: Baris dalam berkas yang meminta tampilan ini
- `web.home.views.caption`: Tampilan {number} dari {count}: {title}
- `web.home.views.failed`: Gambar itu tidak dapat dimuat.
- `web.home.views.name.flowchart`: Diagram alir
- `web.home.views.name.responsibility_graph`: Grafik tanggung jawab
- `web.home.views.name.raci`: Matriks RACI
- `web.home.views.name.crud`: Matriks CRUD
- `web.home.views.name.dfd_gane`: Aliran data (Gane–Sarson)
- `web.home.views.name.dfd_yourdon`: Aliran data (Yourdon)
- `web.home.views.name.structure`: Kelas dan antarmuka
- `web.home.views.name.usecases`: Kasus penggunaan
- `web.home.views.name.requirements`: Kebutuhan
- `web.home.views.name.erd`: Entitas dan kolom
- `web.home.views.name.chen`: Diagram Chen
- `web.home.views.name.chart_bar`: Diagram batang
- `web.home.views.name.chart_line`: Diagram garis
- `web.home.views.name.chart_area`: Diagram area
- `web.home.views.name.chart_pie`: Diagram lingkaran
- `web.home.views.name.chart_donut`: Diagram donat
- `web.home.views.name.scatter`: Diagram sebar
- `web.home.views.name.time_series`: Deret waktu
- `web.home.views.name.record_table`: Tabel catatan
- `web.home.views.name.decision_table`: Tabel keputusan
- `web.home.views.name.gantt`: Jadwal (Gantt)
- `web.home.views.name.schedule_table`: Tabel jadwal
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: Perjalanan layanan
- `web.home.views.name.matrix_general`: Matriks hubungan
- `web.home.views.name.shape_atlas`: Atlas bentuk

*ko*
- `web.home.live.try`: 직접 해 보세요. 한 줄을 바꿔 보세요. 예를 들어 wip 3을 wip 2로 바꿉니다. 아무것도 저장되지 않습니다.
- `web.home.live.line`: 파일의 {line}번째 줄
- `web.home.live.reset`: 초기화
- `web.home.live.reset.label`: 초기화: 원래 파일로 되돌리기
- `web.home.live.loading`: 뷰어를 불러오는 중…
- `web.home.live.drawing`: 변경한 내용을 그리는 중…
- `web.home.live.drawn`: 그림에 변경한 내용이 나타납니다.
- `web.home.live.restored`: 원래 그림으로 돌아왔습니다.
- `web.home.live.pins`: 편집하는 동안 그림의 번호 표시는 숨겨집니다.
- `web.home.live.problem`: 검증기가 {line}번째 줄에서 문제를 찾았습니다.
- `web.home.live.problem.hidden`: 검증기가 {line}번째 줄에서 문제를 찾았습니다. 이 줄은 여기에 표시되지 않습니다.
- `web.home.live.kept`: 그림에는 마지막으로 문제없던 버전이 그대로 보입니다.
- `web.home.live.failed`: 뷰어를 불러오지 못해서 그림을 바꿀 수 없습니다.
- `web.home.live.draw`: 뷰어가 이 파일을 그리지 못했습니다.
- `web.home.views.text`: 이 파일 하나에 구매 과정에서 누가 무엇을 하는지를 한 번만 적습니다. 그런 다음 {count}가지 서로 다른 뷰로 그립니다. 뷰를 고르면 볼 수 있습니다.
- `web.home.views.label`: 같은 파일의 뷰
- `web.home.views.keys`: 화살표 키로 뷰 사이를 이동합니다. Enter 키를 누르면 표시됩니다.
- `web.home.views.line`: 이 뷰를 요청하는 파일 속 줄
- `web.home.views.caption`: 뷰 {number}/{count}: {title}
- `web.home.views.failed`: 그 그림을 불러오지 못했습니다.
- `web.home.views.name.flowchart`: 순서도
- `web.home.views.name.responsibility_graph`: 책임 그래프
- `web.home.views.name.raci`: RACI 매트릭스
- `web.home.views.name.crud`: CRUD 매트릭스
- `web.home.views.name.dfd_gane`: 데이터 흐름(게인–사슨)
- `web.home.views.name.dfd_yourdon`: 데이터 흐름(요던)
- `web.home.views.name.structure`: 클래스와 인터페이스
- `web.home.views.name.usecases`: 유스케이스
- `web.home.views.name.requirements`: 요구 사항
- `web.home.views.name.erd`: 엔터티와 필드
- `web.home.views.name.chen`: 첸 다이어그램
- `web.home.views.name.chart_bar`: 막대 차트
- `web.home.views.name.chart_line`: 선 차트
- `web.home.views.name.chart_area`: 영역 차트
- `web.home.views.name.chart_pie`: 원형 차트
- `web.home.views.name.chart_donut`: 도넛 차트
- `web.home.views.name.scatter`: 산점도
- `web.home.views.name.time_series`: 시계열
- `web.home.views.name.record_table`: 레코드 표
- `web.home.views.name.decision_table`: 의사결정 표
- `web.home.views.name.gantt`: 일정(간트)
- `web.home.views.name.schedule_table`: 일정 표
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: 서비스 여정
- `web.home.views.name.matrix_general`: 관계 매트릭스
- `web.home.views.name.shape_atlas`: 도형 아틀라스

*zh-Hans*
- `web.home.live.try`: 试一试：改一行，比如把 wip 3 改成 wip 2。什么都不会被保存。
- `web.home.live.line`: 文件第 {line} 行
- `web.home.live.reset`: 重置
- `web.home.live.reset.label`: 重置为原来的文件
- `web.home.live.loading`: 正在加载查看器…
- `web.home.live.drawing`: 正在画出你的改动…
- `web.home.live.drawn`: 图片显示了你的改动。
- `web.home.live.restored`: 原来的图片回来了。
- `web.home.live.pins`: 编辑时，图片上的编号标记会隐藏。
- `web.home.live.problem`: 验证器在第 {line} 行发现了问题：
- `web.home.live.problem.hidden`: 验证器在第 {line} 行发现了问题，该行没有显示在这里：
- `web.home.live.kept`: 图片仍显示你最近一次没问题的版本。
- `web.home.live.failed`: 查看器无法加载，所以图片不能改变。
- `web.home.live.draw`: 查看器无法画出这个文件：
- `web.home.views.text`: 这一个文件只写一次事实：采购流程中谁做什么。然后它用 {count} 种不同的视图画出来。选一个视图就能看到它。
- `web.home.views.label`: 同一个文件的视图
- `web.home.views.keys`: 用方向键在视图之间移动。按回车键显示一个。
- `web.home.views.line`: 文件中要求这个视图的那一行
- `web.home.views.caption`: 第 {number} 个视图，共 {count} 个：{title}
- `web.home.views.failed`: 无法加载那张图片。
- `web.home.views.name.flowchart`: 流程图
- `web.home.views.name.responsibility_graph`: 职责图
- `web.home.views.name.raci`: RACI 矩阵
- `web.home.views.name.crud`: CRUD 矩阵
- `web.home.views.name.dfd_gane`: 数据流（Gane–Sarson）
- `web.home.views.name.dfd_yourdon`: 数据流（Yourdon）
- `web.home.views.name.structure`: 类与接口
- `web.home.views.name.usecases`: 用例
- `web.home.views.name.requirements`: 需求
- `web.home.views.name.erd`: 实体与字段
- `web.home.views.name.chen`: 陈氏图
- `web.home.views.name.chart_bar`: 条形图
- `web.home.views.name.chart_line`: 折线图
- `web.home.views.name.chart_area`: 面积图
- `web.home.views.name.chart_pie`: 饼图
- `web.home.views.name.chart_donut`: 环形图
- `web.home.views.name.scatter`: 散点图
- `web.home.views.name.time_series`: 时间序列
- `web.home.views.name.record_table`: 记录表
- `web.home.views.name.decision_table`: 决策表
- `web.home.views.name.gantt`: 进度（甘特图）
- `web.home.views.name.schedule_table`: 进度表
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: 服务旅程
- `web.home.views.name.matrix_general`: 关系矩阵
- `web.home.views.name.shape_atlas`: 形状图集

*zh-Hant*
- `web.home.live.try`: 試一試：改一行，例如把 wip 3 改成 wip 2。什麼都不會被儲存。
- `web.home.live.line`: 檔案第 {line} 行
- `web.home.live.reset`: 重設
- `web.home.live.reset.label`: 重設為原來的檔案
- `web.home.live.loading`: 正在載入檢視器…
- `web.home.live.drawing`: 正在畫出你的修改…
- `web.home.live.drawn`: 圖片顯示了你的修改。
- `web.home.live.restored`: 原來的圖片回來了。
- `web.home.live.pins`: 編輯時，圖片上的編號標記會隱藏。
- `web.home.live.problem`: 驗證器在第 {line} 行發現了問題：
- `web.home.live.problem.hidden`: 驗證器在第 {line} 行發現了問題，該行沒有顯示在這裡：
- `web.home.live.kept`: 圖片仍顯示你最近一次沒問題的版本。
- `web.home.live.failed`: 檢視器無法載入，所以圖片不能改變。
- `web.home.live.draw`: 檢視器無法畫出這個檔案：
- `web.home.views.text`: 這一個檔案只寫一次事實：採購流程中誰做什麼。然後它用 {count} 種不同的檢視畫出來。選一個檢視就能看到它。
- `web.home.views.label`: 同一個檔案的檢視
- `web.home.views.keys`: 用方向鍵在檢視之間移動。按 Enter 鍵顯示一個。
- `web.home.views.line`: 檔案中要求這個檢視的那一行
- `web.home.views.caption`: 第 {number} 個檢視，共 {count} 個：{title}
- `web.home.views.failed`: 無法載入那張圖片。
- `web.home.views.name.flowchart`: 流程圖
- `web.home.views.name.responsibility_graph`: 職責圖
- `web.home.views.name.raci`: RACI 矩陣
- `web.home.views.name.crud`: CRUD 矩陣
- `web.home.views.name.dfd_gane`: 資料流（Gane–Sarson）
- `web.home.views.name.dfd_yourdon`: 資料流（Yourdon）
- `web.home.views.name.structure`: 類別與介面
- `web.home.views.name.usecases`: 使用案例
- `web.home.views.name.requirements`: 需求
- `web.home.views.name.erd`: 實體與欄位
- `web.home.views.name.chen`: 陳氏圖
- `web.home.views.name.chart_bar`: 長條圖
- `web.home.views.name.chart_line`: 折線圖
- `web.home.views.name.chart_area`: 面積圖
- `web.home.views.name.chart_pie`: 圓餅圖
- `web.home.views.name.chart_donut`: 環圈圖
- `web.home.views.name.scatter`: 散佈圖
- `web.home.views.name.time_series`: 時間序列
- `web.home.views.name.record_table`: 記錄表
- `web.home.views.name.decision_table`: 決策表
- `web.home.views.name.gantt`: 進度（甘特圖）
- `web.home.views.name.schedule_table`: 進度表
- `web.home.views.name.swot`: SWOT
- `web.home.views.name.sipoc`: SIPOC
- `web.home.views.name.journey`: 服務旅程
- `web.home.views.name.matrix_general`: 關係矩陣
- `web.home.views.name.shape_atlas`: 形狀圖集

**Hand-drawn look for every diagram (counts only)**
- Changed strings for native review in fr, de, es and ja: the two conformance counts on the home page and the standard page now say 1856 (was 1802): `c.4809f976` ("1856 test cases to check against") and `c.3a8172cc` ("Plain-language rules with 1856 test cases, so independent programs draw the same picture."). Only the number changed; the wording is the earlier reviewed wording.
**Back-translation review and fix pass (2026-12-23)**
- Every fr, de, es and ja string was back-translated into English by an independent reader who had not seen the original, then compared with the English by a second reader. 234 findings (none high): 79 fr, 49 de, 72 es, 34 ja. Fixes were applied for almost all of them: about 640 strings changed across the four languages, with glossary decisions applied to every string that uses the term. Nine strings that the site redesign rewrote afterwards (fr 3, de 1, es 3, ja 2) did not get their fix. These are still machine drafts; no native speaker has reviewed them. Points a native speaker should settle: fr (non-breaking spaces, "paramètre" against "réglage", count strings for one item), de ("Designstatus", "Chart", "Lücke"), es (neutral Spanish: remaining Spain-only words "bastidor", "chincheta", "fallo", "ratón"), ja (方言, ファミリ against ファミリー, 意思決定テーブル).

## Website page text in ten more languages (2026-12-23): what a native reviewer should know

Czech, Indonesian, Italian, Korean, Polish, Portuguese (Brazil), Russian, Swedish, Simplified Chinese and Traditional Chinese had the interface translated but not the website's own page text (`content.json`, 746 strings: home, gallery names and summaries, teaching and licence pages). It is now machine-drafted in each, three translators per language, each told to follow that language's own `_glossary.json` and the register of its `website.json`; a script checked every string for placeholders, HTML tags and attributes, `<code>` spans, entities, the closing "…" and untranslated text. A back-translation review was then run for each of the ten (a blind reader translated every string back to English without seeing the original, a second reader compared it with the real English and the target text itself), and its findings were applied: Czech 63 strings changed, Indonesian 97, Italian 59, Korean 78, Polish 98, Portuguese (Brazil) 85, Russian 78, Swedish 100, Simplified Chinese 160, Traditional Chinese 180. None of the 746 strings in any language had a changed placeholder, tag or entity; no finding was rated high except one Portuguese word that meant "roles" for "documents". Each language's `_glossary.json` gained 11 to 20 terms recording the decisions (one word per idea, for example Czech "prohlížeč diagramů" for the viewer so it is not confused with a web browser, Swedish "teckensnitt" for font because the interface uses it, Indonesian "pengonversi" for converter for the same reason). This is an AI reading, **not** a native review, and all ten stay `draft`.

- **Interface labels inside bold text.** The long designer walkthrough (`c.55c7642b`) and a few others name buttons and menus in bold. A script replaced each bold label with the language's real interface string where the English label matches one interface string exactly. These could not be matched and may not read like the real menu: the menu paths (`File → New diagram…`, `File → Open a sample…`, `More → Status`), "New document…", "Add element", "Float", "Dock", and the licence name in `c.8f9bc215`. The per-language list is the `unmatched-labels.json` of the review pack.
- **Names the translators coined** for diagram types with no settled local term (for example the sunburst, bee swarm, quantile-dot, fit-check and bundled-links charts, the process decision program chart, the nominal group technique and the TOWS matrix). Please replace them with the term your community uses.
- **Words that differ between strings.** "Issues", "licence" against "PostgreSQL License", "open source", "field guide", "designer" (Italian uses both "progettista" and "designer"), the names of the three looks (Standard, Night, Sketch, Forest) against the look and theme names already in `ui.json`, and the status names (Draft, In progress, In review, Accepted).
- **Russian header.** The Russian menu words and selector labels do not fit one row at 1440 px, so Russian uses the two-row header (menu on its own row) from the start; a shorter theme label would let it fit one row.
- **Plurals.** Indonesian, Korean and both Chinese languages have no singular form; their files carry no `#one` keys.
- **Drawn text stays English** (the open point shared with every language).
# Hindi (hi) and Punjabi (pa): starting point for the native reviewer

Hindi and Punjabi were added on 2026-12-23 as full interface and website languages (`content: true`, like French, German, Spanish and Japanese), both marked **draft**. The owner's plan: a developer who is a native speaker of both reviews them on the site, and once he signs off the draft flag is removed. Until the translators fill the files, the folders `hi/` and `pa/` hold the English text as a seed and `untranslated-seed.json` lists every key still in English; the rules the translators follow are in `STYLE.md`.

**Which Punjabi.** `pa` is Punjabi as spoken and written in Punjab, India, in the Gurmukhi script, left to right. Shahmukhi (Pakistan, right to left) is not shipped; a visitor whose browser asks for `pa-PK` gets English, not Gurmukhi. Use Indian-Punjab vocabulary, Western digits 0 to 9, and Indian conventions for dates and units.

**Register.** Formal and polite: Hindi आप, Punjabi ਤੁਸੀਂ.

**Glossary decisions to confirm first** (`hi/_glossary.json`, `pa/_glossary.json`; proposed by the maintainers, not reviewed). Technical terms are the common English loanwords in the language's own script, as Indian software does; ordinary words are plain Hindi or Punjabi.
- Hindi: डायग्राम (diagram), व्यूअर (viewer), वेरिफ़ायर (verifier), डिज़ाइनर (designer), प्रोफ़ाइल, पैलेट, इंस्पेक्टर, नेविगेटर, डेटासेट, प्रीसेट are loanwords. Plain words: दृश्य (view), तत्व (element), कार्यक्षेत्र (work area), गुण (properties), रूप-रंग (appearance), प्रतीक (symbol), मसौदा (draft), सत्यापित करें (verify), त्रुटि (error), दस्तावेज़ (document), स्रोत (source), निर्यात करें (export), पूर्ववत करें and फिर से करें (undo, redo), संबंध (relation), भूमिका (role), पुनर्व्यवस्थित करें (reflow), डॉक करें (dock). Unsure: "diagnostic" is डायग्नोस्टिक (the loanword) because निदान reads as medical; "fit" is फ़िट करें; "reflow" is a long word for a toolbar button.
- Punjabi: ਡਾਇਗ੍ਰਾਮ, ਵਿਊਅਰ, ਵੈਰੀਫਾਇਰ, ਡਿਜ਼ਾਈਨਰ, ਪ੍ਰੋਫਾਈਲ, ਪੈਲੇਟ, ਇੰਸਪੈਕਟਰ, ਨੈਵੀਗੇਟਰ, ਡੇਟਾਸੈੱਟ, ਪ੍ਰੀਸੈੱਟ are loanwords. Plain words: ਦ੍ਰਿਸ਼ (view), ਤੱਤ (element), ਕੰਮ ਦਾ ਖੇਤਰ (work area), ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ (properties), ਦਿੱਖ (appearance), ਚਿੰਨ੍ਹ (symbol), ਖਰੜਾ (draft), ਜਾਂਚ ਕਰੋ (verify), ਗਲਤੀ (error), ਦਸਤਾਵੇਜ਼ (document), ਸਰੋਤ (source), ਅਣਕੀਤਾ ਕਰੋ and ਮੁੜ ਕਰੋ (undo, redo), ਸੰਬੰਧ (relation), ਭੂਮਿਕਾ (role), ਮੁੜ-ਵਿਉਂਤੋ (reflow). Unsure: ਖਰੜਾ for "draft" (a word for a rough copy), the spelling ਗਲਤੀ against ਗ਼ਲਤੀ, ਅਣਕੀਤਾ ਕਰੋ for undo, and whether ਐਕਸਪੋਰਟ ਕਰੋ should be a plainer word.
- **Month names of the gantt scale** (standard, `rendering-grid.md` 14.6): Hindi जन॰ फ़र॰ मार्च अप्रैल मई जून जुल॰ अग॰ सित॰ अक्टू॰ नव॰ दिस॰; Punjabi ਜਨ ਫ਼ਰ ਮਾਰਚ ਅਪ੍ਰੈ ਮਈ ਜੂਨ ਜੁਲਾ ਅਗ ਸਤੰ ਅਕਤੂ ਨਵੰ ਦਸੰ. These are the short forms the computer's locale data gives for each language, with the year in digits 0 to 9; a native reviewer should confirm they are the forms an Indian reader expects.

**Fonts.** Noto Sans Devanagari and Noto Sans Gurmukhi (SIL Open Font License 1.1) are bundled and loaded only while the language is on screen; see `fonts/README.md`. Check on the site that conjuncts, matras and the Gurmukhi sub-joined letters (for example क्ष, ज्ञ, ਪ੍ਰ, ਸ੍ਵ) are drawn correctly, that no line is clipped, and that the language menu entry reads "हिन्दी · मसौदा" and "ਪੰਜਾਬੀ · ਖਰੜਾ" (the draft marking comes from `web.language.draft`).

**Still English by design.** The words drawn inside diagram pictures (the open point shared with every language), file names, product names, licence names and the licence-credit sentence for the two fonts on the licence page (`data-sbn-no-i18n`).

## Hindi and Punjabi: how the draft was checked, and what is left for the native reviewer

- **First draft.** Machine-written in nine chunks per language against the glossary and `STYLE.md`, applied with `tooling/language-fill.mjs`, which refuses values that are the English text, are in the wrong script, or break a placeholder or tag.
- **Back-translation review (2026-12-23).** Independent readers translated every string back into English without seeing the original; a second reader compared that with the real English. Findings: Hindi 125 (2 high, 36 medium, 87 low), Punjabi 209 (7 high, 80 medium, 122 low); none was a broken placeholder. The fixes were applied (Hindi 289 strings, Punjabi 354) and each language's glossary grew (Hindi 98 terms, Punjabi 86) so one word is used for one idea. This is an AI reading of the text, **not** a native review; both languages stay `draft`.
- **Names kept in Latin script** (`same-as-english.json`, in both languages): `sbnd_v1.00`, `Weaver`, `github.com`, `ScratchBird CDE`, `BPMN 2.0 XML`, `Structurizr DSL` and the two links that carry only a product name. Confirm they should stay Latin.
- **Please decide first:** loanword or Hindi/Punjabi word for constraint, asset, float, workspace, lesson, lineage, state (Hindi); the Punjabi renderings of "opacity", "delete" and the greeting "Say hello" (`c.93b2b9ee`, left as written); the three Hindi wordings for "in progress" were merged into one.
- **English source worth a look.** `designer.grid.dashLeft` and `ruleDashLeft` say "left" where they mean "the part not drawn"; the translations follow the meaning, not the word.

**Cohort retention matrix (added with `cohort.retention@1`)**
- New strings in all 16 other languages: `gallery.cohort.retention@1.name` and `.summary` (English name "Cohort retention matrix"), and the five strings that carry the number of profiles (221) and of conformance cases (1883), where only the digits changed. These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Cohort`, `Size`, `All cohorts`, `weighted, cohorts with this period only`, `Notes`, `c cohorts, p periods`, the legend and the period label) are drawn in English and are not translated, the same open point as for the earlier diagram types.

**Multi-touch attribution record (added with `attribution.record@1`)**
- New strings in all 16 other languages: `gallery.attribution.record@1.name` and `.summary` (English name "Multi-touch attribution record"), and the strings that carry the number of profiles (222) and of conformance cases (1919), where only the digits changed. These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Credit by channel`, `Channel`, `Total`, `Notes`, `Not drawn`, the model rules, `value`, `day`, `no touches` and the caption) are drawn in English and are not translated, the same open point as for the earlier diagram types.

**OLAP cube and measure model (added with `olap.cube@1`)**
- New strings in all 16 other languages: `gallery.olap.cube@1.name` and `.summary` (English name "OLAP cube and measures"), and the strings that carry the number of profiles (223) and of conformance cases (1971), where only the digits changed. These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Measures`, `Slice`, `Total`, `Rows`, `Notes`, `Not drawn`, `n/a`, the aggregation words and the caption) are drawn in English and are not translated, the same open point as for the earlier diagram types.

**Causal-loop diagram (added with `causal.loop@1`)**
- New strings in all 16 other languages: `gallery.causal.loop@1.name` and `.summary` (English name "Causal-loop diagram"), and the strings that carry the number of profiles (224) and of conformance cases (1998), where only the digits changed. These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Loops`, `Loop`, `Path`, `Kind`, `Negative links`, `no loops`, `reinforcing`, `balancing`, `more loops exist than are listed`, the caption and the lines under the table) are drawn in English and are not translated, the same open point as for the earlier diagram types.

**Production and fulfilment flow (added with `production.flow@1`)**
- New strings in all 16 other languages: `gallery.production.flow@1.name` and `.summary` (English name "Production and fulfilment flow"). These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (the status words `planned`, `in-progress`, `blocked`, `done`, the constraint types `capacity`, `material`, `time`, `other`, and `Work records by status`, `Work in progress`, `Handed in`, `Handed out`, `Notes`, `Not drawn`) are fixed English words, as in the other diagram types.

**Returns and circular flows (added with `circular.returns@1`)**
- New strings in all 16 other languages: `gallery.circular.returns@1.name` and `.summary` (English name "Returns and circular flows"). These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Product returned`, `Return reason`, `Assessment`, `Disposition`, `Recovery`, `next cycle`, `Products returned`, `By reason`, `By disposition`, `Returns`, `Quantity`, `Share`, `Recovery evidence`, `Notes`, `Not counted`, `n/a`, the six disposition words and the caption) are drawn in English and are not translated, the same open point as for the earlier diagram types.

**Procurement flow (added with `procurement.flow@1`)**
- New strings in all 16 other languages: `gallery.procurement.flow@1.name` and `.summary` (English name "Procurement flow"). These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Need`, `Sourcing plan`, `Alternatives and evaluation`, `Supplier handoff`, `Order status`, `Criterion`, `Weight`, `Weighted score`, `Notes`, `Not drawn`, `n/a`, `For need:`, `Follows:`, the seven status words, `as of`) are drawn by the renderer in English and are not translated. The number-bearing strings (profiles, gallery entries, views, conformance cases) are left to the integration step of the batch.

**Stock-and-flow diagram (added with `stock.flow@1`)**
- New strings in all 16 other languages: `gallery.stock.flow@1.name` and `.summary` (English name "Stock and flow with a simulation"), and the strings that carry the number of profiles, gallery entries and views, where only the digits changed. These are **machine drafts** (not reviewed by a native speaker); the stamps were refreshed with `language-source.mjs --stamp`. The words drawn inside the diagram (`Auxiliaries and constants`, `Flows`, `Results`, `Not simulated`, `Notes`, `Not drawn`, `Flow`, `From`, `To`, `Rate`, `Unit`, `step`, `time`, `value`, `initial`, `symbol`, `cloud`, `(no name)` and the caption) are drawn in English and are not translated, the same open point as for the earlier diagram types.

**SCOR supply-chain mapping (added with `scor.map@1`)**
- New strings in all 16 other languages: `gallery.scor.map@1.name` and `.summary` (English name "Supply chain map"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording. The security and service-management records were then moved to Software and IT, so the quality group's blurb was shortened and re-translated.


**Scenario calculations (added with `scenario.calc@1`)**
- New strings in all 16 other languages: `gallery.scenario.calc@1.name` and `.summary` (English name "Scenario calculations"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording. The security and service-management records were then moved to Software and IT, so the quality group's blurb was shortened and re-translated.

**Capability development plan (added with `capability.plan@1`)**
- New strings in all 16 other languages: `gallery.capability.plan@1.name` and `.summary` (English name "Capability development plan"). These are **machine drafts** (not reviewed by a native speaker). The words drawn inside the diagram (`Current`, `Target`, `Evidence`, `Actions`, `Source`, `Owner`, `Due`, `Status`, the status words `planned`, `in-progress`, `done`, `dropped`, `Gap`, `None written`, `Not drawn`, `Notes` and the sentence beginning `Author's assessment`) are fixed English words, as in the other diagram types.

**Organisation change analysis (added with `org.change@1`)**
- New strings in all 16 other languages: `gallery.org.change@1.name` and `.summary` (English name "Organisation change analysis"). These are **machine drafts** (not reviewed by a native speaker). The words drawn inside the diagram (the status words `planned`, `in-progress`, `done`, `dropped`, the table headings and the sentences about the author's values and about concerns with no linked intervention) are fixed English words, as in the other diagram types.

**Role and responsibility design (added with `role.resp@1`)**
- New strings in all 16 other languages: `gallery.role.resp@1.name` and `.summary` (English name "Role and responsibility design"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording. The security and service-management records were then moved to Software and IT, so the quality group's blurb was shortened and re-translated.


**Stakeholder map (added with `stakeholder.map@1`)**
- New strings in all 16 other languages: `gallery.stakeholder.map@1.name` and `.summary` (English name "Stakeholder map"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording. The security and service-management records were then moved to Software and IT, so the quality group's blurb was shortened and re-translated.


**Wardley map (added with `wardley.map@1`)**
- New strings in all 16 other languages: `gallery.wardley.map@1.name` and `.summary` (English name "Wardley map"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording. The security and service-management records were then moved to Software and IT, so the quality group's blurb was shortened and re-translated.

**Gallery groups regrouped (2026-12-28)**
- The group "Projects and processes" (`gallery.audience.proc.*`) was split into five: `flow`, `plan`, `qual`, `agile` and `ops` (title and blurb each, in all 16 other languages). The old `proc` strings were removed. All ten new strings per language are **machine drafts**, including in French, German, Spanish and Punjabi where earlier strings were signed off; a reviewer should confirm the wording. The security and service-management records were then moved to Software and IT, so the quality group's blurb was shortened and re-translated.

**Process conformance (added with `process.conformance@1`)**
- New strings in all 16 other languages: `gallery.process.conformance@1.name` and `.summary` (English name "Process conformance"). These are **machine drafts** (not reviewed by a native speaker). The words drawn inside the diagram (the results `conforms`, `first invalid event` and `incomplete`, the table headings and the sentences about the author's model) are fixed English words, as in the other diagram types.

**Process discovery from events (added with `process.discovery@1`)**
- New strings in all 16 other languages: `gallery.process.discovery@1.name` and `.summary` (English name "Process discovery from events"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording.


**Process performance from events (added with `process.performance@1`)**
- New strings in all 16 other languages: `gallery.process.performance@1.name` and `.summary` (English name "Process performance from events"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording.


**BIM issue coordination (added with `bim.issues@1`)**
- New strings in all 16 other languages: `gallery.bim.issues@1.name` and `.summary` (English name "BIM issue coordination"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording.


**BIM information requirements (added with `bim.requirements@1`)**
- New strings in all 16 other languages: `gallery.bim.requirements@1.name` and `.summary` (English name "BIM information requirements"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording.


**Emissions inventory (added with `emissions.inventory@1`)**
- New strings in all 16 other languages: `gallery.emissions.inventory@1.name` and `.summary` (English name "Emissions inventory"). These are **machine drafts** (not reviewed by a native speaker); a reviewer should confirm the wording.

**Gallery groups regrouped again (2026-12-28)**
- New groups `itsvc` (IT service and security), `arch` (Architecture frameworks), `stat` (Statistical charts) and `tree` (Maps, trees and hierarchies): title and blurb each, and a shorter blurb for `num` (Charts and numbers), in all 16 other languages. These nine strings per language are **machine drafts**, including in French, German, Spanish and Punjabi where earlier strings were signed off; a reviewer should confirm the wording.
