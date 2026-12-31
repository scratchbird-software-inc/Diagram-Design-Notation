import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {geoSource, feature, collection, polygon, box} from './geo-fixtures.mjs';

// The verifier (profile rules) and the drawing must agree on what is wrong with a map: this runs both on the same source.
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}/src/index.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime');
const {projectSnapshot} = await load('presentation');
const source = text => ({entry: 'main.sbnd', files: [{id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true}]});
async function verify(text, level = 'semantic') {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try { return await runtime.verifier.verifySources(source(text), {scope: {kind: 'workarea'}, purpose: 'design', level}); } finally { runtime.destroy(); }
}
async function draw(text) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open(source(text));
        if (!opened.snapshot) return {opened: false, items: [], diagnostics: []};
        const snapshot = runtime.snapshot(), document = snapshot.normalized.files[0].document;
        const resolveRecord = target => ({values: [...document.definitions, ...document.views].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []});
        const projected = projectSnapshot(snapshot, {resolve: resolveRecord, measure: (value, size) => 0.58 * size * value.length});
        return {opened: true, items: projected.items, diagnostics: projected.diagnostics};
    } finally { runtime.destroy(); }
}
const codes = (list, severity) => list.filter(d => !severity || d.severity === severity).map(d => d.code);
const both = async spec => { const text = geoSource(spec); return {text, report: await verify(text), drawn: await draw(text)}; };
const LAND = collection(feature('A', polygon(box(-20, 10, 30, 25))), feature('B', polygon(box(20, -20, 40, 30))));

test('valid maps verify without a problem and draw without a diagnostic; so do the four new examples', async () => {
    for (const spec of [
        {geography: LAND},
        {profile: 'geo.choropleth@1', geography: LAND, rows: [{region: 'A', value: 1}, {region: 'B', value: 2}]},
        {profile: 'geo.symbols@1', geography: LAND, rows: [{longitude: 5, latitude: 5}]},
        {geography: LAND, options: {method: 'orthographic', graticule: true}},
    ]) {
        const {report, drawn} = await both(spec);
        assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
        assert.deepEqual(drawn.diagnostics, [], JSON.stringify(spec.options));
    }
    for (const name of ['136-map-islands', '137-map-choropleth-inline', '138-map-symbols-sized', '139-map-floor-plan']) {
        const text = readFileSync(`website/examples/basics/${name}.sbnd`, 'utf8'), r = await verify(text), d = await draw(text);
        assert.equal(r.outcome, 'valid', name + JSON.stringify(r.diagnostics));
        assert.deepEqual(codes(r.diagnostics, 'warning'), [], name);
        assert.deepEqual(d.diagnostics, [], name);
    }
});

test('the fields are read the same way: region and value, longitude and latitude, and x and y on a plan', async () => {
    const named = await both({profile: 'geo.choropleth@1', geography: LAND, options: {x: 'code', y: 'score'}, rows: [{code: 'A', score: 3}, {code: 'B', score: 5}]});
    assert.equal(named.report.outcome, 'valid', JSON.stringify(named.report.diagnostics));
    assert.deepEqual(named.drawn.diagnostics, []);
    const viaValue = await both({profile: 'geo.choropleth@1', geography: LAND, options: {value: 'score'}, rows: [{region: 'A', score: 3}, {region: 'B', score: 5}]});
    assert.equal(viaValue.report.outcome, 'valid', JSON.stringify(viaValue.report.diagnostics));
    const plan = await both({profile: 'geo.symbols@1', geography: collection(feature('Hall', polygon(box(0, 0, 400, 250)))), options: {method: 'cartesian'}, rows: [{x: 100, y: 50}, {x: 5000, y: 3000}]});
    assert.equal(plan.report.outcome, 'valid', 'a plan has no longitude range: ' + JSON.stringify(plan.report.diagnostics));
    assert.deepEqual(plan.drawn.diagnostics, []);
});

