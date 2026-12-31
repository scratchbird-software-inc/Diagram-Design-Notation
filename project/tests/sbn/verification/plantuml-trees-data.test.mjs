// Converters: PlantUML outline, schedule and data diagrams (mindmap, wbs, gantt, json, yaml) into SBN.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromPlantUml} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (result, kind) => result.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const has = (r, lines) => { for (const line of lines) assert.ok(r.sbnd.includes(line), line + '\n' + r.sbnd); };

test('mindmap: OrgMode levels, sides, boxless, multi-line and code text become a mind map with branch sides', async () => {
    const r = fromPlantUml(`@startmindmap
title Platforms
* Debian
** Ubuntu
***_ Linux Mint
**[#lightgreen] LMDE
left side
** Windows
**:two
lines;
** <code>x = 1</code>
@endmindmap`);
    assert.equal(r.profile, 'mindmap.basic@1'); assert.equal(r.diagram, 'mindmap');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['view "Platforms" as mindmap.basic@1', 'element "Debian" as object', 'element "two lines" as object', 'element "x = 1" as object', 'connect "Debian" to "Ubuntu" as assoc', 'connect "Ubuntu" to "Linux Mint" as assoc']);
    const side = name => new RegExp(`use "branch ${name}" named[\\s\\S]*?route.source_side "(east|west)"`).exec(r.sbnd)?.[1];
    assert.equal(side('Ubuntu'), 'east'); assert.equal(side('LMDE'), 'east'); assert.equal(side('Windows'), 'west'); assert.equal(side('two lines'), 'west');
    assert.ok(notes(r, 'dropped').some(m => /Colour/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Boxless/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Multi-line/.test(m)));
});

test('mindmap: + and - choose the side, deeper levels continue outward, indented bullets are read', async () => {
    const r = fromPlantUml('@startmindmap\n+ OS\n++ Ubuntu\n+++ Mint\n-- Windows 95\n--- Windows 98\n@endmindmap');
    assert.deepEqual(await errors(r.sbnd), []);
    assert.match(r.sbnd, /use "branch Ubuntu"[\s\S]*?"east"/); assert.match(r.sbnd, /use "branch Windows 95"[\s\S]*?"west"/);
    has(r, ['connect "Windows 95" to "Windows 98" as assoc']);
    const md = fromPlantUml('@startmindmap\n* Root\n * Child\n  * Grandchild\n@endmindmap');
    assert.deepEqual(await errors(md.sbnd), []);
    has(md, ['connect "Root" to "Child" as assoc', 'connect "Child" to "Grandchild" as assoc']);
});

test('mindmap: a second root, a skipped level, links, stereotypes, an empty body and odd lines are reported, never thrown', async () => {
    const r = fromPlantUml('@startmindmap\n* One\n*** Deep [[http://x.test label]] <<hot>>\n* Two\n** Under two\nrandom words\n@endmindmap');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['element "Deep label" as object', 'connect "One" to "Deep label" as assoc']);
    assert.ok(!r.sbnd.includes('Under two'));
    assert.ok(notes(r, 'unsupported').some(m => /second root/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Statement not understood: random words/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /skips a level/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Link/.test(m)) && notes(r, 'dropped').some(m => /Stereotype/.test(m)));
    const empty = fromPlantUml('@startmindmap\n@endmindmap');
    assert.equal(empty.sbnd, ''); assert.equal(empty.report.length, 1);
});

test('wbs: levels become decomposition tasks; sides, boxless and direction marks are reported', async () => {
    const r = fromPlantUml(`@startwbs
* Website
** Design
*** Wireframes
**_ Build
*** CMS
-- Review
**< Hanging
@endwbs`);
    assert.equal(r.profile, 'wbs.tree@1'); assert.equal(r.diagram, 'wbs');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['element "Website" as analysis.task', 'connect "Website" to "Design" as analysis.decomposes', 'connect "Design" to "Wireframes" as analysis.decomposes', 'connect "Build" to "CMS" as analysis.decomposes', 'connect "Website" to "Review" as analysis.decomposes']);
    assert.ok(notes(r, 'approximated').some(m => /hang to the left/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Boxless/.test(m)));
    const empty = fromPlantUml('@startwbs\n@endwbs');
    assert.equal(empty.sbnd, ''); assert.equal(empty.report.length, 1);
});

const GANTT = `@startgantt
title Release plan
Project starts 2020-07-01
saturday are closed
sunday are closed
2020-07-13 is closed
-- Design --
[Prototype design] as [PD] lasts 15 days
[Prototype design] is colored in Fuchsia/GreenYellow
[Test prototype] lasts 10 days and is 40% complete
[Test prototype] starts at [Prototype design]'s end
-- Build --
then [Build it] lasts 2 weeks
[Release] happens at [Build it]'s end
[Party] happens 2020-08-01
@endgantt`;
test('gantt: durations, closed days, then, starts at, happens, completion, sections and colours', async () => {
    const r = fromPlantUml(GANTT);
    assert.equal(r.profile, 'timeline.basic@1'); assert.equal(r.diagram, 'gantt');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['view "Release plan" as timeline.basic@1', 'element "Prototype design" as activity', 'start "2020-07-01"', 'end "2020-07-23"', 'duration "15d"', 'task_id "PD"', 'section "Design"', 'percent_complete 40', 'milestone true', 'calendar "business"', 'connect "Prototype design" to "Test prototype" as analysis.precedes', 'connect "Build it" to "Release" as analysis.precedes']);
    assert.ok(notes(r, 'dropped').some(m => /colour/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /business calendar/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /weeks/.test(m)));
});

