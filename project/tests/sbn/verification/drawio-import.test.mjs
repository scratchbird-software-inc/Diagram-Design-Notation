// Converters: draw.io (diagrams.net) into SBN. A page is a generic SBN diagram (sbn@1); positions are kept as pinned,
// containers are groups with absolute bounds, and compressed pages (base64 of raw DEFLATE of URL-encoded XML) are read.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {deflateRawSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromDrawio} = await mod('convert/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (r, kind) => r.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const ok = async r => { assert.ok(r.sbnd, JSON.stringify(r.report)); assert.equal(r.profile, 'sbn@1'); assert.equal(r.diagram, 'drawio'); for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level); };
const pack = xml => deflateRawSync(Buffer.from(encodeURIComponent(xml))).toString('base64');
const model = cells => `<mxGraphModel dx="1" dy="1" grid="1" gridSize="10" page="1" pageWidth="827" pageHeight="1169"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells}</root></mxGraphModel>`;
const geo = (x, y, w, h) => `<mxGeometry x="${x}" y="${y}" width="${w}" height="${h}" as="geometry"/>`;
const box = (id, label, x, y, w = 160, h = 60, parent = '1', style = 'rounded=1;whiteSpace=wrap;html=1;') => `<mxCell id="${id}" value="${label}" style="${style}" vertex="1" parent="${parent}">${geo(x, y, w, h)}</mxCell>`;
const edge = (id, a, b, style = '', label = '') => `<mxCell id="${id}" value="${label}" style="${style}" edge="1" parent="1" source="${a}" target="${b}"><mxGeometry relative="1" as="geometry"/></mxCell>`;
const file = (...pages) => `<mxfile host="app.diagrams.net" version="24.0.0">${pages.map(([name, body], i) => `<diagram id="pg${i + 1}" name="${name}">${body}</diagram>`).join('')}</mxfile>`;
const SIMPLE = model(box('a', 'Browser', 40, 60) + box('b', 'Server', 300, 60) + box('c', 'Database', 560, 60) + edge('e1', 'a', 'b', 'endArrow=classic;html=1;', 'HTTP') + edge('e2', 'b', 'c', 'endArrow=none;html=1;'));

test('an uncompressed page: boxes with labels, pinned positions, an arrow with its label and a plain line', async () => {
    const r = fromDrawio(file(['Overview', SIMPLE]));
    await ok(r);
    assert.match(r.sbnd, /^view "Overview" as sbn@1/);
    assert.match(r.sbnd, /layout\s+algorithm "manual"\s+routing "orthogonal"/);
    assert.match(r.sbnd, /element "a" as object : "Browser"\s+with\s+position\s+x 40\s+y 60\s+size\s+width 160\s+height 60\s+pinned true/);
    assert.match(r.sbnd, /connect "a" to "b" as depends : "HTTP"/);
    assert.match(r.sbnd, /connect "b" to "c" as assoc\n/);
    assert.ok(notes(r, 'dropped').some(m => /Colours, fonts, line styles/.test(m)));
    assert.equal(fromDrawio(SIMPLE).sbnd.startsWith('view "Page-1" as sbn@1'), true, 'a bare <mxGraphModel> is one page');
});

test('the same page compressed gives identical output; also with whitespace in the payload and a page with the XML as plain text', async () => {
    const plain = fromDrawio(file(['Overview', SIMPLE]));
    const packed = fromDrawio(file(['Overview', pack(SIMPLE)]));
    assert.equal(packed.sbnd, plain.sbnd);
    assert.equal(fromDrawio(file(['Overview', pack(SIMPLE).replace(/(.{40})/g, '$1\n  ')])).sbnd, plain.sbnd);
    const big = model(Array.from({length: 400}, (_, i) => box('n' + i, 'Node number ' + i + ' with a long text '.repeat(3), (i % 20) * 200, Math.floor(i / 20) * 100)).join(''));
    assert.equal(fromDrawio(file(['Big', pack(big)])).sbnd, fromDrawio(file(['Big', big])).sbnd, 'dynamic Huffman blocks and long matches');
    const stored = Buffer.concat([Buffer.from([1, 5, 0, 0xfa, 0xff]), Buffer.from('hello')]).toString('base64');
    assert.match(notes(fromDrawio(file(['S', stored]))).join(), /not an <mxGraphModel>|does not hold an <mxGraphModel>|URL-encoded/, 'a stored block is inflated, then rejected as not a drawing');
});