test('a choropleth key that is repeated or a value that is not a number is an error in both', async () => {
    const dup = await both({profile: 'geo.choropleth@1', geography: LAND, rows: [{region: 'A', value: 1}, {region: 'A', value: 2}]});
    assert.ok(codes(dup.report.diagnostics, 'error').includes('SBN-GEO-REGION'));
    assert.deepEqual(dup.drawn.diagnostics.map(d => d.message), ['Choropleth keys must be unique with finite values.']);
    const text = await both({profile: 'geo.choropleth@1', geography: LAND, rows: [{region: 'A', value: 'high'}]});
    assert.ok(codes(text.report.diagnostics, 'error').includes('SBN-GEO-VALUE'));
    assert.deepEqual(text.drawn.diagnostics.map(d => d.message), ['Choropleth keys must be unique with finite values.']);
});

test('a symbol out of range or of a negative size is an error in both; the other symbols are drawn', async () => {
    const range = await both({profile: 'geo.symbols@1', geography: LAND, rows: [{longitude: 200, latitude: 0}, {longitude: 10, latitude: 20}]});
    assert.ok(codes(range.report.diagnostics, 'error').includes('SBN-GEO-COORDINATE'));
    assert.deepEqual(range.drawn.diagnostics.map(d => d.severity), ['error']);
    assert.match(range.drawn.diagnostics[0].message, /^Geographic symbols require valid lon\/lat/);
    const size = await both({profile: 'geo.symbols@1', geography: LAND, options: {size: 'size'}, rows: [{longitude: 0, latitude: 0, size: -4}, {longitude: 10, latitude: 20, size: 4}]});
    assert.ok(codes(size.report.diagnostics, 'error').includes('SBN-GEO-SIZE'));
    assert.equal(size.drawn.diagnostics.length, 1);
    assert.equal(size.drawn.items.filter(i => /^r\d$/.test(i.target?.id ?? '')).length, 1, 'only the valid symbol is drawn');
});

test('the drawing finds what the verifier cannot see: the content of the geography', async () => {
    const open = await both({geography: collection(feature('Open', polygon([[0, 0], [10, 0], [10, 10], [0, 10]])))});
    assert.equal(open.report.outcome, 'valid', 'the verifier does not read the GeoJSON');
    assert.deepEqual(open.drawn.diagnostics.map(d => d.message), ['GeoJSON polygon rings must be closed with at least four coordinates.']);
    const range = await both({geography: collection(feature('Off', {type: 'Point', coordinates: [500, 0]}))});
    assert.equal(range.report.outcome, 'valid');
    assert.deepEqual(range.drawn.diagnostics.map(d => d.message), ['GeoJSON longitude/latitude must be finite and within range.']);
    const gone = await both({geography: undefined});
    assert.equal(gone.report.outcome, 'valid');
    assert.deepEqual(gone.drawn.diagnostics.map(d => d.message), ['Declared geography is unavailable; supply local GeoJSON.']);
});

test('unmatched features and records are warnings in the drawing only', async () => {
    const {report, drawn} = await both({profile: 'geo.choropleth@1', geography: LAND, rows: [{region: 'A', value: 1}, {region: 'Z', value: 2}]});
    assert.equal(report.outcome, 'valid', JSON.stringify(report.diagnostics));
    assert.deepEqual(drawn.diagnostics.map(d => [d.code, d.severity, d.message]), [['SBN-GEO-UNMATCHED', 'warning', 'No record matches feature B.'], ['SBN-GEO-UNMATCHED', 'warning', 'Record Z has no geographic feature.']]);
});

test('a geography that is not named is incomplete in the verifier', async () => {
    const text = geoSource({geography: LAND}).replace('geography "geography"', '');
    assert.ok(text.includes('options') && !/^\s+geography "geography"$/m.test(text), 'the option is gone');
    const report = await verify(text, 'review');
    assert.notEqual(report.outcome, 'valid', JSON.stringify(report.diagnostics));
});
