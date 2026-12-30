// Every page the site generator writes belongs to one of the six page layouts, the design-system page lists exactly those six,
// and every token that page names exists in the stylesheet: a new page cannot ship without a layout, and the page cannot
// describe a token that is not there.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const site = join(root, 'website');
const kinds = ['landing', 'gallery', 'learning', 'reference', 'application', 'distribution'];
const pages = dir => readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return ['download', 'modules', 'assets', 'examples'].includes(name) && dir === site ? [] : pages(path);
    return name.endsWith('.html') ? [path] : [];
});
test('every generated page has one of the six layouts', () => {
    const generated = pages(site).map(file => ({file, html: readFileSync(file, 'utf8')})).filter(({html}) => html.includes('data-site-root='));
    assert.ok(generated.length > 1000, 'expected the generated pages');
    const bad = generated.filter(({html}) => !kinds.some(kind => html.includes(`<body data-site-root="`) && new RegExp(`<body data-site-root="[^"]*" data-layout="${kind}"`).test(html)));
    assert.deepEqual(bad.map(({file}) => file.slice(site.length)).slice(0, 5), []);
});
test('the main areas use the layout the site model draws', () => {
    const layout = file => /data-layout="([a-z]+)"/.exec(readFileSync(join(site, file), 'utf8'))[1];
    const expect = {'index.html': 'landing', 'features/index.html': 'landing', 'gallery/index.html': 'gallery', 'icons/index.html': 'gallery', 'guide/index.html': 'learning',
        'reference/index.html': 'reference', 'docs/index.html': 'reference', 'standard/index.html': 'reference', 'tools/choose.html': 'application', 'download/index.html': 'distribution'};
    for (const [file, kind] of Object.entries(expect)) assert.equal(layout(file), kind, file);
});
test('the design-system page lists the six layouts and only tokens the stylesheet defines', () => {
    const html = readFileSync(join(site, 'design/index.html'), 'utf8'), css = readFileSync(join(site, 'assets/site.css'), 'utf8');
    for (const kind of kinds) assert.ok(html.includes(`data-layout="${kind}"`), kind);
    assert.equal((html.match(/class="layout-chip"/g) || []).length, kinds.length);
    for (const token of new Set([...html.matchAll(/var\((--[a-z0-9-]+)\)/g)].map(match => match[1]))) assert.ok(css.includes(`${token}:`), `${token} is not defined`);
    for (const kind of kinds) assert.ok(css.includes(`body[data-layout=${kind}]`), `no CSS for the ${kind} layout`);
});