test('several pages: one is converted (first, by number, by name or by id) and the others are reported', async () => {
    const two = file(['One', SIMPLE], ['Two', pack(model(box('z', 'Zed', 0, 0)))]);
    const first = fromDrawio(two);
    await ok(first);
    assert.match(first.sbnd, /"Browser"/);
    assert.ok(notes(first, 'unsupported').some(m => /Page 2 \("Two"\) is not converted: one page is converted at a time/.test(m)));
    for (const which of [2, '2', 'Two', 'pg2']) { const r = fromDrawio(two, {diagram: which}); await ok(r); assert.match(r.sbnd, /^view "Two"[\s\S]*"Zed"/, String(which)); }
    assert.match(notes(fromDrawio(two, {diagram: 5})).join(), /2 pages; there is no page 5/);
});

test('containers: a child is relative to its container, so nested shapes get absolute coordinates; a swimlane title names the group; an unnamed group has no name', async () => {
    const r = fromDrawio(model(
        box('pool', 'Order process', 100, 50, 600, 300, '1', 'swimlane;horizontal=0;startSize=30;html=1;') +
        box('lane', 'Customer', 30, 20, 500, 200, 'pool', 'swimlane;startSize=30;html=1;') +
        box('t1', 'Place order', 40, 60, 160, 60, 'lane') + box('t2', 'Pay', 240, 60, 160, 60, 'lane') +
        box('g', '', 20, 400, 400, 120, '1', 'group;') + box('t3', 'In group', 10, 10, 160, 60, 'g') + box('t4', 'Outside', 700, 400, 160, 60)));
    await ok(r);
    assert.match(r.sbnd, /id "Order process group"\s+name "Order process"\s+bounds\s+x 100\s+y 50\s+width 600\s+height 300/);
    assert.match(r.sbnd, /id "Customer group"\s+name "Customer"\s+parent "Order process group"\s+bounds\s+x 130\s+y 70\s+width 500\s+height 200\s+members\s+item\s+id "t1"\s+item\s+id "t2"/);
    assert.match(r.sbnd, /element "t1" as object : "Place order"\s+with\s+id "t1"\s+position\s+x 170\s+y 130/, '100 + 30 + 40, 50 + 20 + 60');
    assert.match(r.sbnd, /id "g group"\s+bounds\s+x 20\s+y 400/);
    assert.doesNotMatch(r.sbnd, /name ""/);
    assert.match(r.sbnd, /element "t3" as object : "In group"\s+with\s+id "t3"\s+position\s+x 30\s+y 410/);
    assert.match(r.sbnd, /element "t4" as object : "Outside"\s+with\s+position/, 'a shape outside any group has no region id');
});

test('arrowheads: end, start, both and none; edge labels from the cell or from a child label cell (the rest is reported)', async () => {
    const cells = box('a', 'A', 0, 0) + box('b', 'B', 300, 0) + box('c', 'C', 600, 0) + box('d', 'D', 900, 0)
        + edge('e1', 'a', 'b') + edge('e2', 'b', 'c', 'startArrow=classic;endArrow=none;') + edge('e3', 'c', 'd', 'startArrow=oval;endArrow=ERmany;') + edge('e4', 'a', 'd', 'endArrow=none;startArrow=none;', 'own')
        + `<mxCell id="l1" value="  " style="edgeLabel;html=1;" vertex="1" connectable="0" parent="e1">${geo(0, 0, 0, 0)}</mxCell><mxCell id="l2" value="first &lt;b&gt;label&lt;/b&gt;" style="edgeLabel;html=1;" vertex="1" connectable="0" parent="e1">${geo(0, 0, 0, 0)}</mxCell><mxCell id="l3" value="second" style="edgeLabel;html=1;" vertex="1" connectable="0" parent="e1">${geo(0, 0, 0, 0)}</mxCell>`;
    const r = fromDrawio(model(cells));
    await ok(r);
    assert.match(r.sbnd, /connect "a" to "b" as depends : "first label"/, 'no endArrow means an arrowhead (draw.io default)');
    assert.match(r.sbnd, /connect "c" to "b" as depends\n/, 'start arrow only: drawn from target to source');
    assert.match(r.sbnd, /connect "c" to "d" as depends\n\s*connect "d" to "c" as depends/, 'both ends: two arrows');
    assert.match(r.sbnd, /connect "a" to "d" as assoc : "own"/);
    assert.equal((r.sbnd.match(/element "l\d"/g) ?? []).length, 0, 'label cells are not boxes');
    assert.ok(notes(r, 'dropped').some(m => /"e1" has 2 labels.*"second" dropped/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /Rich text/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /arrowhead at the source end/.test(m)));
});

