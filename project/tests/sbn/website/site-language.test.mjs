// The website's page chrome is generated from the English website catalogue, so the pages and the catalogue agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const english = JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/en/website.json'), 'utf8'));
const pageText = JSON.parse(readFileSync(join(root, 'project/sbn/assets/languages/en/content.json'), 'utf8'));
const pages = []; const walk = dir => { for (const name of readdirSync(dir)) { const path = join(dir, name); if (statSync(path).isDirectory()) { if (!['examples', 'download', 'gallery', 'snapshots'].includes(name)) walk(path); } else if (name.endsWith('.html')) pages.push(path); } }; walk(site); pages.push(join(site, 'download', 'index.html')); // the download folder holds generated tools, but its landing page is ordinary site chrome
const plain = html => html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");

test('every tagged control on every page names a key in the English website catalogue, and shows exactly its English text', () => {
    assert.ok(pages.length > 50, 'pages found: ' + pages.length);
    const used = new Set();
    for (const path of pages) {
        const html = readFileSync(path, 'utf8');
        for (const [whole, tag, key, inner] of html.matchAll(/<(\w+)[^>]*\sdata-sbn-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g)) {
            assert.ok(key in english, `${path}: ${key} is not in the English catalogue`);
            // A control that carries the page's own numbers (data-sbn-params) has them put into the catalogue text's {name} slots.
            const params = /data-sbn-params="([^"]*)"/.exec(whole)?.[1];
            const filled = params ? english[key].replace(/\{(\w+)\}/g, (all, name) => String(JSON.parse(params.replaceAll('&quot;', '"'))[name] ?? all)) : english[key];
            used.add(key);
            if (!tag.startsWith('select')) assert.equal(plain(inner).trim(), filled, `${path}: ${key}`);
        }
        for (const [, attribute, key] of html.matchAll(/data-sbn-i18n-(aria-label|title|alt|placeholder)="([^"]+)"/g)) {
            // A picture's description is page text, so its key can name the page text catalogue as well as the website catalogue.
            assert.ok(key in english || key in pageText, `${path}: ${key} (${attribute})`);
            used.add(key);
        }
        for (const [, key] of html.matchAll(/data-sbn-i18n-slots="([^"]+)"/g)) { assert.ok(key in english, key); used.add(key); }
    }
    const unused = Object.keys(english).filter(key => !used.has(key) && !key.includes('#'));
    assert.deepEqual(unused, [], 'catalogue keys that no page uses');
});
