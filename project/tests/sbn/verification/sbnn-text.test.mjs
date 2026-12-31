// Item 1.18 step 2: SBNN keyed text. An SBNN file holds `text KEY` entries; SBN uses them with `text @KEY`.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.SBN_BUILD_ROOT || path.resolve('.work/builds/sbn');
const mod = name => import(pathToFileURL(path.join(build, 'sbn/packages', name, 'src/index.js')));
const {decodeSources} = await mod('language');
const {createNativePack} = await mod('profiles');
const {createVerifier} = await mod('verifier');
const versions = {api: '1.0', language: 'sbnd_v1.00', defaults: 'sbnd_v1.00', packs: {'sbn-native': '1.0.0'}};
const file = (id, text) => ({id, text, revision: 'r1', encoding: 'utf-8', writable: true});
const decode = (main, notes) => decodeSources({entry: 'main.sbnd', files: [file('main.sbnd', main), ...(notes === undefined ? [] : [file('notes.sbnn', notes)])]});
const codes = result => result.diagnostics.map(d => d.code);
const definition = (result, name) => result.normalized.files[0].document.definitions.find(d => d.name === name);
const head = 'version sbnd_v1.00\ninclude "notes.sbnn"\n\n';
const notes = `version sbnn_v1.00

// Short entries sit after the colon; long ones are an indented body.
text customer-title : Customer\\naccount
text customer-description : Who buys
text key-comment : The primary key
text customer/notes
    The **name** is required.\\nThe next line.

    A second paragraph.
`;
const main = head + `erd Sales
    Customer : text @customer-title
        with
            description text @customer-description
        data
            field.comment
            Key.text @key-comment
        notes about text @customer/notes : ##About
`;

test('SBN titles, properties, table cells and notes take their text from SBNN', () => {
    const result = decode(main, notes), customer = definition(result, 'Customer');
    assert.deepEqual(codes(result), []);
    assert.equal(customer.title, 'Customer\u2028account', 'the newline symbol is an explicit line break (U+2028) in a single-line slot');
    assert.equal(customer.description, 'Who buys');
    assert.deepEqual(customer.data.rows, [['Key', 'The primary key']]);
    assert.equal(customer.notes[0].text, 'The **name** is required.\\\nThe next line.\n\nA second paragraph.', 'in Markdown text it is a hard break');
    assert.deepEqual(result.normalized.files[1].document.texts.map(t => t.key), ['customer-title', 'customer-description', 'key-comment', 'customer/notes']);
});

test('the SBNN text is the record; editing it changes the decoded SBN without touching the SBN file', () => {
    const edited = decode(main, notes.replace('Who buys', 'The buyer'));
    assert.equal(definition(edited, 'Customer').description, 'The buyer');
});

test('missing, duplicate and unused keys are reported', () => {
    const missing = decode(head + 'erd Sales\n    Customer : text @nobody\n', notes);
    assert.ok(codes(missing).includes('sbnn.missing'));
    assert.equal(definition(missing, 'Customer').title, '');
    const duplicate = decode(main, notes + 'text key-comment : again\n');
    assert.ok(codes(duplicate).includes('sbnn.duplicate'));
    const unused = decode(main, notes + 'text spare : not used\n');
    assert.deepEqual(unused.diagnostics.filter(d => d.code === 'sbnn.unused').map(d => [d.severity, d.message]), [['warning', 'No SBN text uses the SBNN key spare']]);
});

test('an SBNN file must be included to be used', () => {
    const result = decode('version sbnd_v1.00\n\nerd Sales\n    Customer : text @customer-title\n', notes);
    assert.ok(codes(result).includes('sbnn.not-included'));
});

test('an entry has inline text or a body, not both; notes have a key or a body, not both', () => {
    assert.ok(codes(decode(main, notes + 'text both : inline\n    and a body\n')).includes('sbnn.both'));
    assert.ok(codes(decode(head + 'erd Sales\n    Customer\n        notes about text @customer/notes : ##About\n            Inline body\n', notes)).includes('sbnn.both'));
    assert.ok(codes(decode(main, notes + 'text bad.key : dotted\n')).includes('sbnn.key'));
});

test('the newline symbol stays as written in ordinary SBN text, with a warning', () => {
    const result = decode('version sbnd_v1.00\n\nerd Sales\n    Customer\n        with\n            description "one\\ntwo"\n');
    assert.equal(definition(result, 'Customer').description, 'one\\ntwo');
    assert.deepEqual(result.diagnostics.map(d => [d.code, d.severity]), [['sbnn.newline-literal', 'warning']]);
});

test('a backslash before n is written as two backslashes in SBNN', () => {
    const result = decode(head + 'erd Sales\n    Customer : text @path\n', 'version sbnn_v1.00\ntext path : C:\\\\new\n');
    assert.equal(definition(result, 'Customer').title, 'C:\\new');
});

test('an SBN file using SBNN text verifies clean', async () => {
    const verifier = createVerifier({versions, packs: [createNativePack()]});
    const report = await verifier.verifySources({entry: 'main.sbnd', files: [file('main.sbnd', main), file('notes.sbnn', notes)]}, {scope: {kind: 'workarea'}, level: 'review', purpose: 'design'});
    assert.deepEqual(report.diagnostics.filter(d => d.severity === 'error'), []);
});

test('text layout keeps an SBNN line break (U+2028) and still shows a data newline as a space', async () => {
    const {wrapCell} = await import(pathToFileURL(path.join(build, 'sbn/packages/presentation/src/table.js')));
    const measure = text => text.length * 7;
    assert.deepEqual(wrapCell('Customer account', 400, measure).lines, ['Customer', 'account']);
    assert.deepEqual(wrapCell('Customer\naccount', 400, measure).lines, ['Customer account']);
    const capped = wrapCell('a b c', 400, measure, 2);
    assert.deepEqual([capped.lines, capped.truncated], [['a', 'b…'], true]);
    // A trailing space that overflows does not produce an empty line.
    // A word is never split: it stands alone on its line (overflowing), or is cut with an ellipsis when the box has a fixed size.
    const whole = wrapCell('Time the customer confirmed', 60, measure);
    assert.deepEqual(whole.lines, ['Time the', 'customer', 'confirmed']);
    assert.equal(whole.overflow, true);
    assert.equal(wrapCell('Time the customer confirmed', 60, measure, 6, {clipWords: true}).lines.at(-1)?.endsWith('…'), true);
    assert.equal(wrapCell('Internationalization_Subsystem is here', 400, measure).overflow, undefined);
});
