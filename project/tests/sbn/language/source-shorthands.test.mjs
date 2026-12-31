import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const language = await import(pathToFileURL(resolve(output, 'sbn/packages/language/src/index.js')));
const source = text => ({ entry: 'main.sbnd', files: [{ id: 'main.sbnd', text, revision: '1', encoding: 'utf-8', writable: true }] });
const decode = text => language.decodeSources(source(text));
const definitions = d => d.normalized.files[0].document.definitions;
const errors = d => d.diagnostics.filter(x => x.severity === 'error').map(x => x.message);

test('a single element or connector type is used when as is omitted', () => {
    const states = decode('version sbnd_v1.00\n\nview S as "state.flat@1"\n    element Idle as state.state\n    element Busy as state.state\n    connect Idle to Busy\n');
    assert.deepEqual(errors(states), []);
    assert.equal(definitions(states).find(x => x.category === 'relation').role, 'state.transition');
    const tree = decode('version sbnd_v1.00\n\nview W as "wbs.tree@1"\n    element Project\n    Phase\n');
    assert.deepEqual(errors(tree), []);
    assert.deepEqual(definitions(tree).map(x => [x.name, x.role]), [['Project', 'analysis.task'], ['Phase', 'analysis.task']]);
});

test('as stays required where the profile has more than one type', () => {
    assert.match(errors(decode('version sbnd_v1.00\n\nview V as "sbn@1"\n    element A\n')).join(), /requires as Role/);
    assert.match(errors(decode('version sbnd_v1.00\n\nview V as "uml.structure@1"\n    element A as uml.class\n    element B as uml.class\n    connect A to B\n')).join(), /relationship role/);
});

test('one-letter alignment keeps the default vertical; two-letter codes are unchanged', () => {
    assert.deepEqual(language.parseTableHeader('a:r.b:ct.c:l:20'), [{ id: 'a', alignment: 'r' }, { id: 'b', alignment: 'ct' }, { id: 'c', alignment: 'l', percentage: 20 }]);
    assert.throws(() => language.parseTableHeader('a:x'), /alignment/);
});

test('a type may follow the column name; existing headers keep their meaning', () => {
    assert.deepEqual(language.parseTableHeader('amount:number:r:20.when:date.note:rt:30'), [
        { id: 'amount', type: 'number', alignment: 'r', percentage: 20 }, { id: 'when', type: 'date' }, { id: 'note', alignment: 'rt', percentage: 30 }]);
    assert.throws(() => language.parseTableHeader('amount:int'), /alignment/, 'no alias spellings');
});

test('typed columns read their cells as that type and reject invalid values', () => {
    const good = decode('version sbnd_v1.00\n\nerd Sales\n    Customer\n        data\n            field.amount:number.paid:boolean\n            id."12.5".true\n');
    assert.deepEqual(errors(good), []);
    assert.deepEqual(definitions(good)[0].data.rows, [['id', 12.5, true]]);
    assert.ok(errors(decode('version sbnd_v1.00\n\nerd Sales\n    Customer\n        data\n            field.amount:number\n            id.abc\n')).length);
});

test('a typed table is written back in the compact header form and reads back the same', () => {
    const text = 'version sbnd_v1.00\n\nerd Sales\n    Customer\n        data\n            field.amount:number:r\n            id."12.5"\n';
    const decoded = decode(text), entity = definitions(decoded)[0];
    const patched = language.applySourcePatches(source(text), language.replaceDataBody(decoded, { file: 'main.sbnd', id: entity.id }, { columns: entity.data.columns, rows: entity.data.rows }));
    assert.match(patched.files[0].text, /"field"\."amount":number:r/);
    assert.deepEqual(definitions(language.decodeSources(patched))[0].data, entity.data);
});

test('a half-typed connect line gets a plain syntax error, not an internal one', () => {
    for (const [text, message] of [['erd S\n    A\n    connect A to\n', 'connect needs a target after to'], ['erd S\n    A\n    connect to A\n', 'connect needs a source before to']]) {
        const messages = decode(text).diagnostics.map(d => d.message);
        assert.ok(messages.includes(message), JSON.stringify(messages));
        assert.ok(!messages.some(m => /Cannot read properties/.test(m)), JSON.stringify(messages));
    }
});
