// What the documents say about the project: counts come from the lists that own them, and every package says which licence applies.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { ON_PURPOSE, documents, inventory, read } from '../../../../tooling/status/counts.mjs';

const ROOT = resolve(import.meta.dirname, '../../../..'), text = path => readFileSync(resolve(ROOT, path), 'utf8');
const counts = inventory();

test('every count in the documents is the count of the list that owns it', () => {
    for (const [id, c] of Object.entries(counts)) assert.ok(c.value > 0, `${id} is empty`);
    assert.deepEqual(documents().flatMap(f => read(f, text(f), counts).problems), []);
    for (const p of ON_PURPOSE) assert.ok(text(p.file).includes(p.text), `${p.file} no longer has "${p.text}"; take it off the list`);
});

test('an old count, a typed count and an unknown count are each refused, and an old count is corrected', () => {
    const old = read('a.md', 'All <!--count:profiles-->224<!--/count--> profiles', counts);
    assert.equal(old.problems.length, 1); assert.equal(old.fresh, `All <!--count:profiles-->${counts.profiles.value}<!--/count--> profiles`);
    for (const line of ['all 224 bounded profiles', 'reads ten formats', 'all 221 profiles', 'the seven converters', '289 entries and 601 views', '(2895 cases)']) assert.equal(read('a.md', line, counts).problems.length, 1, line);
    assert.equal(read('a.md', '<!--count:nothing-->1<!--/count-->', counts).problems.length, 1);
    const passed = ON_PURPOSE[0]; // The words that quote an old count are passed over; an old count beside them is not.
    assert.deepEqual(read(passed.file, passed.text, counts).problems, []);
    assert.equal(read(passed.file, `${passed.text} The maintained suites cover all 221 bounded profiles`, counts).problems.length, 1);
    assert.deepEqual(read('a.md', 'The eight profiles of this chapter', counts).problems, []);
});

test('the converters the page lists are the formats the converter pack reads', () => {
    const list = /^CONVERTERS = \[([\s\S]*?)^\]/m.exec(text('tooling/website/build-content.py'))[1];
    assert.equal(list.split('\n').filter(l => /^\s*\(/.test(l)).length, counts['formats.read'].value);
});

test('the coverage page has one row for every diagram type, and each row leads to a page that exists', () => {
    const rows = [...text('docs/SBN/PROFILE-COVERAGE.md').matchAll(/^\| `([^`]+@\d+)` \|.*\]\(([^)]+)\) \|$/gm)];
    assert.deepEqual(rows.map(r => r[1]).sort(), Object.keys(JSON.parse(text('standard/codex/profile-contracts.json'))).sort());
    for (const [, id, link] of rows) assert.ok(existsSync(resolve(ROOT, 'docs/SBN', link)), `${id}: ${link}`);
    assert.equal(read('docs/SBN/PROFILE-COVERAGE.md', text('docs/SBN/PROFILE-COVERAGE.md').replace(/^\| `doc\.howto@1`.*\n/m, ''), counts).problems.length, 1);
});

test('the stability table gives the versions the project really has, and stands in the standard', () => {
    const { words, parts } = JSON.parse(text('standard/stability.json')), version = Object.fromEntries(parts.map(p => [p.id, p.version]));
    for (const p of parts) { assert.ok(words.some(w => w.word === p.state), `${p.id}: ${p.state} is not explained`); assert.ok(existsSync(resolve(ROOT, 'standard', p.path)), p.path); }
    assert.match(text('standard/README.md'), /<!--stability-->\n\| Part/);
    assert.ok(text('standard/language/09-language-reference.md').includes(`\`version ${version.notes}\``) && text('standard/language/09-language-reference.md').includes(`\`version ${version.animation}\``));
    assert.ok(text('standard/language/09-language-reference.md').includes(version.language)); assert.equal(version.codex, version.language);
    assert.equal(version.conformance, JSON.parse(text('standard/conformance/cases.json')).format);
    assert.ok(text('standard/utilities/contracts/core.d.ts').includes(`api: '${version.api}'`));
    for (const name of readdirSync(resolve(ROOT, 'project/sbn/packages'))) assert.equal(JSON.parse(text(`project/sbn/packages/${name}/package.json`)).version, version.libraries, name);
    // A part called a draft says so in its own first lines, and the other way round.
    const top = p => text(`standard/${p.path}`).slice(0, 900);
    for (const p of parts.filter(p => p.path.endsWith('.md'))) {
        if (p.state === 'Draft for review') assert.match(top(p), /owner's review/, p.id);
        if (p.state === 'Baseline' && /draft/i.test(top(p).split('\n')[0])) assert.match(top(p), /the language is the baseline of SBN/, p.id);
    }
});

test('every package states both licences at the top of its README', () => {
    const block = text('tooling/status/package-licence.md').trim(), home = 'project/sbn/packages';
    for (const name of readdirSync(resolve(ROOT, home))) {
        const readme = `${home}/${name}/README.md`;
        assert.ok(existsSync(resolve(ROOT, readme)), `${name} has no README`);
        const start = text(readme).indexOf(block);
        assert.ok(start >= 0 && start < 200, `${readme} does not start with the text of tooling/status/package-licence.md`);
        assert.equal(JSON.parse(text(`${home}/${name}/package.json`)).license, 'GPL-2.0-or-later', name);
    }
});