test('gantt: explicit dates, a dependency arrow and an end date; the Mermaid gantt writer is unchanged', async () => {
    const r = fromPlantUml('@startgantt\nProject starts the 1st of march 2021\n[A] lasts 3 days\n[B] starts 2021-03-10 and ends 2021-03-12\n[A] -> [B]\n@endgantt');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['start "2021-03-01"', 'end "2021-03-04"', 'start "2021-03-10"', 'end "2021-03-13"', 'connect "A" to "B" as analysis.precedes']);
    const m = await mod('convert/src/index.js').then(x => x.fromMermaid('gantt\n dateFormat YYYY-MM-DD\n section S\n A :a1, 2021-03-01, 3d\n B :after a1, 2d\n'));
    assert.deepEqual(await errors(m.sbnd), []); has(m, ['start "2021-03-04"', 'end "2021-03-06"', 'connect "A" to "B" as analysis.precedes']);
});

test('gantt: unreadable or unsatisfiable tasks are left out and reported; no project start is reported; empty body does not throw', async () => {
    const r = fromPlantUml('@startgantt\n[A] lasts 3 days\n[B] starts D+3\n[C] on {Bob} lasts 1 day\n[F] starts at [G]\'s end\n[G] starts at [F]\'s end and lasts 1 day\n[Z] is deleted\nfoo bar\n@endgantt');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['element "A" as activity', 'element "C" as activity', 'start "1970-01-01"']);
    assert.ok(!r.sbnd.includes('element "B"') && !r.sbnd.includes('element "F"'));
    assert.ok(notes(r, 'unsupported').some(m => /relative days/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /depend on themselves/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Statement not understood: foo bar/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /resource/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Project starts/.test(m)));
    const empty = fromPlantUml('@startgantt\n@endgantt');
    assert.equal(empty.sbnd, ''); assert.equal(empty.report.length >= 1, true);
});

test('json: objects and arrays become linked elements with a key/type/value table; highlights are dropped', async () => {
    const r = fromPlantUml(`@startjson
#highlight "name"
{"name": "John", "age": 27, "alive": true, "spouse": null,
 "address": {"city": "New York", "geo": {"lat": 40.7}},
 "phones": [{"type": "home"}, "x"], "empty": {}}
@endjson`);
    assert.equal(r.profile, 'sbn@1'); assert.equal(r.diagram, 'json');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['key.type.value', '"name".string."John"', '"age".number."27"', '"alive".boolean."true"', '"spouse".null.', 'element "address geo" as object : "geo"', 'connect "address" to "address geo" as assoc : "geo"', 'connect "phones" to "phones [0]" as assoc : "[0]"', '"[1]".string."x"', 'element "empty" as object']);
    assert.ok(notes(r, 'dropped').some(m => /Highlight/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /tree of data elements/.test(m)));
});

test('json: invalid JSON, a bare value and an empty body are reported, not thrown', async () => {
    for (const body of ['{"a": ', '42', '']) {
        const r = fromPlantUml(`@startjson\n${body}\n@endjson`);
        assert.equal(r.sbnd, ''); assert.ok(notes(r, 'unsupported').length >= 1, body);
    }
});

test('yaml: mappings, lists, nested lists of mappings, flow collections, quoted text and text blocks', async () => {
    const r = fromPlantUml(`@startyaml
doe: "a deer, a female deer"
pi: 3.14159
xmas: true
nothing:
birds:
  - huey
  - dewey
fifth:
  partridges:
    count: 1
items:
  - name: a
    qty: 1
  - name: b
flow: {a: 1, b: [x, y]}
text: |
  line one
  line two
@endyaml`);
    assert.equal(r.profile, 'sbn@1'); assert.equal(r.diagram, 'yaml');
    assert.deepEqual(await errors(r.sbnd), []);
    has(r, ['"doe".string."a deer, a female deer"', '"pi".number."3.14159"', '"xmas".boolean."true"', '"nothing".null.', '"[0]".string."huey"', 'element "fifth partridges" as object : "partridges"', '"count".number."1"', 'connect "items" to "items [0]" as assoc : "[0]"', '"name".string."a"', 'element "flow b" as object : "b"', '"text".string."line one line two"']);
    assert.ok(notes(r, 'approximated').some(m => /Line breaks/.test(m)));
});

test('yaml: anchors, a second document, bad indentation and an empty body are reported, not thrown', async () => {
    for (const body of ['a: &x 1\nb: *x', 'a: 1\n---\nb: 2', 'a: 1\n   b: 2', '']) {
        const r = fromPlantUml(`@startyaml\n${body}\n@endyaml`);
        assert.equal(r.sbnd, ''); assert.ok(notes(r, 'unsupported').length >= 1, JSON.stringify(body));
    }
});
