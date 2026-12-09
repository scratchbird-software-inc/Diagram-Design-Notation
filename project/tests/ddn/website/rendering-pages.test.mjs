// The rendering specification pages: every chapter has a page, the index links to it, nothing of the Markdown is left unrendered.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';

const pages = 'website/standard/rendering';
const text = name => readFileSync(`${pages}/${name}`, 'utf8');
const main = html => html.slice(html.indexOf('<main'), html.indexOf('</main>'));

test('every rendering chapter has a page and the index links to it', () => {
    const index = text('index.html');
    const chapters = readdirSync('standard/presentation').filter(f => /^rendering-.+\.md$/.test(f));
    assert.ok(chapters.length >= 16);
    for (const file of chapters) {
        const slug = file.replace(/^rendering-/, '').replace(/\.md$/, '');
        assert.ok(existsSync(`${pages}/${slug}.html`), `${file} has no page`);
        assert.ok(index.includes(`href="${slug}.html"`), `the index does not link to ${slug}.html`);
    }
    for (const slug of ['group-titles', 'symbol-terminals', 'element-tiles', 'conformance'])
        assert.ok(index.includes(`href="${slug}.html"`), slug);
});

test('the pages carry no unrendered Markdown', () => {
    for (const file of readdirSync(pages).filter(f => f.endsWith('.html'))) {
        const body = main(text(file)).replace(/<pre>[\s\S]*?<\/pre>/g, '').replace(/<[^>]+>/g, '');
        for (const token of ['**', '`', '| ---', ''])
            assert.ok(!body.includes(token), `${file} still has ${JSON.stringify(token)}`);
    }
});

test('the conformance page lists every case', () => {
    const cases = JSON.parse(readFileSync('standard/conformance/cases.json', 'utf8'));
    const html = text('conformance.html');
    for (const c of cases.cases) assert.ok(html.includes(`<code>${c.name}</code>`), c.name);
    assert.ok(html.includes(`${cases.count} small DDN files`));
});

test('a chapter names the page of another chapter as a link', () => {
    assert.ok(text('layout.html').includes('href="chen.html"'));
    assert.ok(text('planner.html').includes('href="route-geometry.html"'));
});
