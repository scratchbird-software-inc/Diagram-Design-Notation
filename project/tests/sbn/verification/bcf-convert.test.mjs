// Converters: BCF 3.0 (.bcfzip) <-> bim.issues@1, both directions. The sample packages are built here from the BCF-XML structure
// (a zip: bcf.version, project.bcfp, one folder per topic with markup.bcf and optional .bcfv viewpoints and snapshots).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync, readdirSync} from 'node:fs';
import zlib from 'node:zlib';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromBcf, toBcf, derivedGuid, readZip, writeZip} = await mod('convert/src/index.js');
const {readSbn} = await mod('convert/src/sbn-read.js');
const {decodeSources} = await mod('language/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const enc = t => new TextEncoder().encode(t), dec = b => new TextDecoder().decode(b);
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const warnings = async sbn => (await verifyText(sbn, {level: 'review'})).diagnostics.filter(d => d.severity === 'warning').map(d => d.code + ': ' + d.message);
const notes = (r, kind) => r.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const files = (...pairs) => writeZip(pairs.map(([name, body]) => ({name, bytes: typeof body === 'string' ? enc(body) : body})));
const plain = v => JSON.parse(JSON.stringify(v));
const X = '<?xml version="1.0" encoding="UTF-8"?>\n';

const GA = '5f1c0a3e-1111-4a2b-8c3d-000000000001', GB = '5f1c0a3e-2222-4a2b-8c3d-000000000002', DOC = '5f1c0a3e-9999-4a2b-8c3d-0000000000d1';
const MARKUP_A = X + `<Markup><Header><Files><File IfcProject="0J$yPqHBD12v72y4qF6XcD"><Filename>clinic.ifc</Filename></File></Files></Header>
<Topic Guid="${GA}" TopicType="Clash" TopicStatus="Open" ServerAssignedId="BIM-7"><Title>Duct passes through the beam</Title><Priority>High</Priority><Index>1</Index>
<Labels><Label>Structure</Label><Label>MEP</Label></Labels><CreationDate>2026-03-09T10:15:00+01:00</CreationDate><CreationAuthor>tom@example.org</CreationAuthor>
<ModifiedDate>2026-03-10T08:00:00Z</ModifiedDate><ModifiedAuthor>priya@example.org</ModifiedAuthor><DueDate>2026-03-20T00:00:00Z</DueDate><AssignedTo>priya@example.org</AssignedTo>
<Description>The duct on grid C meets the beam.</Description>
<DocumentReferences><DocumentReference Guid="dr1"><DocumentGuid>${DOC}</DocumentGuid><Description>New route</Description></DocumentReference><DocumentReference Guid="dr2"><Url>https://example.org/spec.pdf</Url></DocumentReference></DocumentReferences>
<Comments>
<Comment Guid="5f1c0a3e-c001-4a2b-8c3d-000000000001"><Date>2026-03-09T10:20:00.250Z</Date><Author>tom@example.org</Author><Comment>Which one moves?
It is the duct &amp; the beam.</Comment><Viewpoint Guid="5f1c0a3e-b001-4a2b-8c3d-000000000001"/></Comment>
<Comment Guid="5f1c0a3e-c002-4a2b-8c3d-000000000002"><Date>2026-03-10T08:45:00Z</Date><Author>priya@example.org</Author><Comment>The duct moves.</Comment><ModifiedDate>2026-03-10T09:00:00Z</ModifiedDate></Comment>
<Comment Guid="5f1c0a3e-c003-4a2b-8c3d-000000000003"><Date>2026-03-10T09:45:00Z</Date><Author>priya@example.org</Author><Viewpoint Guid="5f1c0a3e-b002-4a2b-8c3d-000000000002"/></Comment>
</Comments>
<Viewpoints><ViewPoint Guid="5f1c0a3e-b001-4a2b-8c3d-000000000001"><Viewpoint>viewpoint.bcfv</Viewpoint><Snapshot>snapshot.png</Snapshot></ViewPoint>
<ViewPoint Guid="5f1c0a3e-b002-4a2b-8c3d-000000000002"><Viewpoint>second.bcfv</Viewpoint></ViewPoint></Viewpoints></Topic></Markup>`;
const BCFV = X + `<VisualizationInfo Guid="5f1c0a3e-b001-4a2b-8c3d-000000000001"><Components><Selection><Component IfcGuid="2O2Fr$t4X7Zf8NOew3FLOH"><OriginatingSystem>Revit</OriginatingSystem><AuthoringToolId>123</AuthoringToolId></Component>
<Component IfcGuid="0Rx1BqAnL5DvGJm_c8hU$e"/><Component IfcGuid="short"/><Component><AuthoringToolId>9</AuthoringToolId></Component></Selection><Visibility DefaultVisibility="true"/><Coloring/></Components>
<PerspectiveCamera><CameraViewPoint><X>1</X><Y>2</Y><Z>3</Z></CameraViewPoint><CameraDirection><X>0</X><Y>1</Y><Z>0</Z></CameraDirection><CameraUpVector><X>0</X><Y>0</Y><Z>1</Z></CameraUpVector><FieldOfView>60</FieldOfView></PerspectiveCamera></VisualizationInfo>`;
const MARKUP_B = X + `<Markup><Topic Guid="${GB}" TopicType="Request" TopicStatus="Closed"><Title>Door width</Title><CreationDate>2026-03-11</CreationDate><CreationAuthor>sam@example.org</CreationAuthor></Topic></Markup>`;
const DOCUMENTS = X + `<Documents><Document Guid="${DOC}"><Filename>route-v3.pdf</Filename></Document></Documents>`;
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const SAMPLE = () => files(['bcf.version', X + '<Version VersionId="3.0"><DetailedVersion>3.0</DetailedVersion></Version>'], ['project.bcfp', X + '<ProjectInfo><Project ProjectId="p-1"><Name>Riverside Clinic</Name></Project></ProjectInfo>'],
    ['documents.xml', DOCUMENTS], [`${GA}/`, ''], [`${GA}/markup.bcf`, MARKUP_A], [`${GA}/viewpoint.bcfv`, BCFV], [`${GA}/second.bcfv`, X + '<VisualizationInfo Guid="x"><OrthogonalCamera/></VisualizationInfo>'], [`${GA}/snapshot.png`, PNG], [`${GB}/markup.bcf`, MARKUP_B], ['extra/readme.txt', 'hello']);

test('import of a BCF 3.0 package: topics, comments, status, priority, type, assignee, due and creation data; verifies clean at review level', async () => {
    const r = fromBcf(SAMPLE());
    assert.ok(r.sbnd, JSON.stringify(r.report));
    assert.equal(r.profile, 'bim.issues@1'); assert.equal(r.diagram, 'bcf');
    for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(r.sbnd, level), [], level);
    assert.deepEqual(await warnings(r.sbnd), []);
    assert.match(r.sbnd, /^version sbnd_v1.00\n\nview "Issues" as bim\.issues@1\n {4}with\n {8}id "issues"\n {8}title "Riverside Clinic"/);
    // Expected values worked out from the package above (BCF-XML names) and the rules of bim.issues@1.
    const read = readSbn(r.sbnd), view = read.views[0], topic = view.elements.find(e => e.id === GA);
    assert.equal(topic.role, 'container'); assert.equal(topic.title, 'Duct passes through the beam');
    assert.deepEqual(plain(topic.props.metadata.x_bcf), {kind: 'topic', status: 'Open', priority: 'High', topic_type: 'Clash', assigned_to: 'priya@example.org', due: '2026-03-20', creator: 'tom@example.org', created: '2026-03-09T09:15'});
    const comments = view.elements.filter(e => e.props.metadata?.x_bcf?.kind === 'comment');
    assert.deepEqual(comments.map(c => [c.title, c.props.metadata.x_bcf.author, c.props.metadata.x_bcf.at]), [
        ['Which one moves? It is the duct & the beam.', 'tom@example.org', '2026-03-09T10:20'], ['The duct moves.', 'priya@example.org', '2026-03-10T08:45']]);
    assert.deepEqual(view.elements.filter(e => e.props.metadata?.x_bcf?.kind === 'component').map(e => e.props.metadata.x_bcf.ifc_guid), ['2O2Fr$t4X7Zf8NOew3FLOH', '0Rx1BqAnL5DvGJm_c8hU$e']);
    assert.deepEqual(view.elements.filter(e => e.props.metadata?.x_bcf?.kind === 'viewpoint').map(e => e.props.metadata.x_bcf.snapshot), ['snapshot.png']);
    assert.deepEqual(view.elements.filter(e => e.props.metadata?.x_bcf?.kind === 'attachment').map(e => [e.props.metadata.x_bcf.file, e.title, e.props.metadata.x_bcf.supported]), [['route-v3.pdf', 'New route', 'no'], ['https://example.org/spec.pdf', '', 'no']]);
    const b = view.elements.find(e => e.id === GB);
    assert.deepEqual(plain(b.props.metadata.x_bcf), {kind: 'topic', status: 'Closed', topic_type: 'Request', creator: 'sam@example.org', created: '2026-03-11'});
    assert.deepEqual(topic.members.length, 2 + 2 + 1 + 2, 'two comments, two components, one viewpoint, two attachments');
});

