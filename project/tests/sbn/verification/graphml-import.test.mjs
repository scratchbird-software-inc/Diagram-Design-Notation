// Converters: GraphML into SBN. A graph is a generic SBN diagram (sbn@1); yEd's geometry is kept as pinned positions.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromGraphMl} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (r, kind) => r.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const NS = 'xmlns="http://graphml.graphdrawing.org/xmlns"';
const gml = (body, extra = '') => `<?xml version="1.0" encoding="UTF-8"?>\n<graphml ${NS} ${extra}>\n${body}\n</graphml>`;
const ok = async r => { assert.ok(r.sbnd, JSON.stringify(r.report)); assert.equal(r.profile, 'sbn@1'); assert.equal(r.diagram, 'graphml'); assert.deepEqual(await errors(r.sbnd), []); };

test('a plain graph: nodes with labels from data, node data as a table, undirected and directed edges, key defaults', async () => {
    const r = fromGraphMl(gml(`<key id="n" for="node" attr.name="name" attr.type="string"/><key id="c" for="node" attr.name="color" attr.type="string"><default>green</default></key><key id="w" for="edge" attr.name="weight" attr.type="double"/>
<graph id="G" edgedefault="undirected"><node id="a"><data key="n">Alice</data><data key="c">blue</data></node><node id="b"><data key="n">Bob</data></node><node id="c"/>
<edge source="a" target="b"><data key="w">0.5</data></edge><edge source="b" target="c"/><edge source="c" target="a" directed="true"/></graph>`));
    await ok(r);
    assert.match(r.sbnd, /element "a" as object : "Alice"/);
    assert.match(r.sbnd, /"color"\.string\."blue"/);
    assert.match(r.sbnd, /element "b" as object : "Bob"[\s\S]*"color"\.string\."green"/, 'the key default applies');
    assert.match(r.sbnd, /connect "a" to "b" as assoc\s+with\s+description "weight: 0\.5"/);
    assert.match(r.sbnd, /connect "b" to "c" as assoc\n/);
    assert.match(r.sbnd, /connect "c" to "a" as depends/);
    assert.ok(notes(r, 'approximated').some(m => /undirected edge is drawn as an "associated" line/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /directed edge is drawn as a dependency arrow/.test(m)));
});

test('a directed graph: every edge is a dependency arrow; types become number and boolean; & in a label is decoded', async () => {
    const r = fromGraphMl(gml(`<key id="l" for="node" attr.name="label" attr.type="string"/><key id="s" for="node" attr.name="size" attr.type="int"/><key id="o" for="node" attr.name="active" attr.type="boolean"/>
<graph edgedefault="directed"><node id="a"><data key="l">Alpha &amp; Omega</data><data key="s">30</data><data key="o">true</data></node><node id="b"/><edge source="a" target="b"/></graph>`));
    await ok(r);
    assert.match(r.sbnd, /element "a" as object : "Alpha & Omega"/);
    assert.match(r.sbnd, /"size"\.number\."30"/); assert.match(r.sbnd, /"active"\.boolean\."true"/);
    assert.match(r.sbnd, /connect "a" to "b" as depends/);
});

