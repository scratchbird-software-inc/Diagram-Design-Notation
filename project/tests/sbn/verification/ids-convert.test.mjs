// Converters: IDS 1.0 <-> bim.requirements@1 (import and export). The expected values are written by hand from the IDS 1.0 schema's
// element and attribute names (facets, cardinality, ifcVersion, occurrence of the applicability), not from the converter's output.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {readFileSync, readdirSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = rel => import(pathToFileURL(path.join(build, 'sbn/packages', rel)));
const {fromIds, toIds} = await mod('convert/src/index.js');
const {readSbnView} = await mod('convert/src/sbn-read.js');
const {parseXml} = await mod('convert/src/bpmn/xml.js');
const {decodeSources} = await mod('language/src/index.js');
const {verifyText} = await mod('runtime/src/index.js');
const errors = async (sbn, level = 'review') => (await verifyText(sbn, {level})).diagnostics.filter(d => d.severity === 'error').map(d => d.code + ': ' + d.message);
const notes = (r, kind) => r.report.filter(n => !kind || n.kind === kind).map(n => n.message);
const NS = 'xmlns="http://standards.buildingsmart.org/IDS" xmlns:xs="http://www.w3.org/2001/XMLSchema"';
const ids = body => `<?xml version="1.0" encoding="UTF-8"?>\n<ids ${NS}>\n<info><title>Hospital</title><author>a@b.example</author><date>2026-01-02</date></info>\n<specifications>\n${body}\n</specifications>\n</ids>`;
const simple = (tag, v) => `<${tag}><simpleValue>${v}</simpleValue></${tag}>`;

/** The definitions of SBN text as the real decoder reads them: [{title, kind, bag}] in written order, by element name. */
function decoded(sbn) {
    const r = decodeSources({entry: 'a.sbnd', files: [{id: 'a.sbnd', text: sbn, revision: '0', encoding: 'utf-8', writable: true}]});
    assert.ok(r.syntaxValid, JSON.stringify(r.diagnostics));
    const doc = r.normalized.files[0].document;
    return {view: doc.views[0], defs: doc.definitions.map(d => ({name: d.name, role: d.role, title: d.title, bag: d.metadata?.x_ids ?? {}, members: (d.members ?? []).length}))};
}

const FULL = ids(`<specification name="Walls" ifcVersion="IFC4 IFC4X3_ADD2" identifier="W-1" description="Walls are named" instructions="Check on site">
<applicability minOccurs="1" maxOccurs="unbounded">
<entity><name><simpleValue>IFCWALL</simpleValue></name><predefinedType><simpleValue>SOLIDWALL</simpleValue></predefinedType></entity>
<property dataType="IFCBOOLEAN"><propertySet><simpleValue>Pset_WallCommon</simpleValue></propertySet><baseName><simpleValue>IsExternal</simpleValue></baseName><value><simpleValue>TRUE</simpleValue></value></property>
</applicability>
<requirements description="All needed">
<attribute cardinality="required"><name><simpleValue>Name</simpleValue></name></attribute>
<classification cardinality="optional" uri="https://example.org/u"><value><simpleValue>EF_25</simpleValue></value><system><simpleValue>Uniclass 2015</simpleValue></system></classification>
<material cardinality="prohibited"><value><simpleValue>Asbestos</simpleValue></value></material>
<partOf relation="IFCRELAGGREGATES" cardinality="required"><entity><name><simpleValue>IFCBUILDINGSTOREY</simpleValue></name></entity></partOf>
<property cardinality="required" dataType="IFCLABEL"><propertySet><simpleValue>Pset_WallCommon</simpleValue></propertySet><baseName><simpleValue>FireRating</simpleValue></baseName>
<value><xs:restriction base="xs:string"><xs:enumeration value="30"/><xs:enumeration value="60"/></xs:restriction></value></property>
<entity><name><simpleValue>IFCWALL</simpleValue></name></entity>
</requirements>
</specification>
<specification name="Doors" ifcVersion="IFC2X3"><applicability minOccurs="1" maxOccurs="unbounded"><entity><name><xs:restriction base="xs:string"><xs:pattern value="IFCDOOR.*"/></xs:restriction></name></entity></applicability></specification>`);

