// Every format the converters read has a guide page, the hub lists them all, and the pages link to one another. A format added to the
// converters without its guide fails here (owner request 2026-12-06: "we need to make sure that we create all the support pages").
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const cli = read('website/download/ddn-convert.mjs');
const notations = (/Notations: ([^\\']+)/.exec(cli)?.[1] ?? '').split(',').map(n => n.trim().split(' ')[0]).filter(Boolean);

test('the command line names the formats it reads', () => {
    assert.ok(notations.length >= 6, notations.join());
    for (const n of ['mermaid', 'dot', 'plantuml', 'structurizr', 'bpmn', 'graphml']) assert.ok(notations.includes(n), n);
});

test('every format has a guide page, the hub links to it, and it links back to the hub and across to every other guide', () => {
    assert.ok(existsSync('website/guide/bring-your-diagrams.html'), 'the hub page exists');
    const hub = read('website/guide/bring-your-diagrams.html');
    for (const n of notations) {
        const file = `website/guide/from-${n}.html`;
        assert.ok(existsSync(file), `${n} needs a guide page: ${file}`);
        assert.ok(hub.includes(`href="from-${n}.html"`), `the hub links to the ${n} guide`);
        const guide = read(file);
        assert.ok(guide.includes('href="bring-your-diagrams.html"'), `the ${n} guide links back to the hub`);
        for (const other of notations.filter(o => o !== n)) assert.ok(guide.includes(`href="from-${other}.html"`), `the ${n} guide links to the ${other} guide`);
        assert.match(guide, /ddn-converter\.html/, `the ${n} guide points to the converter page`);
    }
});

test('the hub explains how to convert and what every converter promises, and the guide index, FAQ and download page lead to it', () => {
    const hub = read('website/guide/bring-your-diagrams.html');
    for (const text of ['How to convert a file', 'What every converter promises', 'ddn-converter.html', 'ddn-convert.mjs']) assert.ok(hub.includes(text), text);
    assert.ok(read('website/guide/index.html').includes('href="bring-your-diagrams.html"'), 'the guide index has a card for the hub');
    assert.ok(read('website/faq/index.html').includes('bring-your-diagrams.html'), 'the FAQ answers "can DDN read files from other tools?"');
    const download = read('website/download/index.html');
    assert.ok(download.includes('bring-your-diagrams.html'));
    assert.doesNotMatch(download, /Mermaid today/, 'the download page no longer says Mermaid is the only format');
});

test('the converter page and the command line offer every format the guides describe', () => {
    const page = read('website/download/ddn-converter.html');
    for (const n of notations) assert.ok(page.includes(`value="${n}"`), `the converter page offers ${n}`);
});