test('<object> and <UserObject>: label and custom properties come from the wrapper (data table), placeholders are filled, links are dropped', async () => {
    const r = fromDrawio(model(
        `<object label="Payment service" id="svc" owner="Ann" tier="1" placeholders="1" link="https://example.com" tooltip="tip"><mxCell style="rounded=1;" vertex="1" parent="1">${geo(0, 0, 200, 80)}</mxCell></object>`
        + `<UserObject label="%owner% owns this" owner="Bob" placeholders="1" id="u2"><mxCell style="" vertex="1" parent="1">${geo(300, 0, 200, 80)}</mxCell></UserObject>`));
    await ok(r);
    assert.match(r.sbnd, /element "svc" as object : "Payment service"\s+data\s+key\.type\.value\s+"owner"\.string\."Ann"\s+"tier"\.string\."1"/);
    assert.doesNotMatch(r.sbnd, /link|tooltip|placeholders/);
    assert.match(r.sbnd, /element "u2" as object : "Bob owns this"/);
    assert.ok(notes(r, 'dropped').some(m => /Links and tooltips/.test(m)));
});

test('HTML labels are flattened to one line of plain text; plain labels are left alone', async () => {
    const r = fromDrawio(model(box('a', '&lt;b&gt;Title&lt;/b&gt;&lt;br&gt;line two&lt;div&gt;&lt;span style=&quot;color:red&quot;&gt;red &amp;amp; &amp;lt;ok&amp;gt;&lt;/span&gt;&lt;/div&gt;&lt;style&gt;x{}&lt;/style&gt;', 0, 0, 160, 60, '1', 'html=1;') + box('b', 'a &lt;b&gt; c&#xa;second', 300, 0, 160, 60, '1', 'rounded=1;')));
    await ok(r);
    assert.match(r.sbnd, /element "a" as object : "Title line two red & <ok>"/);
    assert.match(r.sbnd, /element "b" as object : "a <b> c second"/, 'without html=1 the text is literal');
    assert.ok(notes(r, 'approximated').some(m => /Rich text/.test(m)));
});

test('hidden layers and hidden cells are skipped and counted once; a connector to a hidden shape is reported', async () => {
    const r = fromDrawio(model(box('a', 'Seen', 0, 0) + box('h', 'Hidden', 300, 0).replace('vertex="1"', 'vertex="1" visible="0"') + `<mxCell id="L2" value="Notes layer" parent="0" visible="0"/>` + box('n', 'In layer', 0, 200, 160, 60, 'L2') + box('o', 'Other', 600, 0) + edge('e', 'a', 'h') + edge('f', 'a', 'o')));
    await ok(r);
    assert.doesNotMatch(r.sbnd, /Hidden|In layer/);
    assert.ok(notes(r, 'dropped').some(m => /2 hidden shapes or connectors \(layer "Notes layer" hidden\)/.test(m)));
    assert.ok(notes(r, 'unsupported').some(m => /Connector "e": "h" is not a shape that is drawn/.test(m)));
    assert.match(r.sbnd, /connect "a" to "o" as depends/);
});