test('import: every facet kind, cardinality, version words and values land in the right fields (checked with the real decoder)', async () => {
    const r = fromIds(FULL);
    assert.ok(r.sbnd, JSON.stringify(r.report)); assert.equal(r.profile, 'bim.requirements@1'); assert.equal(r.diagram, 'ids');
    const {view, defs} = decoded(r.sbnd);
    assert.equal(view.profile, 'bim.requirements@1'); assert.equal(view.title, 'Hospital');
    const [walls, ...rest] = defs;
    assert.deepEqual([walls.role, walls.title, walls.bag], ['container', 'Walls', {kind: 'spec', ifc_version: 'IFC4', identifier: 'W-1', description: 'Walls are named'}]);
    assert.equal(walls.members, 8);
    const f = rest.slice(0, 8).map(d => d.bag);
    assert.deepEqual(f[0], {kind: 'facet', side: 'applicability', facet_type: 'entity', name: 'IFCWALL', predefined_type: 'SOLIDWALL'});
    assert.deepEqual(f[1], {kind: 'facet', side: 'applicability', facet_type: 'property', property_set: 'Pset_WallCommon', name: 'IsExternal', value: 'TRUE', data_type: 'IFCBOOLEAN'});
    assert.deepEqual(f[2], {kind: 'facet', side: 'requirement', facet_type: 'attribute', cardinality: 'required', name: 'Name'});
    assert.deepEqual(f[3], {kind: 'facet', side: 'requirement', facet_type: 'classification', cardinality: 'optional', value: 'EF_25', system: 'Uniclass 2015'});
    assert.deepEqual(f[4], {kind: 'facet', side: 'requirement', facet_type: 'material', cardinality: 'prohibited', value: 'Asbestos'});
    assert.deepEqual(f[5], {kind: 'facet', side: 'requirement', facet_type: 'partof', cardinality: 'required', entity: 'IFCBUILDINGSTOREY', relation: 'IFCRELAGGREGATES'});
    assert.deepEqual(f[6], {kind: 'facet', side: 'requirement', facet_type: 'property', cardinality: 'required', property_set: 'Pset_WallCommon', name: 'FireRating', value: 'one of: 30, 60', data_type: 'IFCLABEL'});
    assert.deepEqual(f[7], {kind: 'facet', side: 'requirement', facet_type: 'entity', cardinality: 'required', name: 'IFCWALL'});
    const doors = rest[8];
    assert.deepEqual([doors.title, doors.bag], ['Doors', {kind: 'spec', ifc_version: 'IFC2X3'}]);
    assert.equal(rest[9].bag.name, 'pattern: IFCDOOR.*');
    assert.deepEqual(await errors(r.sbnd, 'semantic'), []);
});

test('import reports what SBN cannot hold, with the source line', () => {
    const r = fromIds(FULL), m = notes(r).join('\n');
    assert.match(m, /"Walls" is for IFC4 IFC4X3_ADD2; SBN holds one IFC version, so IFC4 is kept/);
    assert.match(m, /The instructions of "Walls" are not carried/);
    assert.match(m, /description of the requirements of "Walls" is not carried/);
    assert.match(m, /value restriction .* written as plain text/);
    assert.match(m, /The uri of facets is not carried/);
    assert.match(m, /author of the file \(a@b\.example\) is not carried/); assert.match(m, /date of the file/);
    assert.ok(r.report.find(n => /instructions of "Walls"/.test(n.message)).line === 5, 'the line of the <specification>');
});

test('import: occurrence other than 1..unbounded, a facet with no name, an unknown element, duplicate names, no ifcVersion', () => {
    const r = fromIds(ids(`<specification name="A" ifcVersion="IFC4"><applicability minOccurs="0" maxOccurs="1"><entity><predefinedType><simpleValue>X</simpleValue></predefinedType></entity><bogus/></applicability></specification>
<specification name="a"><applicability><entity><name><simpleValue>IFCSLAB</simpleValue></name></entity></applicability></specification>`));
    const m = notes(r).join('\n');
    assert.match(m, /occurrence 0 to 1; SBN holds no occurrence/); assert.match(m, /entity facet of "A" has no name/);
    assert.match(m, /<bogus> .* is not an IDS facet/); assert.match(m, /The name "a" is used twice; this one is called "a \(2\)"/);
    assert.match(m, /"a" has no ifcVersion/);
});

test('import: more than 20 specifications or 12 facets are cut and reported', () => {
    const facets = Array.from({length: 14}, (_, i) => `<attribute><name><simpleValue>A${i}</simpleValue></name></attribute>`).join('');
    const specs = Array.from({length: 22}, (_, i) => `<specification name="S${i}" ifcVersion="IFC4"><applicability><entity><name><simpleValue>IFCWALL</simpleValue></name></entity></applicability><requirements>${i === 0 ? facets : ''}</requirements></specification>`).join('');
    const r = fromIds(ids(specs));
    const {defs} = decoded(r.sbnd);
    assert.equal(defs.filter(d => d.role === 'container').length, 20);
    assert.equal(defs[0].members, 13, '1 applicability + 12 requirement facets');
    assert.match(notes(r, 'dropped').join('\n'), /at most 20 specifications/); assert.match(notes(r, 'dropped').join('\n'), /at most 12 facets/);
});

