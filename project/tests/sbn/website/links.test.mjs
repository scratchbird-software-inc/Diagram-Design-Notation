// Every gallery and lesson link names a view that exists in its file and draws the type the link claims.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const catalogue = JSON.parse(readFileSync('website/gallery/catalogue.json', 'utf8'));
const lessons = JSON.parse(readFileSync('tooling/website/content/lessons.json', 'utf8'));
const views = new Map(catalogue.corpus.flatMap(entry => entry.views.map(view => [entry.entry + '#' + view.id, view.profile])));

test('profile gallery links open a view of that profile', () => {
    for (const item of catalogue.profiles)
        assert.equal(views.get(item.entry + '#' + item.view), item.id, `${item.id} links to ${item.entry} view ${item.view}`);
});

test('sheet gallery links open an existing view', () => {
    for (const sheet of catalogue.sheets) for (const item of sheet.items)
        assert.ok(views.has(item.entry + '#' + item.view), `${sheet.id}/${item.id} links to missing ${item.entry} view ${item.view}`);
});

test('lesson links open a view of the lesson profile', () => {
    for (const lesson of lessons.filter(l => l.entry))
        assert.equal(views.get(lesson.entry.replace(/^website\//, '') + '#' + lesson.view), lesson.profile, `lesson ${lesson.id}`);
});

// Every link on every built page: relative targets exist; tool links name a real example and view.
import {readdirSync, existsSync} from 'node:fs';
import {join, dirname, normalize} from 'node:path';
const pages = dir => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? pages(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : []);
const entries = new Set(catalogue.corpus.map(entry => entry.entry));
const unescape = text => text.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");

test('every link on every website page leads somewhere real', () => {
    const problems = [];
    let count = 0;
    for (const page of pages('website')) {
        const text = readFileSync(page, 'utf8');
        for (const [, raw] of text.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
            const link = unescape(raw);
            if (/^(?:https?:|mailto:|data:|#|javascript:)/.test(link)) continue;
            count++;
            const url = new URL(link, 'file:///site/');
            const path = decodeURIComponent(link.split(/[?#]/)[0]);
            const target = path ? normalize(join(dirname(page), path)) : page;
            if (!existsSync(target)) { problems.push(`${page}: ${link} (missing)`); continue; }
            const example = url.searchParams.get('example'), view = url.searchParams.get('view');
            if (target.endsWith(join('tools', 'index.html')) && example) {
                if (!entries.has(example)) problems.push(`${page}: ${link} (unknown example)`);
                else if (view && !views.has(example + '#' + view)) problems.push(`${page}: ${link} (unknown view)`);
            }
        }
    }
    assert.ok(count > 10000, 'links were found');
    assert.deepEqual(problems.slice(0, 20), []);
});

test('role pages list the profiles that draw a role apart from those that only take it as data', () => {
    const page = readFileSync('website/reference/roles/dfd-process.html', 'utf8');
    const [drawn, context = ''] = page.split('Also accepted as context or data in');
    assert.match(drawn, /Drawn in these profiles[\s\S]*dfd\.yourdon@1/);
    assert.doesNotMatch(drawn.slice(drawn.indexOf('Drawn in these profiles')), /chart\.basic@1/);
    assert.match(context, /chart\.basic@1/);
});