test('positions: a box smaller than SBN needs is enlarged around its centre; negative coordinates are kept; a shape with no geometry is placed by SBN', async () => {
    const r = fromDrawio(model(box('a', 'Tiny', -100, -50, 40, 20) + box('b', 'A rather wide label for a box', 300, 40, 400, 200) + '<mxCell id="n" value="No geometry" vertex="1" parent="1"/>'));
    await ok(r);
    assert.match(r.sbnd, /element "a" as object : "Tiny"\s+with\s+position\s+x -155\s+y -70\s+size\s+width 150\s+height 60/, 'centre (-80,-40) kept at 150 x 60');
    assert.match(r.sbnd, /element "b" as object : "A rather wide label for a box"\s+with\s+position\s+x 300\s+y 40\s+size\s+width 400\s+height 200/);
    assert.match(r.sbnd, /element "n" as object : "No geometry"\n/);
    assert.ok(notes(r, 'approximated').some(m => /Boxes smaller than SBN's box needs/.test(m)));
    assert.ok(notes(r, 'approximated').some(m => /1 shape has no position/.test(m)));
    assert.doesNotMatch(fromDrawio(model('<mxCell id="n" value="Only" vertex="1" parent="1"/>')).sbnd, /layout|pinned/);
});

test('images, stencils, text shapes, other shapes and tables are boxes with their label; embedded image data is never written', async () => {
    const img = 'data:image/png,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const r = fromDrawio(model(box('i', 'Logo', 0, 0, 48, 48, '1', `shape=image;aspect=fixed;image=${img};`) + box('s', 'Lambda', 200, 0, 48, 48, '1', 'shape=mxgraph.aws4.lambda_function;')
        + box('t', 'A note', 400, 0, 80, 20, '1', 'text;html=1;align=center;') + box('d', 'Decision', 600, 0, 120, 80, '1', 'rhombus;html=1;') + box('h', 'Hex', 800, 0, 120, 80, '1', 'shape=hexagon;')
        + box('tbl', 'Users', 0, 300, 200, 90, '1', 'shape=table;startSize=30;container=1;childLayout=tableLayout;')
        + `<mxCell id="r1" value="" style="shape=tableRow;horizontal=0;" vertex="1" parent="tbl"><mxGeometry y="30" width="200" height="30" as="geometry"/></mxCell>`
        + `<mxCell id="c1" value="id" style="shape=partialRectangle;connectable=0;" vertex="1" parent="r1"><mxGeometry width="100" height="30" as="geometry"/></mxCell><mxCell id="c2" value="" style="shape=partialRectangle;" vertex="1" parent="r1"><mxGeometry x="100" width="100" height="30" as="geometry"/></mxCell>`
        + `<mxCell id="r2" value="" style="shape=tableRow;" vertex="1" parent="tbl"><mxGeometry y="60" width="200" height="30" as="geometry"/></mxCell>` + edge('er', 'c1', 'i')));
    await ok(r);
    assert.doesNotMatch(r.sbnd, /iVBOR|data:/);
    for (const re of [/element "i" as object : "Logo"/, /element "s" as object : "Lambda"/, /element "t" as object : "A note"/, /element "d" as object : "Decision"/, /element "tbl" as object : "Users"\s+data\s+column1\.column2\n\s+"id"\.\n/]) assert.match(r.sbnd, re);
    assert.doesNotMatch(r.sbnd, /Users group|element "(c[12]|r[12])"/, 'a table is one box: no group, no row or cell boxes');
    assert.match(r.sbnd, /element "tbl"[\s\S]*?position\s+x -?\d+\s+y -?\d+\s+size\s+width 240\s+height 130/, 'the table box is tall enough for its rows');
    const n = notes(r, 'approximated').join(' | ');
    for (const re of [/Images and stencil shapes .*embedded image data is never read or written/, /Text-only shapes/, /Shapes \(rhombus, hexagon\) are drawn as plain boxes/, /Tables are drawn as one box with a data table/, /SBN connectors end at the table, not at a row or cell/]) assert.match(n, re);
    assert.match(r.sbnd, /connect "tbl" to "i" as depends/);
});

test('what cannot be drawn is reported: connectors to a group, dangling ends, self loops, duplicate and missing cells, parent cycles', async () => {
    const r = fromDrawio(model(box('g', 'Group', 0, 0, 400, 300, '1', 'swimlane;') + box('in', 'Inside', 20, 50, 160, 60, 'g') + box('x', 'Outside', 600, 0)
        + edge('e1', 'x', 'g') + edge('e2', 'x', 'x') + edge('e3', 'x', 'nowhere') + `<mxCell id="e4" edge="1" parent="1" source="x"><mxGeometry relative="1" as="geometry"><mxPoint x="5" y="5" as="targetPoint"/></mxGeometry></mxCell>`
        + box('x', 'Twice', 0, 0) + box('p', 'Cycle', 0, 0, 10, 10, 'q') + box('q', 'Cycle 2', 0, 0, 10, 10, 'p')));
    await ok(r);
    const u = notes(r, 'unsupported').join(' | ');
    for (const re of [/"e1" ends at a group/, /"e2" from a shape to itself/, /"nowhere" is not a shape/, /"e4" has an end that is not attached/, /Cell "x" is defined twice/, /leads back to itself/]) assert.match(u, re);
    assert.doesNotMatch(r.sbnd, /connect/);
});