test('the report says everything that was left out, with the file names, and every approximation', () => {
    const r = fromBcf(SAMPLE()), all = notes(r).join('\n');
    assert.match(all, /Topic descriptions are not carried/); assert.match(all, /Topic labels are not carried/); assert.match(all, /Modified dates and authors are not carried/);
    assert.match(all, /Server-assigned ids/); assert.match(all, /Header \(the IFC files/); assert.match(all, /Topic indexes/);
    assert.match(all, /Snapshot images are not read; the viewpoint keeps only the file name[^\n]*: [0-9a-f-]+\/snapshot\.png/);
    assert.match(all, /Viewpoints with no snapshot are left out[^\n]*second\.bcfv/);
    assert.match(all, /Viewpoint camera data is not carried[^\n]*viewpoint\.bcfv/);
    assert.match(all, /Component visibility and colouring are not carried/);
    assert.match(all, /A selected component with no valid IfcGuid is left out/);
    assert.match(all, /Comments with no text/); assert.match(all, /link from a comment to a viewpoint/);
    assert.match(all, /Other files in the package not read \(1\): extra\/readme\.txt/);
    assert.match(all, /time zone[^\n]*converted to UTC/); assert.match(all, /Fractions of a second are dropped/); assert.match(all, /joined into one line/);
    assert.match(all, /Documents are listed as attachments marked not supported/);
    const topicNote = r.report.find(n => /Topic descriptions/.test(n.message));
    assert.ok(topicNote.line > 0 && topicNote.message.includes(`${GA}/markup.bcf`), 'the path and the XML line are given');
});

test('a time with an offset is converted to UTC; a Z time is kept; seconds are kept only when not zero; due keeps a date alone at midnight', () => {
    const topic = (created, due) => files(['bcf.version', X + '<Version VersionId="3.0"/>'], [`${GB}/markup.bcf`, X + `<Markup><Topic Guid="${GB}" TopicType="t" TopicStatus="s"><Title>T</Title><CreationDate>${created}</CreationDate><CreationAuthor>a</CreationAuthor><DueDate>${due}</DueDate></Topic></Markup>`]);
    const x = (c, d) => plain(readSbn(fromBcf(topic(c, d)).sbnd).views[0].elements[0].props.metadata.x_bcf);
    assert.deepEqual([x('2026-01-01T00:30:00+02:00', '2026-02-01T00:00:00+00:00').created, x('2026-01-01T00:30:00+02:00', '2026-02-01T00:00:00+00:00').due], ['2025-12-31T22:30', '2026-02-01']);
    assert.equal(x('2026-03-09T10:15:30Z', '2026-03-09T10:15:00-0530').created, '2026-03-09T10:15:30');
    assert.equal(x('2026-03-09T10:15:30Z', '2026-03-09T10:15:00-0530').due, '2026-03-09T15:45');
    assert.equal(x('2026-03-09', '2026-03-09T12:00:00').created, '2026-03-09'); assert.equal(x('2026-03-09T00:00:00Z', '2026-03-09T12:00:00').created, '2026-03-09', 'midnight is a date alone');
    const bad = fromBcf(topic('yesterday', '2026-13-45T00:00:00Z'));
    assert.ok(notes(bad, 'dropped').some(m => /CreationDate "yesterday" is not a time SBN can read/.test(m)) && notes(bad, 'dropped').some(m => /DueDate/.test(m)));
});

test('a deflated markup.bcf and a package with directory entries read the same as a stored one', () => {
    const stored = fromBcf(SAMPLE());
    const entries = readZip(SAMPLE()).entries.filter(e => !e.directory);
    // Rebuild with DEFLATE for every file, by hand.
    const parts = [], central = [];
    let offset = 0;
    for (const e of entries) {
        const name = Buffer.from(e.name), data = Buffer.from(e.bytes), packed = zlib.deflateRawSync(data), crc = zlib.crc32(data);
        const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(8, 8); l.writeUInt32LE(crc, 14); l.writeUInt32LE(packed.length, 18); l.writeUInt32LE(data.length, 22); l.writeUInt16LE(name.length, 26);
        const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt32LE(crc, 16); c.writeUInt32LE(packed.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
        parts.push(l, name, packed); central.push(c, name); offset += 30 + name.length + packed.length;
    }
    const dir = Buffer.concat(central), end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
    const deflated = new Uint8Array(Buffer.concat([...parts, dir, end]));
    assert.equal(fromBcf(deflated).sbnd, stored.sbnd);
});

test('BCF 2.1 is read as far as it matches, with a note; other versions and non-BCF zips are refused', async () => {
    const markup21 = X + `<Markup><Topic Guid="${GA}" TopicType="Issue" TopicStatus="Open"><Title>Old style</Title><Priority>Low</Priority><CreationDate>2020-01-02T03:04:05+00:00</CreationDate><CreationAuthor>a@b</CreationAuthor><AssignedTo>c@d</AssignedTo>
<DocumentReference isExternal="true"><ReferencedDocument>plan.pdf</ReferencedDocument><Description>Plan</Description></DocumentReference></Topic>
<Comment Guid="c1"><Date>2020-01-03T03:04:05Z</Date><Author>a@b</Author><Comment>First</Comment><Topic Guid="${GA}"/><Viewpoint Guid="v1"/></Comment>
<Viewpoints Guid="v1"><Viewpoint>viewpoint.bcfv</Viewpoint><Snapshot>snapshot.png</Snapshot></Viewpoints></Markup>`;
    const bcfv21 = X + '<VisualizationInfo><Components><Component IfcGuid="2O2Fr$t4X7Zf8NOew3FLOH" Selected="true"/><Component IfcGuid="0Rx1BqAnL5DvGJm_c8hU$e"/></Components><PerspectiveCamera/></VisualizationInfo>';
    const r = fromBcf(files(['bcf.version', X + '<Version VersionId="2.1"><DetailedVersion>2.1</DetailedVersion></Version>'], [`${GA}/markup.bcf`, markup21], [`${GA}/viewpoint.bcfv`, bcfv21], [`${GA}/snapshot.png`, PNG]));
    assert.ok(r.sbnd, JSON.stringify(r.report));
    assert.match(notes(r, 'approximated').join('\n'), /BCF 2\.1 package/);
    const els = readSbn(r.sbnd).views[0].elements;
    assert.deepEqual(els.map(e => e.props.metadata.x_bcf.kind), ['topic', 'comment', 'component', 'viewpoint', 'attachment']);
    assert.equal(els[4].props.metadata.x_bcf.file, 'plan.pdf'); assert.equal(els[2].props.metadata.x_bcf.ifc_guid, '2O2Fr$t4X7Zf8NOew3FLOH');
    const unsupported = fromBcf(files(['bcf.version', X + '<Version VersionId="1.0"/>'], [`${GA}/markup.bcf`, MARKUP_B]));
    assert.equal(unsupported.sbnd, ''); assert.match(notes(unsupported, 'unsupported').join(), /BCF version "1\.0" is not supported/);
    const none = fromBcf(files(['bcf.version', X + '<Version VersionId="3.0"/>'], ['readme.txt', 'x']));
    assert.equal(none.sbnd, ''); assert.match(notes(none).join(), /no topic/);
});

test('errors: empty, not a zip, a damaged archive, bad XML, a hostile DOCTYPE and a markup that is not BCF never throw and say why', () => {
    for (const input of [new Uint8Array(0), enc('not a zip'), new Uint8Array(40), undefined]) { const r = fromBcf(input ?? new Uint8Array(0)); assert.equal(r.sbnd, ''); assert.ok(r.report.length >= 1); }
    assert.match(notes(fromBcf(enc('not a zip file at all, not even slightly zip like'))).join(), /not a zip/);
    const good = SAMPLE(), cut = good.slice(0, good.length - 40);
    assert.equal(fromBcf(cut).sbnd, '');
    const broken = fromBcf(files(['bcf.version', X + '<Version VersionId="3.0"/>'], [`${GA}/markup.bcf`, '<Markup><Topic Guid="x" TopicStatus="Open" TopicType="t"><Title>Half</Ti']));
    assert.ok(notes(broken).join().length > 0);
    const evil = fromBcf(files(['bcf.version', X + '<Version VersionId="3.0"/>'], [`${GA}/markup.bcf`, '<?xml version="1.0"?><!DOCTYPE Markup [<!ENTITY x SYSTEM "file:///etc/passwd">]>' + MARKUP_B.replace(X, '').replace('Door width', '&x;Door')]));
    assert.ok(evil.sbnd.includes('Door') && !evil.sbnd.includes('root:'), 'an entity is never expanded');
    assert.match(notes(evil).join('\n'), /DOCTYPE with entity declarations was ignored/);
    const notBcf = fromBcf(files(['bcf.version', X + '<Version VersionId="3.0"/>'], [`${GA}/markup.bcf`, '<html/>']));
    assert.equal(notBcf.sbnd, ''); assert.match(notes(notBcf).join('\n'), /is not BCF markup/);
    const topicless = fromBcf(files(['bcf.version', X + '<Version VersionId="3.0"/>'], [`${GA}/markup.bcf`, '<Markup/>']));
    assert.equal(topicless.sbnd, '');
    assert.match(notes(fromBcf(files(['../x', 'y']))).join(), /unsafe path/);
});

test('a package with 60 topics is kept whole and the report says SBN draws 40', () => {
    const topics = Array.from({length: 60}, (_, i) => [`${'5f1c0a3e-0000-4a2b-8c3d-'}${String(i).padStart(12, '0')}/markup.bcf`, MARKUP_B.replace(GB, `5f1c0a3e-0000-4a2b-8c3d-${String(i).padStart(12, '0')}`)]);
    const r = fromBcf(files(['bcf.version', X + '<Version VersionId="3.0"/>'], ...topics));
    assert.equal(readSbn(r.sbnd).views[0].elements.length, 60);
    assert.match(notes(r).join(), /60 topics\. SBN draws at most 40/);
});

// ---- Export ----
const EXAMPLE = readFileSync(path.join(root, 'website/examples/basics/225-bim-issues.sbnd'), 'utf8');
const xmlOf = (zip, name) => dec(zip.entries.find(e => e.name === name).bytes);
const tag = (xml, name) => [...xml.matchAll(new RegExp(`<${name}(?: [^>]*)?>([^<]*)</${name}>`, 'g'))].map(m => m[1]);

test('export of the example record: the package layout, the required BCF 3.0 fields, and the order of the elements', () => {
    const r = toBcf(EXAMPLE);
    assert.equal(r.topics, 4); assert.ok(r.bytes.length > 0);
    const zip = readZip(r.bytes);
    assert.equal(zip.error, undefined);
    const names = zip.entries.map(e => e.name);
    assert.deepEqual(names.slice(0, 2), ['bcf.version', 'project.bcfp']);
    assert.equal(names.filter(n => /^[0-9a-f-]{36}\/markup\.bcf$/.test(n)).length, 4); assert.equal(names.length, 6);
    assert.match(xmlOf(zip, 'bcf.version'), /<Version VersionId="3\.0"\/>/);
    assert.match(xmlOf(zip, 'project.bcfp'), /<ProjectInfo>\s*<Project ProjectId="[0-9a-f-]{36}">\s*<Name>Coordination issues for the Riverside Clinic, week 12<\/Name>/);
    const first = xmlOf(zip, names[2]);
    assert.match(first, /<Topic Guid="[0-9a-f-]{36}" TopicType="Coordination" TopicStatus="Open">/);
    assert.deepEqual(tag(first, 'Title'), ['Supply duct passes through the beam on level 2']);
    assert.deepEqual(tag(first, 'Priority'), ['High']); assert.deepEqual(tag(first, 'CreationAuthor'), ['Tom Reyes']); assert.deepEqual(tag(first, 'AssignedTo'), ['Priya (mechanical)']);
    assert.deepEqual(tag(first, 'DueDate'), ['2026-03-20T00:00:00Z']);
    assert.deepEqual(tag(first, 'CreationDate'), ['2026-03-09T10:15:00Z', ]);
    assert.deepEqual(tag(first, 'Date'), ['2026-03-09T10:20:00Z', '2026-03-10T08:45:00Z', '2026-03-10T14:05:00Z']);
    assert.deepEqual(tag(first, 'Author'), ['Tom Reyes', 'Priya Nair', 'Tom Reyes']);
    assert.deepEqual(tag(first, 'Url'), ['duct-route-v3.pdf']);
    // The element order of the BCF 3.0 markup schema for a Topic.
    const order = ['Title', 'Priority', 'CreationDate', 'CreationAuthor', 'DueDate', 'AssignedTo', 'DocumentReferences', 'Comments'];
    const at = order.map(n => first.indexOf('<' + n + '>')); assert.deepEqual(at, [...at].sort((a, b) => a - b)); assert.ok(at.every(i => i > 0));
    const all = notes(r).join('\n');
    assert.match(all, /3 viewpoints not written/); assert.match(all, /5 referenced components not written/); assert.match(all, /3 attachments written as document references/);
    assert.match(all, /UTC \(a trailing Z\)/);
    assert.ok(!/<Viewpoints>|\.bcfv|<Labels>/.test(names.join() + first), 'no viewpoints, no labels');
});

test('export is deterministic: the same SBN gives the same bytes; a GUID element name is kept; other names get a stable derived GUID', () => {
    assert.deepEqual(toBcf(EXAMPLE).bytes, toBcf(EXAMPLE).bytes);
    const a = derivedGuid('x'), b = derivedGuid('x'), c = derivedGuid('y');
    assert.equal(a, b); assert.notEqual(a, c); assert.match(a, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const imported = fromBcf(SAMPLE()), back = readZip(toBcf(imported.sbnd).bytes);
    assert.deepEqual(back.entries.map(e => e.name).filter(n => n.endsWith('markup.bcf')), [`${GA}/markup.bcf`, `${GB}/markup.bcf`], 'the topic GUIDs come back');
    assert.ok(xmlOf(back, `${GA}/markup.bcf`).includes('Guid="5f1c0a3e-c001-4a2b-8c3d-000000000001"'), 'a comment GUID comes back');
});

test('export defaults for what BCF needs and SBN does not hold are written as documented and reported; characters are escaped', () => {
    const sbn = `version sbnd_v1.00\n\nview "V" as bim.issues@1\n    with\n        id "v"\n    element "T" as container : "A <b> & \\"c\\""\n        element "C" as object : "x < y"\n            with\n                metadata.x_bcf.kind "comment"\n`.replace('\\"c\\"', '""c""');
    const r = toBcf(sbn);
    const zip = readZip(r.bytes), markup = xmlOf(zip, zip.entries[2].name);
    assert.match(markup, /TopicType="" TopicStatus=""/); assert.deepEqual(tag(markup, 'Title'), ['A &lt;b&gt; &amp; &quot;c&quot;']); assert.deepEqual(tag(markup, 'Comment'), ['x &lt; y']);
    assert.deepEqual(tag(markup, 'CreationDate'), ['1970-01-01T00:00:00Z']); assert.deepEqual(tag(markup, 'Date'), ['1970-01-01T00:00:00Z']);
    const all = notes(r).join('\n');
    assert.match(all, /no status is written with an empty TopicStatus/); assert.match(all, /no created time is written with the date 1970-01-01/); assert.match(all, /comment with no author/);
    assert.match(all, /SBN-BCF-/, 'the verifier problems of the SBN itself are listed');
});

test('export errors: no text, no bim.issues view, a view number that is not there, a view with no topic; view selection by id and number', () => {
    assert.equal(toBcf('').bytes.length, 0); assert.match(notes(toBcf('')).join(), /No SBN text/);
    assert.match(notes(toBcf('version sbnd_v1.00\n\nview "A" as sbn@1\n')).join(), /no bim\.issues@1 view/);
    assert.match(notes(toBcf(EXAMPLE, {view: 3})).join(), /there is no view 3/);
    assert.match(notes(toBcf('version sbnd_v1.00\n\nview "A" as bim.issues@1\n    with\n        id "a"\n')).join(), /no topic/);
    const two = EXAMPLE + '\nview Second as bim.issues@1\n    with\n        id "second"\n        title "Second"\n    element S1 as container : Only topic\n        with\n            metadata.x_bcf.kind topic\n            metadata.x_bcf.status "Open"\n            metadata.x_bcf.creator "a"\n            metadata.x_bcf.created "2026-01-01"\n';
    assert.equal(toBcf(two).topics, 4); assert.match(notes(toBcf(two)).join(), /2 bim\.issues@1 views; only view 1/);
    assert.equal(toBcf(two, {view: 'second'}).topics, 1); assert.equal(toBcf(two, {view: 2}).topics, 1);
    assert.doesNotThrow(() => toBcf('\u0000\u0001 garbage \n   deeper\n'));
});

test('round trip: import, export, import again; what survives and what is lost are exactly the documented ones', async () => {
    const first = fromBcf(SAMPLE());
    const exported = toBcf(first.sbnd);
    const second = fromBcf(exported.bytes);
    assert.ok(second.sbnd, JSON.stringify(second.report));
    for (const level of ['structural', 'semantic', 'review']) assert.deepEqual(await errors(second.sbnd, level), [], level);
    const items = sbn => readSbn(sbn).views[0].elements.map(e => [e.props.metadata.x_bcf.kind, e.id, e.title, JSON.stringify(e.props.metadata.x_bcf)]);
    const kept = new Set(['topic', 'comment', 'attachment']);
    const before = items(first.sbnd).filter(i => kept.has(i[0])), after = items(second.sbnd).filter(i => kept.has(i[0]));
    // Topics and comments come back identical (same GUID names, same text and times); attachments keep their file and title but get a new name.
    assert.deepEqual(after.filter(i => i[0] !== 'attachment'), before.filter(i => i[0] !== 'attachment'));
    assert.deepEqual(after.filter(i => i[0] === 'attachment').map(i => [i[2], JSON.parse(i[3]).file]), before.filter(i => i[0] === 'attachment').map(i => [i[2], JSON.parse(i[3]).file]));
    // The loss: components and viewpoints (not written), and the title of the view survives through project.bcfp.
    assert.equal(items(second.sbnd).filter(i => ['component', 'viewpoint'].includes(i[0])).length, 0);
    assert.equal(items(first.sbnd).filter(i => ['component', 'viewpoint'].includes(i[0])).length, 3);
    assert.equal(readSbn(second.sbnd).views[0].title, 'Riverside Clinic');
    // A second round gives the identical package (a fixed point).
    assert.deepEqual(toBcf(second.sbnd).bytes, toBcf(second.sbnd).bytes);
    assert.equal(fromBcf(toBcf(second.sbnd).bytes).sbnd, second.sbnd);
    assert.match(notes(exported).join('\n'), /1 viewpoint not written/); assert.match(notes(exported).join('\n'), /2 referenced components not written/);
});

test('the narrow SBN reader agrees with the real decoder on every bim.issues example and conformance file, and on what the importer writes', () => {
    const dirs = [path.join(root, 'standard/conformance/sbn'), path.join(root, 'website/examples/basics')];
    const inputs = [fromBcf(SAMPLE()).sbnd, ...dirs.flatMap(d => readdirSync(d).filter(f => /bcf|bim-issues/.test(f)).map(f => readFileSync(path.join(d, f), 'utf8')))];
    assert.ok(inputs.length >= 15, 'enough files: ' + inputs.length);
    let compared = 0;
    for (const text of inputs) {
        const decoded = decodeSources({entry: 'a.sbnd', files: [{id: 'a.sbnd', text, revision: '1'}]});
        const doc = decoded.normalized.files[0].document, view = (doc.views ?? []).find(v => v.profile === 'bim.issues@1');
        const mine = readSbn(text).views.find(v => v.profile === 'bim.issues@1');
        if (!view) continue;
        assert.ok(mine, 'a view is found');
        const real = (doc.definitions ?? []).filter(d => (view.selection?.include ?? []).some(i => i.id === d.id));
        const meta = (d) => JSON.stringify(d.metadata?.x_bcf ?? {});
        const obj = v => typeof v === 'object' && v ? v : {};
        assert.deepEqual(mine.elements.map(e => [e.role, e.title, JSON.stringify(obj(e.props.metadata?.x_bcf))]), real.map(d => [d.role, d.title ?? '', meta(d)]));
        assert.deepEqual(mine.elements.filter(e => e.role === 'container').map(e => e.members.length), real.filter(d => d.role === 'container').map(d => (d.members ?? []).length));
        compared++;
    }
    assert.ok(compared >= 15, 'compared ' + compared);
});

test('the guide page example is what the converter writes (regenerate tooling/website/content/from-bcf.json if this fails)', () => {
    const pairs = JSON.parse(readFileSync(path.join(root, 'tooling/website/content/from-bcf.json'), 'utf8'));
    assert.ok(pairs.length >= 1);
    for (const pair of pairs) {
        const zip = files(['bcf.version', X + '<Version VersionId="3.0"/>'], ['project.bcfp', X + '<ProjectInfo><Project ProjectId="p1"><Name>Riverside Clinic</Name></Project></ProjectInfo>'], [`${pair.bcf.match(/Guid="([^"]+)"/)[1]}/markup.bcf`, X + pair.bcf]);
        assert.equal(fromBcf(zip).sbnd, pair.sbnd, pair.title);
    }
});