test('import errors: empty, not XML, not IDS, no specifications, hostile DOCTYPE; never throws', () => {
    for (const bad of ['', '   ', 'plain text', '<a><b></a>', '<?xml version="1.0"?><note/>', ids(''), '<!DOCTYPE ids [<!ENTITY x SYSTEM "file:///etc/passwd">]><ids><specifications><specification name="&x;" ifcVersion="IFC4"/></specifications></ids>', '\u0000\u0001<ids>', '<ids>' + '<specifications>'.repeat(5000)]) {
        const r = fromIds(bad);
        assert.equal(typeof r.sbnd, 'string'); assert.ok(Array.isArray(r.report));
        if (bad.includes('ENTITY')) assert.ok(!r.sbnd.includes('root:'), 'an entity is never loaded');
    }
    assert.match(notes(fromIds('<?xml version="1.0"?><note/>')).join(), /not IDS/);
    assert.match(notes(fromIds(ids(''))).join(), /no <specification>/);
});

test('export: the file has the IDS 1.0 shape (namespace, info, specification attributes, facet order, cardinality rules)', () => {
    const sbn = readFileSync('website/examples/basics/226-bim-requirements.sbnd', 'utf8');
    const e = toIds(sbn);
    assert.equal(e.format, 'ids'); assert.equal(e.profile, 'bim.requirements@1');
    const xml = parseXml(e.text);
    assert.deepEqual(xml.problems, []);
    const root = xml.root;
    assert.equal(root.local, 'ids'); assert.equal(root.attrs.xmlns, 'http://standards.buildingsmart.org/IDS');
    assert.equal(root.children[0].local, 'info'); assert.equal(root.children[0].children[0].text, 'Office block: what the model must say');
    const specs = root.children[1].children;
    assert.equal(specs.length, 4);
    assert.deepEqual(specs.map(s => s.attrs.ifcVersion), ['IFC4', 'IFC4', 'IFC2X3', 'IFC4X3_ADD2']);
    assert.deepEqual(specs.map(s => s.attrs.name), ['Walls carry a classification and a fire rating', 'Doors are timber with a name', 'Spaces belong to a storey', 'Pipes name their system']);
    assert.equal(specs[0].attrs.identifier, 'REQ-01');
    const order = ['entity', 'partOf', 'classification', 'attribute', 'property', 'material'];
    for (const s of specs) {
        const [app, req] = s.children;
        assert.equal(app.local, 'applicability'); assert.deepEqual([app.attrs.minOccurs, app.attrs.maxOccurs], ['1', 'unbounded']);
        for (const part of [app, req].filter(Boolean)) { const idx = part.children.map(f => order.indexOf(f.local)); assert.ok(idx.every(i => i >= 0) && idx.every((v, i) => i === 0 || idx[i - 1] <= v), 'facets stand in the schema order'); }
        for (const f of app.children) assert.equal(f.attrs.cardinality, undefined, 'no cardinality on applicability facets');
        for (const f of req?.children ?? []) assert.equal(f.attrs.cardinality === undefined, f.local === 'entity', 'entity requirements have no cardinality; the others do');
    }
    const cls = specs[0].children[1].children[0];
    assert.deepEqual(cls.children.map(c => c.local), ['value', 'system'], 'classification: value then system');
    const part = specs[2].children[1].children[0];
    assert.equal(part.local, 'partOf'); assert.equal(part.attrs.relation, 'IFCRELAGGREGATES'); assert.equal(part.children[0].local, 'entity'); assert.equal(part.children[0].children[0].children[0].text, 'IFCBUILDINGSTOREY');
    const prop = specs[0].children[1].children[1];
    assert.deepEqual([prop.local, prop.attrs.dataType, prop.children.map(c => c.local)], ['property', 'IFCLABEL', ['propertySet', 'baseName']]);
    const m = notes(e).join('\n');
    assert.match(m, /4 results not exported/); assert.match(m, /note of "Walls carry a classification and a fire rating" is not exported/);
});

test('export fills what IDS needs and SBN does not hold, and says so; round trip keeps the requirements and lists the loss', async () => {
    const sbn = `version sbnd_v1.00

view "V" as bim.requirements@1
    element S1 as container : A spec
        with
            metadata.x_ids.kind spec
        element F1 as object
            with
                metadata.x_ids.kind facet
                metadata.x_ids.side requirement
                metadata.x_ids.facet_type partof
                metadata.x_ids.cardinality optional
                metadata.x_ids.entity IFCSLAB
        element F2 as object
            with
                metadata.x_ids.kind facet
                metadata.x_ids.side requirement
                metadata.x_ids.facet_type classification
                metadata.x_ids.cardinality required
                metadata.x_ids.value "X1"
`;
    const e = toIds(sbn), m = notes(e).join('\n');
    assert.match(m, /no title; IDS needs one/); assert.match(m, /no IFC version; IDS needs one, so IFC4 is written/);
    assert.match(m, /part-of requirement is required or prohibited, never optional/); assert.match(m, /has no system; IDS needs one, so it is written empty/);
    const back = fromIds(e.text);
    const {defs} = decoded(back.sbnd);
    assert.deepEqual(defs.map(d => d.bag.facet_type ?? d.bag.kind), ['spec', 'partof', 'classification']);
    assert.equal(defs[1].bag.cardinality, 'required', 'the optional part-of came back required (listed above)');
});