const YED = gml(`<key for="node" id="d6" yfiles.type="nodegraphics"/><key for="edge" id="d9" yfiles.type="edgegraphics"/>
<graph edgedefault="directed" id="G">
<node id="n0" yfiles.foldertype="group"><data key="d6"><y:ProxyAutoBoundsNode><y:Realizers active="0"><y:GroupNode><y:Geometry height="200.0" width="300.0" x="20.0" y="20.0"/><y:NodeLabel>Backend</y:NodeLabel></y:GroupNode></y:Realizers></y:ProxyAutoBoundsNode></data>
<graph edgedefault="directed" id="n0:"><node id="n0::n0"><data key="d6"><y:ShapeNode><y:Geometry height="40.0" width="100.0" x="50.0" y="60.0"/><y:NodeLabel>API</y:NodeLabel><y:Shape type="rectangle"/></y:ShapeNode></data></node>
<node id="n0::n1"><data key="d6"><y:ShapeNode><y:Geometry height="40.0" width="100.0" x="180.0" y="140.0"/><y:NodeLabel>Database</y:NodeLabel><y:Shape type="ellipse"/></y:ShapeNode></data></node>
<edge id="e0" source="n0::n0" target="n0::n1"><data key="d9"><y:PolyLineEdge><y:Path sx="0" sy="0" tx="0" ty="0"><y:Point x="230.0" y="80.0"/></y:Path><y:Arrows source="none" target="standard"/><y:EdgeLabel>reads</y:EdgeLabel></y:PolyLineEdge></data></edge></graph></node>
<node id="n1"><data key="d6"><y:ShapeNode><y:Geometry height="40.0" width="100.0" x="60.0" y="300.0"/><y:NodeLabel>Browser</y:NodeLabel></y:ShapeNode></data></node>
<edge id="e1" source="n1" target="n0::n0"><data key="d9"><y:PolyLineEdge><y:Arrows source="standard" target="standard"/><y:EdgeLabel>HTTP</y:EdgeLabel></y:PolyLineEdge></data></edge>
<edge id="e2" source="n1" target="n0"/></graph>`, 'xmlns:y="http://www.yworks.com/xml/graphml"');
test('yEd with a group: the group is a region with its bounds and its members stay pinned (the frame is drawn around pinned elements), labels and arrowheads are kept', async () => {
    const r = fromGraphMl(YED);
    await ok(r);
    assert.match(r.sbnd, /layout\s+algorithm "manual"\s+routing "orthogonal"/);
    assert.match(r.sbnd, /id "Backend group"\s+name "Backend"\s+bounds\s+x 20\s+y 20\s+width 300\s+height 200\s+members\s+item\s+id "n0::n0"\s+item\s+id "n0::n1"/);
    assert.match(r.sbnd, /element "n0::n0" as object : "API"\s+with\s+id "n0::n0"\s+position\s+x 25\s+y 50\s+size\s+width 150\s+height 60\s+pinned true/, 'centre (100,80) kept at 150 x 60');
    assert.match(r.sbnd, /element "n1" as object : "Browser"\s+with\s+position\s+x 35\s+y 290/);
    assert.ok(!notes(r).some(m => /groups/i.test(m) && /not kept/.test(m)), 'nothing is dropped for groups any more');
    assert.match(r.sbnd, /connect "n0::n0" to "n0::n1" as depends : "reads"/);
    assert.match(r.sbnd, /connect "n1" to "n0::n0" as depends : "HTTP"/); assert.match(r.sbnd, /connect "n0::n0" to "n1" as depends : "HTTP"/);
    assert.ok(notes(r, 'unsupported').some(m => /Edge n1 to n0 ends at a group/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Edge routes \(bends and anchors\) are not carried/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /arrowheads at both ends are drawn as two arrows/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Node shapes .* plain boxes/.test(m)));
    assert.ok(notes(r, 'dropped').some(m => /Colours, fonts, line styles/.test(m)));
});

