// The home page's two live parts are generated from real files, so these checks read the built page and compare it with those files:
//   - the hero sheet quotes real lines of the kanban example (each line with its true number) and the lazy payload is that whole file;
//   - the "One model, many pictures" tabs are the views of views.sbnd, grouped by perspective, and every tab's picture is the build's drawing of that view;
//   - every string the new parts use exists in every interface language.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url)), site = join(root, 'website');
const home = readFileSync(join(site, 'index.html'), 'utf8');
const decode = text => text.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#x27;/g, "'");

test('the hero sheet quotes real lines of the kanban file, each with its true line number', () => {
    const file = readFileSync(join(site, 'examples/basics/150-kanban-board.sbnd'), 'utf8').split('\n');
    const rows = [...home.matchAll(/<span class="ln(?: hot)?" data-line="(\d+)">(?:<b class="pin"[^>]*>\d<\/b>)?([^<]*)<\/span>/g)];
    assert.ok(rows.length >= 10, 'the hero shows real lines');
    for (const [, number, text] of rows) assert.equal(decode(text), file[Number(number) - 1], 'line ' + number);
    // The lines that are skipped are shown as an ellipsis row and are not editable.
    assert.ok((home.match(/<span class="ln gap">/g) ?? []).length >= 3);
    assert.doesNotMatch(home.match(/<span class="ln gap">[^<]*<\/span>/)[0], /data-line/);
});

test('the lazy payload is the whole real file and the page script files exist', () => {
    const js = readFileSync(join(site, 'assets/home-live-file.js'), 'utf8');
    const payload = JSON.parse(js.slice(js.indexOf('window.SBN_HOME_LIVE_FILE=') + 'window.SBN_HOME_LIVE_FILE='.length).replace(/;\s*$/, ''));
    assert.equal(payload.text, readFileSync(join(site, payload.entry), 'utf8'));
    assert.equal(payload.view, 'board');
    for (const name of ['home-live.js', 'home-live-edit.js', 'home-live-file.js']) assert.ok(existsSync(join(site, 'assets', name)), name);
    // Only the small script is on the page; the editor and the file are loaded on demand.
    assert.match(home, /<script src="assets\/home-live\.js"><\/script>/);
    assert.doesNotMatch(home, /home-live-edit|home-live-file/);
});

test('the view tabs are exactly the views of views.sbnd, grouped by perspective, each with the build\'s own picture of that view', () => {
    const source = readFileSync(join(site, 'examples/projections/views.sbnd'), 'utf8').split('\n');
    const views = [];
    for (const line of source) {
        const declared = /^view "([^"]+)" as "([^"]+)"$/.exec(line);
        if (declared) views.push({id: declared[1], profile: declared[2], line, title: undefined});
        else if (views.length && views.at(-1).title === undefined) { const title = /^        title "([^"]*)"$/.exec(line); if (title) views.at(-1).title = title[1]; }
    }
    assert.ok(views.length >= 27);
    const tabs = [...home.matchAll(/<button type="button" role="tab"([^>]*)>([^<]*)<\/button>/g)].map(([, attributes, label]) => ({label, get: name => decode(new RegExp(' ' + name + '="([^"]*)"').exec(attributes)?.[1] ?? '')}));
    assert.equal(tabs.length, views.length, 'one tab for every view of the file');
    // The tabs are grouped in six perspectives, so their order is the groups' order, not the file's: every view of the file is there exactly once.
    assert.deepEqual(tabs.map(tab => tab.get('data-view')).sort(), views.map(view => view.id).sort(), 'every view of the file, once');
    const groups = [...home.matchAll(/<div class="view-group"[^>]*><span class="view-group-name"[^>]*data-sbn-i18n="web\.home\.views\.group\.([a-z]+)"[^>]*>[^<]*<\/span>((?:<button[^>]*role="tab"[^>]*>[^<]*<\/button>)+)/g)];
    assert.deepEqual(groups.map(group => group[1]), ['process', 'responsibility', 'data', 'architecture', 'analytics', 'planning'], 'the six groups, in order');
    assert.equal(groups.reduce((sum, group) => sum + (group[2].match(/role="tab"/g) ?? []).length, 0), views.length, 'every tab is inside a group');
    tabs.forEach(tab => {
        const view = views.find(candidate => candidate.id === tab.get('data-view'));
        assert.ok(view, 'the tab is a view of the file');
                assert.equal(tab.get('data-profile'), view.profile);
        assert.equal(tab.get('data-title'), view.title);
        // The page script works out the line shown under the picture and the picture's path from these attributes; the browser test checks the result.
        assert.equal(`view "${tab.get('data-view')}" as "${tab.get('data-profile')}"`, view.line, 'the line shown under the picture is the real line of the file');
        const svgPath = home.match(/data-picture="([^"]+)"/)[1].replace('{id}', tab.get('data-view'));
        assert.equal(svgPath, `gallery/views/examples-projections-views.sbn--${view.id}.svg`);
        const svg = readFileSync(join(site, svgPath), 'utf8');
        // The drawing marks the view it shows with its own occurrence group and title: the view's id, title and profile, so it is the picture of this view.
        const escaped = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/&/g, '&amp;');
        assert.match(svg, new RegExp('data-occurrence="view:\\[&quot;examples/projections/views\\.sbnd&quot;,&quot;' + view.id + '&quot;\\]"><title>' + escaped(view.title + ', ' + view.profile) + '</title>'), svgPath);
        assert.ok(tab.label.trim().length > 0, 'a label');
    });
    // The number 27 on the page is the file's count, not typed.
    assert.match(home, new RegExp('data-count="' + views.length + '"'));
    assert.match(home, new RegExp('data-sbn-params="\\{&quot;count&quot;: ' + views.length + '\\}"', 'g'));
    // Exactly one tab starts selected, and the three still pictures stay in the page for visitors without script.
    assert.equal((home.match(/aria-selected="true"/g) ?? []).length, 1);
    assert.equal((home.match(/<figure class="gallery-card"/g) ?? []).length >= 3, true);
});

test('every string the live parts use is in the English source and in all 16 other languages', () => {
    const languages = join(root, 'project/sbn/assets/languages'), english = JSON.parse(readFileSync(join(languages, 'en/website.json'), 'utf8'));
    const used = new Set([...home.matchAll(/data-home-say="([^"]+)"/g)].map(match => match[1]));
    for (const attribute of ['data-sbn-i18n', 'data-sbn-i18n-aria-label']) for (const match of home.matchAll(new RegExp(attribute + '="(web\\.home\\.(?:live|views)[^"]*)"', 'g'))) used.add(match[1]);
    for (const script of ['home-live.js', 'home-live-edit.js']) for (const match of readFileSync(join(site, 'assets', script), 'utf8').matchAll(/say\('([^']+)'/g)) used.add(match[1]);
    assert.ok(used.size >= 20 + 27, 'the page and its scripts use the new strings');
    const locales = readdirSync(languages).filter(name => name !== 'en' && existsSync(join(languages, name, 'website.json')));
    assert.equal(locales.length, 16);
    for (const key of used) {
        assert.ok(key in english, key + ' is in the English source');
        for (const locale of locales) assert.ok(key in JSON.parse(readFileSync(join(languages, locale, 'website.json'), 'utf8')), key + ' is missing in ' + locale);
    }
    // 27 view names, one per view.
    assert.equal([...used].filter(key => key.startsWith('web.home.views.name.')).length, 27);
});