test('export errors: not SBN, no such view, no specification; never throws', () => {
    for (const bad of ['', 'nonsense ((', 'version sbnd_v1.00\n\nview "V" as chart.basic@1\n', 'version sbnd_v1.00\n\nview "V" as bim.requirements@1\n']) {
        const e = toIds(bad);
        assert.equal(e.text, ''); assert.ok(e.report.length > 0);
    }
});

test('round trip of the gallery sample: spec names, ids, versions and facets survive; results and notes are the listed loss', async () => {
    const sbn = readFileSync('website/examples/basics/226-bim-requirements.sbnd', 'utf8');
    const once = toIds(sbn), back = fromIds(once.text), again = toIds(back.sbnd);
    assert.equal(again.text, once.text, 'export of the import of the export is the same file');
    assert.deepEqual(await errors(back.sbnd), [], 'the imported SBN verifies clean at review level');
    const a = decoded(sbn).defs.filter(d => d.bag.kind !== 'result'), b = decoded(back.sbnd).defs;
    assert.equal(a.length, b.length);
    const strip = d => { const {note, ...rest} = d.bag; return rest; };
    // facets are grouped in the IDS order on export, so compare each specification's facets as sets
    const group = defs => { const out = []; let cur; for (const d of defs) { if (d.role === 'container') out.push(cur = {spec: strip(d), title: d.title, facets: []}); else cur.facets.push(JSON.stringify(strip(d))); } return out.map(s => ({...s, facets: s.facets.sort()})); };
    const ga = group(a), gb = group(b);
    for (const s of ga) { if (s.spec.ifc_version === 'IFC4X3') s.spec.ifc_version = 'IFC4X3'; }
    assert.deepEqual(gb.map(s => [s.title, s.spec.ifc_version, s.spec.identifier, s.facets]), ga.map(s => [s.title, s.spec.ifc_version, s.spec.identifier, s.facets]));
});

test('the small SBN reader agrees with the real decoder on the samples it is used for', () => {
    const dirs = ['website/examples/basics', 'standard/conformance/sbn'];
    let compared = 0;
    for (const dir of dirs) for (const f of readdirSync(dir).filter(n => /ids|bim-req|bim-issues|bcf|pdiscovery|pconformance|pperf|process-/.test(n) && n.endsWith('.sbnd'))) {
        const text = readFileSync(path.join(dir, f), 'utf8');
        const real = decodeSources({entry: 'a.sbnd', files: [{id: 'a.sbnd', text, revision: '0', encoding: 'utf-8', writable: true}]});
        if (!real.syntaxValid) continue;
        const profile = real.normalized.files[0].document.views?.[0]?.profile;
        if (!profile) continue;
        const mine = readSbnView(text, [profile], {problem() {}});
        if (!mine) continue;
        const defs = new Map(real.normalized.files[0].document.definitions.map(d => [d.id, d]));
        const flat = items => items.flatMap(i => [i, ...flat(i.children)]);
        const realList = real.normalized.files[0].document.definitions.filter(d => d.role === 'object' || d.role === 'container' || d.role === 'note');
        const mineList = flat(mine.items).filter(i => ['object', 'container', 'note'].includes(i.role));
        assert.equal(mineList.length, realList.length, f);
        mineList.forEach((m, i) => { assert.equal(m.name, realList[i].name, f); assert.equal(m.title, realList[i].title, f + ' ' + m.name); assert.deepEqual(m.meta, realList[i].metadata ?? {}, f + ' ' + m.name); });
        compared++;
    }
    assert.ok(compared >= 4, 'compared ' + compared);
});

test('a value restriction is written as text on import and comes out as a plain value on export (the listed loss)', () => {
    const back = fromIds(toIds(fromIds(FULL).sbnd).text);
    const values = decoded(back.sbnd).defs.map(d => d.bag.value).filter(Boolean);
    assert.ok(values.includes('one of: 30, 60'), 'the text survives as a value');
    assert.match(toIds(fromIds(FULL).sbnd).text, /<simpleValue>one of: 30, 60<\/simpleValue>/);
});