const FLAT = gml(`<key for="node" id="d6" yfiles.type="nodegraphics"/><key for="edge" id="d9" yfiles.type="edgegraphics"/>
<graph edgedefault="directed" id="G">
<node id="n0"><data key="d6"><y:ShapeNode><y:Geometry height="30.0" width="80.0" x="40.0" y="40.0"/><y:NodeLabel>Idea</y:NodeLabel><y:Shape type="roundrectangle"/></y:ShapeNode></data></node>
<node id="n1"><data key="d6"><y:ShapeNode><y:Geometry height="50.0" width="90.0" x="140.0" y="180.0"/><y:NodeLabel>Is it fun?</y:NodeLabel><y:Shape type="diamond"/></y:ShapeNode></data></node>
<node id="n2"><data key="d6"><y:ShapeNode><y:Geometry height="200.0" width="300.0" x="400.0" y="40.0"/><y:NodeLabel>Wide box</y:NodeLabel></y:ShapeNode></data></node>
<node id="n3"/>
<edge id="e0" source="n0" target="n1"><data key="d9"><y:PolyLineEdge><y:Path sx="0" sy="0" tx="0" ty="0"><y:Point x="100" y="100"/></y:Path><y:Arrows source="none" target="standard"/><y:EdgeLabel>try</y:EdgeLabel></y:PolyLineEdge></data></edge>
<edge id="e1" source="n1" target="n2"><data key="d9"><y:PolyLineEdge><y:Arrows source="standard" target="none"/></y:PolyLineEdge></data></edge></graph>`, 'xmlns:y="http://www.yworks.com/xml/graphml"');
test('yEd without groups: positions are pinned (manual layout); a box smaller than SBN needs is enlarged around its centre; a node with no geometry is placed by SBN', async () => {
    const r = fromGraphMl(FLAT);
    await ok(r);
    assert.match(r.sbnd, /layout\s+algorithm "manual"\s+routing "orthogonal"/);
    assert.match(r.sbnd, /element "n0" as object : "Idea"\s+with\s+position\s+x 5\s+y 25\s+size\s+width 150\s+height 60\s+pinned true/, 'centre (80,55) kept at 150 x 60');
    assert.match(r.sbnd, /element "n1" as object : "Is it fun\?"\s+with\s+position\s+x 110\s+y 175\s+size\s+width 150\s+height 60\s+pinned true/);
    assert.match(r.sbnd, /element "n2" as object : "Wide box"\s+with\s+position\s+x 400\s+y 40\s+size\s+width 300\s+height 200\s+pinned true/, 'a larger box keeps its size');
    assert.match(r.sbnd, /element "n3" as object\n/);
    assert.match(r.sbnd, /connect "n0" to "n1" as depends : "try"/);
    assert.match(r.sbnd, /connect "n2" to "n1" as depends/, 'an arrowhead at the source end is drawn from the target to the source');
    assert.ok(notes(r, 'approximated').some(m => /Boxes smaller than SBN's box needs/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /1 node has no position in the file/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Edge routes \(bends and anchors\) are not carried/.test(m)));
});

test('a file with no geometry gets no layout block and no pinned positions; nested graphs become nested regions', async () => {
    const r = fromGraphMl(gml(`<graph id="G" edgedefault="undirected"><node id="g1"><graph id="g1:" edgedefault="undirected"><node id="x"/><node id="y"/><node id="g2"><graph id="g2:" edgedefault="undirected"><node id="z"/></graph></node></graph></node><node id="w"/><edge source="x" target="z"/><edge source="y" target="w"/></graph>`));
    await ok(r);
    assert.doesNotMatch(r.sbnd, /layout|pinned/);
    assert.match(r.sbnd, /id "g2 group"\s+name "g2"\s+parent "g1 group"\s+members\s+item\s+id "z"/);
    assert.match(r.sbnd, /id "g1 group"\s+name "g1"\s+members\s+item\s+id "x"\s+item\s+id "y"/);
});

test('what cannot be drawn is reported: hyperedges, edges to missing nodes or groups, self loops, ports, duplicate nodes; several graphs convert one at a time', async () => {
    const r = fromGraphMl(gml(`<graph id="G" edgedefault="directed"><node id="a"><port name="p"/></node><node id="b"/><node id="b"/><edge source="a" target="b" sourceport="p"/><edge source="b" target="b"/><edge source="a" target="zzz"/><hyperedge><endpoint node="a"/><endpoint node="b"/></hyperedge></graph><graph id="H"><node id="h"/></graph>`));
    await ok(r);
    const u = notes(r, 'unsupported').join(' | ');
    for (const re of [/Hyperedges/, /itself cannot be drawn/, /zzz is not a node/, /defined twice/, /Graph 2 \("H"\) is not converted/]) assert.match(u, re);
    assert.ok(notes(r, 'dropped').some(m => /Ports are not carried/.test(m)));
    assert.equal(fromGraphMl(gml(`<graph id="G"><node id="a"/></graph><graph id="H"><node id="h"/></graph>`), {graph: 'H'}).sbnd.includes('"h"'), true);
    assert.match(notes(fromGraphMl(gml('<graph><node id="a"/></graph>'), {graph: 4})).join(), /no graph 4/);
});

test('the XML is read safely and nothing throws: entities in a DOCTYPE are never expanded, broken, empty and non-GraphML input is reported', async () => {
    const xxe = fromGraphMl('<?xml version="1.0"?>\n<!DOCTYPE graphml [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>\n<graphml><graph edgedefault="directed"><node id="n&xxe;"/><node id="m"/>');
    assert.ok(!/root:/.test(xxe.sbnd)); assert.match(notes(xxe).join(), /DOCTYPE/);
    assert.equal(fromGraphMl('').sbnd, '');
    assert.match(notes(fromGraphMl('<html><body/></html>')).join(), /not GraphML/);
    assert.match(notes(fromGraphMl(gml(''))).join(), /no <graph>/);
    assert.match(notes(fromGraphMl(gml('<graph edgedefault="directed"></graph>'))).join(), /no nodes/);
    for (const bad of ['<graphml', '<graphml><graph', '\u0000\u0001', '<graphml><graph><node/><edge/></graph></graphml>', '<a>'.repeat(300), '<graphml><graph>' + '<node id="x"/>'.repeat(10) + '</graph>']) assert.doesNotThrow(() => fromGraphMl(bad), bad.slice(0, 30));
});

test('the "Coming from GraphML?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-graphml.json', 'utf8'));
    assert.ok(pairs.length >= 3);
    for (const pair of pairs) {
        assert.equal(fromGraphMl(pair.graphml).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-graphml.json');
        assert.deepEqual(await errors(pair.sbnd), [], pair.title);
    }
});
