// The status register: it is valid, its figures are the same in the checker and on the page, and the checker refuses a record that lies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { collect, fingerprint, loadResults, readSuite, TYPE_TESTS } from '../../../../tooling/status/collect.mjs';
import { evidenceFor, figures, gateResult, matcher, translations } from '../../../../tooling/status/figures.mjs';
import { readdirSync, readFileSync } from 'node:fs';
import { loadRegister, validate, summarise, evidenceHash } from '../../../../tooling/status/check.mjs';
import { schemaProfiles, slug, groups, build as buildProfiles } from '../../../../tooling/status/profiles.mjs';
import { synchronise, fromRegister, galleryProblems } from '../../../../tooling/status/gallery.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const working = register => register.areas[0].items[0];

/** Every page of the status report, one after the other. */
const report = () => readdirSync('website/status').filter(f => f.endsWith('.html')).sort().map(f => readFileSync('website/status/' + f, 'utf8')).join('\n');

test('the register in the repository is valid', () => {
    assert.deepEqual(validate(), []);
});

test('the three planned releases, the later 2.x.x line, the not-yet-chosen line and the patch line are all there, and every gate belongs to a release', () => {
    const register = loadRegister();
    assert.deepEqual(register.settings.milestones.map(m => m.id), ['1.0.0', '1.1.0', '1.2.0', '2.0.0', 'unscheduled']);
    for (const gate of register.gates) assert.ok(['1.0.0', '1.1.0', '1.2.0', 'patch'].includes(gate.milestone), gate.id);
    assert.ok(register.gates.some(g => g.id === 'g-owner-declares'), 'the owner declares a release done');
});

test('the four Frappe projects are diagrammed, and the translated diagrams, the language guide and the AI reference are planned for 1.0.0', () => {
    const items = loadRegister().areas.flatMap(a => a.items);
    for (const project of ['erpnext', 'press', 'framework', 'hrms'])
        assert.ok(items.some(i => i.id.startsWith(`ex-${project}-`) && i.milestone === '1.0.0' && i.accepted), project);
    for (const id of ['doc-diagram-text-translation', 'doc-keyword-guide', 'doc-ai-reference'])
        assert.equal(items.find(i => i.id === id)?.milestone, '1.0.0', id);
});

test('a proposal is counted apart and never raises a percentage; only an accepted Working item counts', () => {
    const register = clone(loadRegister());
    const before = summarise(register).find(r => r.release === '1.0.0');
    const item = working(register); item.milestone = '1.0.0'; item.accepted = false; item.state = 'working';
    assert.equal(summarise(register).find(r => r.release === '1.0.0').done, 0, 'a proposal does not count');
    item.accepted = { by: 'owner', on: '2027-01-01' };
    assert.ok(summarise(register).find(r => r.release === '1.0.0').done > 0, 'an accepted Working item counts');
    assert.equal(before.unjudged > 0, true);
});

