// The status register: it is valid, its figures are the same in the checker and on the page, and the checker refuses a record that lies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { loadRegister, validate, summarise, evidenceHash } from '../../../../tooling/status/check.mjs';
import { schemaProfiles, slug } from '../../../../tooling/status/profiles.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const working = register => register.areas[0].items[0];

test('the register in the repository is valid', () => {
    assert.deepEqual(validate(), []);
});

test('the three releases and the patch line are all there, and every gate belongs to one of them', () => {
    const register = loadRegister();
    assert.deepEqual(register.settings.milestones.map(m => m.id), ['1.0.0', '1.1.0', '1.2.0']);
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
    item.state = 'working';
    assert.match(validate(register).join('\n'), /Working with no evidence/);
    item.evidence = [{ file: 'tooling/status/check.mjs', text: 'export function summarise', hash: '0000000000000000' }]; item.tests = ['project/tests/sbn/verification/status-register.test.mjs::the checker'];
    assert.match(validate(register).join('\n'), /changed since it was read/);
    item.evidence[0].hash = evidenceHash('tooling/status/check.mjs', 'export function summarise');
    assert.deepEqual(validate(register), []);
    item.evidence[0].text = 'text that is not in the file';
    assert.match(validate(register).join('\n'), /no longer holds/);
    item.evidence[0].text = 'export function summarise'; item.tests = ['project/tests/sbn/verification/status-register.test.mjs::' + ['no', 'such', 'test'].join(' ')];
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

test('the page shows the same figures as the checker', () => {
    const python = JSON.parse(execFileSync('python3', ['-c', "import sys,json; sys.path.insert(0,'tooling/website'); import status_page as s; print(json.dumps(s.summarise(*s.load())))"], { encoding: 'utf8' }));
    assert.deepEqual(python, summarise());
    const html = readFileSync('website/status/index.html', 'utf8');
    for (const r of summarise()) assert.ok(html.includes(`id="release-${r.release}"`), r.release);
    assert.match(html, /project owner declares that/);
    assert.ok(!/\/home\//.test(html), 'no path on a computer');
});

test('every adopted diagram profile is a line item, once, and the list is written from the schema', () => {
    const register = loadRegister(), area = register.areas.find(a => a.id === 'profiles'), ids = schemaProfiles();
    assert.ok(ids.length > 200, 'profiles in the schema: ' + ids.length);
    assert.deepEqual(area.items.map(i => i.profile), ids);
    assert.ok(area.items.every(i => i.facts.contract && i.facts.example), 'each has a contract page and a gallery example');
    const html = readFileSync('website/status/index.html', 'utf8');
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