test('the file is read safely and nothing throws: decompression bombs, truncated and invalid data, DOCTYPE entities, empty and non-draw.io input', async () => {
    const bomb = deflateRawSync(Buffer.alloc(60_000_000, 'a')).toString('base64');
    const bombed = fromDrawio(file(['B', bomb]));
    assert.equal(bombed.sbnd, ''); assert.match(notes(bombed).join(), /expands past 20 MB/);
    const packed = pack(SIMPLE);
    assert.match(notes(fromDrawio(file(['T', packed.slice(0, 40)]))).join(), /truncated/);
    assert.match(notes(fromDrawio(file(['T', '!!not base64!!']))).join(), /not valid base64/);
    assert.match(notes(fromDrawio(file(['T', pack('not xml at all')]))).join(), /does not hold an <mxGraphModel>/);
    const xxe = fromDrawio('<?xml version="1.0"?>\n<!DOCTYPE mxfile [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>\n<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="a" value="&xxe;" vertex="1" parent="1"/></root></mxGraphModel>');
    assert.ok(!/root:/.test(xxe.sbnd)); assert.match(notes(xxe).join(), /DOCTYPE/);
    assert.equal(fromDrawio('').sbnd, ''); assert.match(notes(fromDrawio('<html/>')).join(), /not draw\.io/); assert.match(notes(fromDrawio('<mxfile/>')).join(), /no <diagram>/);
    assert.match(notes(fromDrawio(model(''))).join(), /no shapes/);
    const many = fromDrawio(model(Array.from({length: 5200}, (_, i) => `<mxCell id="c${i}" value="n" vertex="1" parent="1">${geo(i, 0, 5, 5)}</mxCell>`).join('')));
    assert.match(notes(many).join(), /more than 5000 cells/);
    let nest = ''; for (let i = 0; i < 300; i++) nest += box('d' + i, 'D', 1, 1, 50, 50, i ? 'd' + (i - 1) : '1');
    await ok(fromDrawio(model(nest)));
    for (const badInput of ['<mxfile', '<mxfile><diagram', '\u0000\u0001', '<mxGraphModel><root><mxCell/></root>', '<a>'.repeat(300), file(['x', 'AAAA']), file(['x', 'A'.repeat(10)]), file(['x', Buffer.from([255, 255, 255, 255]).toString('base64')])]) assert.doesNotThrow(() => fromDrawio(badInput), badInput.slice(0, 30));
    for (let i = 0; i < 300; i++) { const bytes = Buffer.alloc(1 + i % 120); for (let k = 0; k < bytes.length; k++) bytes[k] = (i * 31 + k * 17 + (k * k)) & 255; assert.doesNotThrow(() => fromDrawio(file(['f', bytes.toString('base64')]))); }
    const flipped = Buffer.from(deflateRawSync(Buffer.from(encodeURIComponent(SIMPLE.repeat(5)))));
    for (let i = 0; i < flipped.length; i += 3) { const m = Buffer.from(flipped); m[i] ^= 0x55; assert.doesNotThrow(() => fromDrawio(file(['f', m.toString('base64')]))); }
});