test('the checker refuses a Working item with no evidence or test, a stale or missing evidence, and a path on somebody\'s computer', () => {
    const register = clone(loadRegister()), item = working(register);
    item.state = 'working'; item.built = { state: 'yes', basis: 'a test' };
    assert.match(validate(register).join('\n'), /owner's review of it is not recorded/);
    item.judged = { by: 'owner', on: '2027-01-01' };
    assert.match(validate(register).join('\n'), /Working with no evidence/);
    item.evidence = [{ file: 'tooling/status/check.mjs', text: 'export function validate', hash: '0000000000000000' }]; item.tests = ['project/tests/sbn/verification/status-register.test.mjs::the checker'];
    assert.match(validate(register).join('\n'), /changed since it was read/);
    item.evidence[0].hash = evidenceHash('tooling/status/check.mjs', 'export function validate');
    assert.deepEqual(validate(register), []);
    item.evidence[0].text = 'text that is not in the file';
    assert.match(validate(register).join('\n'), /no longer holds/);
    item.evidence[0].text = 'export function validate'; item.tests = ['project/tests/sbn/verification/status-register.test.mjs::' + ['no', 'such', 'test'].join(' ')];
    assert.match(validate(register).join('\n'), /does not exist/);
    item.tests = ['project/tests/sbn/verification/status-register.test.mjs::the checker']; item.note = 'see /home/someone/file';
    assert.match(validate(register).join('\n'), /path on somebody/);
});

test('an item cannot claim acceptance without saying who accepted it and when, or name a gate that does not exist', () => {
    const register = clone(loadRegister()), item = working(register);
    item.accepted = true;
    assert.match(validate(register).join('\n'), /accepted must be false/);
    item.accepted = false; item.gates = ['g-nothing'];
    assert.match(validate(register).join('\n'), /does not exist/);
});

test('the page prints the figures of the register and adds nothing up itself', () => {
    const html = report(), source = readFileSync('tooling/website/status_page.py', 'utf8');
    for (const r of summarise(loadRegister())) assert.ok(html.includes(`id="release-${r.release}"`), r.release);
    for (const m of loadRegister().settings.measures) assert.ok(html.includes(m.word), m.word);
    for (const id of ['measures', 'issues', 'translations']) assert.ok(html.includes(`id="${id}"`), id);
    for (const issue of loadRegister().issues) assert.ok(html.includes(issue.title), issue.title);
    assert.match(source, /figures\.mjs/);
    assert.match(html, /project owner declares that/);
    assert.ok(!/\/home\//.test(html), 'no path on a computer');
});

test('the report is part of the site: its own menu entry on every page, a menu between its pages, and the same figures on the home page', () => {
    const files = readdirSync('website/status').filter(f => f.endsWith('.html')), home = readFileSync('website/index.html', 'utf8'), summary = readFileSync('website/status/index.html', 'utf8');
    for (const area of loadRegister().areas) assert.ok(files.includes(['profiles', 'planned-types'].includes(area.id) ? 'diagram-types.html' : area.id + '.html'), area.id);
    for (const file of files) {
        const text = readFileSync('website/status/' + file, 'utf8'), menu = text.match(/<nav class="status-nav"[\s\S]*?<\/nav>/)[0];
        assert.equal((menu.match(/aria-current="page"/g) ?? []).length, 1, file);
        for (const other of files) assert.ok(menu.includes(`href="${other}"`), `${file} links to ${other}`);
        for (const [, target, anchor] of text.matchAll(/href="([a-z-]*\.html)?#([^"]+)"/g)) if (!target || files.includes(target)) assert.ok((target ? readFileSync('website/status/' + target, 'utf8') : text).includes(`id="${anchor}"`), `${file}: #${anchor}`);
    }
    for (const page of ['index.html', 'gallery/index.html', 'docs/index.html', 'guide/index.html', 'status/issues.html']) assert.match(readFileSync('website/' + page, 'utf8'), /<\/details><a class="nav-direct[^"]*" href="(\.\.\/)*status\/index\.html"/, page);
    for (const page of ['features', 'download', 'faq', 'adopt']) assert.match(readFileSync(`website/${page}/index.html`, 'utf8').split('<main')[1], /href="\.\.\/status\/index\.html"/, page);
    assert.match(home, /<a class="cta" href="status\/index\.html"/);
    const shown = [...home.match(/<section class="how-far"[\s\S]*?<\/section>/)[0].matchAll(/<dd>(\d+)%<\/dd>/g)].map(m => m[1]);
    const printed = [...summary.match(/<section id="measures">[\s\S]*?<\/section>/)[0].matchAll(/<td><strong>(\d+)%<\/strong><\/td>/g)].map(m => m[1]);
    assert.equal(shown.length, 5); assert.deepEqual(shown, printed);
});

test('the five measures are separate: building and testing never raise acceptance, and a gate passes only on a recorded result', () => {
    const register = clone(loadRegister()), before = figures(register).measures[0];
    assert.equal(before.accepted, register.areas.flatMap(a => a.items).filter(i => i.accepted && i.milestone === '1.0.0' && i.state === 'working').length);
    const item = { id: 'x', covers: ['a/code.mjs', 'project/tests/a.test.mjs', 'standard/a.md'], built: { state: 'yes' } }, files = ['a/code.mjs', 'project/tests/a.test.mjs', 'standard/a.md'];
    const ran = (passed, failed, skipped = 0) => ({ files: { 'project/tests/a.test.mjs': { passed, failed, skipped } }, commands: { 'g-unit': 'passed', 'g-wiki': 'failed' }, types: {} });
    assert.deepEqual(evidenceFor(item, files, ran(3, 0), true), { specified: true, built: 'yes', tests: 1, tested: 'yes' });
    assert.equal(evidenceFor(item, files, ran(3, 0), false).tested, 'stale', 'results for other sources count for nothing');
    for (const results of [ran(3, 1), ran(0, 0, 3), null, { files: {}, types: {} }]) assert.equal(evidenceFor(item, files, results, true).tested, 'no');
    assert.equal(evidenceFor({ ...item, built: { state: 'partly' } }, files, ran(3, 0), true).tested, 'no', 'a part that is not finished is not a tested requirement');
    assert.equal(gateResult({ id: 'g-unit' }, ran(1, 0), true), 'passed');
    assert.equal(gateResult({ id: 'g-unit' }, ran(1, 0), false), 'none');
    assert.equal(gateResult({ id: 'g-wiki' }, ran(1, 0), true), 'failed');
    assert.equal(gateResult({ id: 'g-other' }, ran(1, 0), true), 'none', 'a gate nothing proves has no result');
});

test('a run that stopped early, or whose count does not add up, is refused; a type step needs its own passing test', () => {
    const line = (file, name, result) => JSON.stringify({ file, name, result }) + '\n', end = tests => JSON.stringify({ summary: { tests } }) + '\n';
    assert.throws(() => readSuite(line('a', 'b', 'passed'), 'unit'), /did not finish/);
    assert.throws(() => readSuite(line('a', 'b', 'passed') + end(2), 'unit'), /counted 2/);
    const one = TYPE_TESTS.renders, two = TYPE_TESTS.edits, runs = { unit: line(one.file, one.name('x@1'), 'passed') + line(two.file, two.name('x@1'), 'skipped') + end(2), browser: end(0), website: end(0) };
    const results = collect(suite => runs[suite], {}, ['x@1', 'y@1'], 'abc');
    assert.deepEqual(results.types, { 'x@1': { renders: true, ruleChecked: false, edits: false, exportsSvg: false }, 'y@1': { renders: false, ruleChecked: false, edits: false, exportsSvg: false } });
    assert.deepEqual(results.suites.unit, { tests: 2, passed: 1, failed: 0, skipped: 1 });
});

test('everything that exists belongs to an item, and an issue is complete', () => {
    const lost = clone(loadRegister());
    for (const area of lost.areas) for (const item of area.items) if (item.covers) item.covers = item.covers.filter(g => !matcher(g)('project/tests/sbn/website/wiki.test.mjs'));
    assert.match(validate(lost).join('\n'), /wiki\.test\.mjs belongs to no item/);
    const wrong = clone(loadRegister()); wrong.issues[0].items = ['no-such-item']; wrong.issues[1].state = 'closed'; delete wrong.issues[1].closed;
    assert.match(validate(wrong).join('\n'), /names the item no-such-item/);
    assert.match(validate(wrong).join('\n'), /closed with the day and what closed it/);
});

test('each language is counted text by text against the English it was made from', () => {
    const all = translations();
    assert.equal(all.rows.length, 16);
    for (const r of all.rows) assert.equal(r.draft, true, r.locale);
    assert.ok(all.texts > 2000 && all.pages.translated > 10 && all.pages.englishOnly > 100);
});

test('the fingerprint of the tested sources leaves out the records the report itself writes', () => {
    const before = fingerprint(), results = loadResults();
    assert.match(before, /^[0-9a-f]{16}$/);
    if (results) for (const suite of Object.values(results.suites)) assert.equal(suite.tests, suite.passed + suite.failed + suite.skipped);
});

test('every adopted diagram profile is a line item, once, and the list is written from the schema', () => {
    const register = loadRegister(), area = register.areas.find(a => a.id === 'profiles'), ids = schemaProfiles();
    assert.ok(ids.length > 200, 'profiles in the schema: ' + ids.length);
    assert.deepEqual(area.items.map(i => i.profile), ids);
    assert.ok(area.items.every(i => i.facts.contract && i.facts.example), 'each has a contract page and a gallery example');
    const html = report();
    for (const id of ids) assert.ok(html.includes(`<code>${id}</code>`), `${id} is on the page`);
    assert.ok(!ids.includes('options'), 'a schema definition that is not a profile is not listed');
    const missing = clone(register); missing.areas.find(a => a.id === 'profiles').items.pop();
    assert.match(validate(missing).join('\n'), /out of step with the schema/);
});

test('every Frappe diagram names a real profile, and the four projects each have the five kinds the owner named', () => {
    const items = loadRegister().areas.find(a => a.id === 'examples').items.filter(i => i.id.startsWith('ex-') && i.profile), ids = new Set(schemaProfiles());
    for (const item of items) assert.ok(ids.has(item.profile), item.id);
    for (const project of ['erpnext', 'press', 'framework', 'hrms']) {
        const mine = items.filter(i => i.id.startsWith(`ex-${project}-`));
        for (const profile of ['timeline.gantt@1', 'git.history@1', 'chart.basic@1', 'timeline.basic@1']) assert.ok(mine.some(i => i.profile === profile && i.accepted), `${project} ${profile}`);
        assert.ok(mine.some(i => i.profile === 'erd.crowfoot@1' && i.accepted), `${project} has an ERD`);
    }
    assert.ok(slug('dfd.gane_sarson@1') === 'dfd-gane-sarson-1');
});

test('every supported type is in its gallery group, every planned type is in a group that exists or is planned, and the page lists the groups the way the checker does', () => {
    const register = loadRegister(), known = groups(), ids = new Set(known.map(g => g.id));
    const python = JSON.parse(execFileSync('python3', ['-c', "import sys,json; sys.path.insert(0,'tooling/website'); import status_page as s; print(json.dumps(s.groups()))"], { encoding: 'utf8' }));
    assert.deepEqual(python, known.map(g => g.status === 'gallery' ? { id: g.id, title: g.title, status: g.status } : { id: g.id, title: g.title, status: g.status, note: g.note }));
    assert.equal(known.filter(g => g.status === 'gallery').length, 15);
    assert.deepEqual(known.filter(g => g.status === 'planned').map(g => g.id), ['risk', 'science', 'control']);
    const planned = register.areas.find(a => a.id === 'planned-types').items;
    assert.ok(planned.length > 40 && planned.every(i => ids.has(i.group) && i.accepted && i.milestone === 'unscheduled'));
    const html = report();
    for (const item of planned) assert.ok(html.includes(item.label.replace(/&/g, '&amp;')), item.label);
    for (const g of known) assert.ok(html.includes(`id="group-${g.id}"`) || !register.areas.flatMap(a => a.items).some(i => i.group === g.id), g.id);
});

test('the owner\'s review of every adopted profile is recorded, goes stale when a definition changes, and new steps stay "not judged" until judged', () => {
    const items = loadRegister().areas.find(a => a.id === 'profiles').items;
    assert.ok(items.every(i => i.reviewed.by === 'owner' && i.reviewed.on === '2027-01-01' && i.steps.reviewed === true));
    const stale = buildProfiles(undefined, items.map(i => ({ ...i, reviewed: { ...i.reviewed, hash: '0000000000000000' } })));
    assert.ok(stale.items.every(i => i.steps.reviewed === 'stale'));
    assert.ok(items.every(i => i.steps.renders === null && i.steps.visualEditing === null && i.steps.released === false));
});

test('the catalogue says planned for a diagram type that is not supported yet and out of scope for a process, and the status report says where to look', () => {
    const contracts = JSON.parse(readFileSync('standard/codex/catalogue-contracts.json', 'utf8'));
    for (const id of ['C086', 'C095', 'C100', 'C101']) assert.match(contracts[id].use, /planned; see the current status report on the website/, id);
});

test('the gallery shows the groups of the register, and a type with no group or an empty group is refused', () => {
    assert.deepEqual(galleryProblems(), []);
    const register = fromRegister(), catalogue = JSON.parse(readFileSync('website/gallery/catalogue.json', 'utf8')), one = register.profiles[0];
    assert.deepEqual(catalogue.audiences, register.groups.gallery);
    for (const item of register.profiles) assert.equal(catalogue.profiles.find(p => p.id === item.profile)?.audience, item.group, item.profile);
    const moved = clone(register); moved.profiles[0].group = register.groups.gallery.find(g => g.id !== one.group).id;
    assert.equal(synchronise(catalogue, moved).profiles.find(p => p.id === one.profile).audience, moved.profiles[0].group, 'the gallery follows the register');
    const lost = clone(register); delete lost.profiles[0].group;
    assert.throws(() => synchronise(catalogue, lost), /\(none\)/);
    const early = clone(register); early.groups.gallery.push({ ...early.groups.planned[0], blurb: '', thumbs: [] });
    assert.throws(() => synchronise(catalogue, early), /has no diagram type/);
    const added = buildProfiles(undefined, loadRegister().areas.find(a => a.id === 'profiles').items.slice(1));
    assert.equal(added.items.find(i => i.profile === one.profile).group, undefined, 'a new type does not take its group from the gallery');
});

test('planned types and planned groups are on the status page and nowhere on the gallery', () => {
    const register = loadRegister(), planned = register.areas.find(a => a.id === 'planned-types').items, waiting = groups().filter(g => g.status === 'planned');
    const catalogue = JSON.parse(readFileSync('website/gallery/catalogue.json', 'utf8')), html = readFileSync('website/gallery/index.html', 'utf8'), script = readFileSync('website/assets/gallery.js', 'utf8');
    assert.equal(catalogue.planned, undefined);
    for (const item of planned) assert.ok(!catalogue.profiles.some(p => p.id === item.id), item.id);
    for (const group of waiting) { assert.ok(!catalogue.audiences.some(a => a.id === group.id), group.id); assert.ok(!html.includes(`audience-${group.id}"`), group.id); }
    for (const group of catalogue.audiences) assert.ok(catalogue.profiles.some(p => p.audience === group.id), group.id + ' has an implemented type');
    for (const text of [html.replace(/<(header|footer)\b[\s\S]*?<\/\1>/g, ''), script]) assert.doesNotMatch(text, /not built yet|groups are planned|status\/index\.html/i);
});