test('a file with no default layer cell, a parent that does not exist, and draw.io style ids all convert; ER tables are one box each and connectors end at the table', async () => {
    const r = fromDrawio('<mxGraphModel><root><mxCell id="0"/>' + box('WIyWlLk6GJQsqaUBKTNV-0', 'Orphan A', 10, 10, 160, 60, 'nowhere') + box('WIyWlLk6GJQsqaUBKTNV-3', 'Orphan B', 300, 10, 160, 60) + edge('WIyWlLk6GJQsqaUBKTNV-5', 'WIyWlLk6GJQsqaUBKTNV-0', 'WIyWlLk6GJQsqaUBKTNV-3') + '</root></mxGraphModel>');
    await ok(r);
    assert.match(r.sbnd, /connect "WIyWlLk6GJQsqaUBKTNV-0" to "WIyWlLk6GJQsqaUBKTNV-3" as depends/);
    assert.ok(notes(r, 'approximated').some(m => /names a parent that does not exist/.test(m)));
    const row = (t, i, a, b, bold = '') => `<mxCell id="${t}-r${i}" value="" style="shape=tableRow;horizontal=0;${bold}" vertex="1" parent="${t}">${geo(0, 30 + i * 30, 180, 30)}</mxCell><mxCell id="${t}-a${i}" value="${a}" style="shape=partialRectangle;connectable=0;${bold}" vertex="1" parent="${t}-r${i}">${geo(0, 0, 30, 30)}</mxCell><mxCell id="${t}-b${i}" value="${b}" style="shape=partialRectangle;connectable=0;${bold}" vertex="1" parent="${t}-r${i}">${geo(30, 0, 150, 30)}</mxCell>`;
    const tbl = (t, name, x, rows) => box(t, name, x, 40, 180, 90, '1', 'shape=table;startSize=30;container=1;childLayout=tableLayout;') + rows;
    const er = fromDrawio(model(tbl('cust', 'Customer', 0, row('cust', 0, 'PK', 'id') + row('cust', 1, '', 'name')) + tbl('ord', 'Order', 400, row('ord', 0, 'PK', 'id') + row('ord', 1, 'FK', 'customer_id')) + edge('rel', 'ord-r1', 'cust-r0', 'startArrow=ERmany;endArrow=ERmandOne;')));
    await ok(er);
    assert.equal((er.sbnd.match(/element "/g) ?? []).length, 2, 'one element per table, no group or row boxes');
    assert.doesNotMatch(er.sbnd, /regions|"ord-r|"cust-r/);
    assert.match(er.sbnd, /element "cust" as object : "Customer"\s+data\s+column1\.column2\n\s+"PK"\."id"\n\s+\."name"\n\s+with/);
    assert.match(er.sbnd, /element "ord" as object : "Order"\s+data\s+column1\.column2\n\s+"PK"\."id"\n\s+"FK"\."customer_id"\n/);
    assert.match(er.sbnd, /connect "ord" to "cust" as depends\n\s*connect "cust" to "ord" as depends/);
    assert.equal(notes(er, 'approximated').filter(m => /not at a row or cell/.test(m)).length, 1, 'reported once');
    // No label and a bold first row: that row names the columns (letters, digits and underscores, unique); all-empty rows are skipped; more than 12 columns or 40 rows are cut.
    const headed = fromDrawio(model(box('t', '', 0, 0, 300, 200, '1', 'shape=table;container=1;') + row('t', 0, 'First name', 'First name', 'fontStyle=1;') + row('t', 1, 'Ann', 'Lead') + row('t', 2, '', '') + row('t', 3, 'Bob', '')));
    await ok(headed);
    assert.match(headed.sbnd, /element "t" as object : " "\s+data\s+First_name\.First_name_2\n\s+"Ann"\."Lead"\n\s+"Bob"\.\n/);
    const wide = fromDrawio(model(box('w', 'Wide', 0, 0, 300, 200, '1', 'shape=table;container=1;') + Array.from({length: 45}, (_, i) => row('w', i, 'a' + i, 'b')).join('')));
    await ok(wide);
    assert.equal((wide.sbnd.match(/^\s+"a\d+"\."b"$/gm) ?? []).length, 40);
    assert.ok(notes(wide, 'approximated').some(m => /Only the first 40 rows and 12 columns/.test(m)));
});

test('a vertical swimlane header is reported', () => {
    assert.ok(notes(fromDrawio(model(box('p', 'Pool', 0, 0, 400, 200, '1', 'swimlane;horizontal=0;') + box('a', 'A', 40, 40, 160, 60, 'p')))).some(m => /Vertical swimlane headers/.test(m)));
});

test('output is deterministic', () => {
    assert.equal(fromDrawio(file(['O', pack(SIMPLE)])).sbnd, fromDrawio(file(['O', pack(SIMPLE)])).sbnd);
});

test('the "Coming from draw.io?" page shows exactly what the converter writes, and it verifies', async () => {
    const {readFileSync} = await import('node:fs');
    const pairs = JSON.parse(readFileSync('tooling/website/content/from-drawio.json', 'utf8'));
    assert.ok(pairs.length >= 3);
    for (const pair of pairs) {
        assert.equal(fromDrawio(pair.drawio).sbnd, pair.sbnd, pair.title + ': regenerate tooling/website/content/from-drawio.json');
        assert.deepEqual(await errors(pair.sbnd), [], pair.title);
    }
});
