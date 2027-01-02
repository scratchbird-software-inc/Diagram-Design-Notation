// The counts the documents state (diagram types, gallery examples, conformance cases, converter formats ...), each read from the list that owns it.
//   node tooling/status/counts.mjs            print the counts and where each comes from
//   node tooling/status/counts.mjs --write    write them into the documents
//   node tooling/status/counts.mjs --check    fail when a document states an old count, or states one without a marker
// In a document a count stands between two comments, which a reader does not see:  <!--count:profiles-->249<!--/count-->
// Three longer texts are kept the same way: <!--stability--> (the table made from standard/stability.json), <!--coverage--> (the row of every
// diagram type in docs/SBN/PROFILE-COVERAGE.md, made from standard/codex/profile-contracts.json) and <!--licence--> (tooling/status/package-licence.md).
// :word writes a small number as a word (count:formats.read:word gives "eleven").
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** Every count, with the file that owns it. */
export function inventory(root = ROOT) {
    const json = path => JSON.parse(readFileSync(join(root, path), 'utf8')), out = {};
    const put = (source, values) => { for (const [id, value] of Object.entries(values)) out[id] = { value, source }; };
    const routing = json('standard/utilities/contracts/profile-routing.json').profiles, native = routing.filter(p => p.native_distribution).length;
    put('standard/codex/profile-contracts.json', { profiles: Object.keys(json('standard/codex/profile-contracts.json')).length });
    put('standard/utilities/contracts/profile-routing.json', { 'profiles.native': native, 'profiles.optional': routing.length - native });
    const shards = 'project/sbn/packages/profiles/src/shards';
    put(shards, { packs: readdirSync(join(root, shards)).filter(f => /^data-.*\.ts$/.test(f)).length });
    const roles = json('standard/codex/role-contracts.json'), kind = k => Object.values(roles).filter(r => r.category === k).length;
    put('standard/codex/role-contracts.json', { 'roles.element': kind('element'), 'roles.relation': kind('relation') });
    put('standard/codex/core-contracts.json', { core: Object.keys(json('standard/codex/core-contracts.json')).length });
    put('standard/codex/relation-contracts.json', { relations: Object.keys(json('standard/codex/relation-contracts.json')).length });
    put('standard/codex/catalogue-contracts.json', { catalogue: Object.keys(json('standard/codex/catalogue-contracts.json')).length });
    put('standard/conformance/cases.json', { cases: json('standard/conformance/cases.json').cases.length });
    put('standard/conformance/widths.json', { widths: Object.keys(json('standard/conformance/widths.json').widths).length });
    const gallery = json('website/gallery/catalogue.json');
    put('website/gallery/catalogue.json', { 'gallery.examples': gallery.corpus.length, 'gallery.views': gallery.corpus.reduce((n, e) => n + e.views.length, 0), 'gallery.groups': gallery.audiences.length });
    put('project/sbn/assets/languages/manifest.json', { languages: json('project/sbn/assets/languages/manifest.json').languages.length });
    // The converter pack registers a from... function for each format it reads and a to... function for each it writes.
    const pack = 'project/sbn/packages/convert/src/pack-entry.ts', handed = readFileSync(join(root, pack), 'utf8').match(/SBN_REGISTER_CONVERTER\?\.\(\{([^}]*)\}\)/)[1].split(',').map(s => s.trim());
    put(pack, { 'formats.read': handed.filter(n => /^from[A-Z]/.test(n)).length, 'formats.write': handed.filter(n => /^to[A-Z]/.test(n)).length });
    const shell = 'project/sbn/packages/standalone/src/converter-pack.ts';
    put(shell, { 'formats.global': readFileSync(join(root, shell), 'utf8').match(/export const converters = \{([^}]*)\}/)[1].split(',').filter(s => s.trim()).length });
    return out;
}

/** Documents that record the past (their counts were true on their date and stay as written), and the glossary, which project/sbn/packages/profiles/tools/generate.py writes. */
const DATED = [/^standard\/codex\/GLOSSARY\.md$/, /^CHANGELOG\.md$/, /^docs\/MIGRATION\.md$/, /^docs\/SBN\/IMPLEMENTATION-DECISIONS\.md$/, /^standard\/codex\/(RECONCILIATION|CATALOGUE)\.md$/, /^project\/sbn\/assets\/languages\//, /^standard\/conformance\/index\.md$/];
/** Words in current documents that state an old or a different count on purpose. Only these words are passed over, not the line they stand in. */
export const ON_PURPOSE = [
    { file: 'docs/SBN/IMPLEMENTATION.md', text: '"232 example entries and 544 views, preserving all 164 converted original files and 466 views"', why: 'quotes what an earlier version said' },
    { file: 'docs/SBN/IMPLEMENTATION.md', text: '**166 examples and 474 views** across the existing', why: 'a dated record of October 2026' },
    { file: 'docs/SBN/IMPLEMENTATION.md', text: '151 profiles. The new [symbol examples]', why: 'a dated record of October 2026' },
    { file: 'docs/SBN/IMPLEMENTATION.md', text: '466 views across all 151 profiles and seven variation', why: 'a dated record of October 2026' },
    { file: 'standard/language/README.md', text: 'the 151 profiles, 375 element roles and 185 relation roles there were when the audit was made', why: 'says what one audit covered' },
    { file: 'standard/language/01-default-profiles.md', text: 'all 151 profiles there were when this was written', why: 'says what the chapter started from' },
    { file: 'standard/codex/CONTRACT.md', text: 'the 153 element roles of the Chen', why: 'counts some of the roles' },
];
const MARK = /<!--count:([a-z.]+)(:word)?-->([\s\S]*?)<!--\/count-->/g;
const NUMBER = `(?:\\d[\\d,]*|${WORDS.slice(2).join('|')})`;
// What a count of ours looks like: a number, perhaps an adjective, and the thing counted.
const STATED = new RegExp(`(?<![\\w@.,#/-])${NUMBER}\\**\\s+(?:(?:adopted|bounded|exact|retained|selected|optional|native|supported|public|full|input|example|gallery|conformance|catalogue)\\s+){0,3}(?:profiles?\\s+(?:contracts|scenes|descriptors)|profiles|diagram types|example entries|gallery entries|entries and [\\d,]+ views|examples and [\\d,]+ views|cases, each|cases\\)|cases:|formats\\b|converters\\b|(?:retained )?element roles|(?:retained )?connector roles|relation roles|optional profile packs)`, 'gi');

let made;
/** The texts kept between marks, each made from the file that owns it. Made once: the contracts are a large file. */
export function blocks() {
    return made ??= makeBlocks(ROOT);
}
function makeBlocks(root) {
    const { words, parts } = JSON.parse(readFileSync(join(root, 'standard/stability.json'), 'utf8'));
    const table = ['| Part | Version | State | What to know |', '| --- | --- | --- | --- |', ...parts.map(p => `| [${p.part}](${p.path}) | ${/^[\w.-]+$/.test(p.version) ? `\`${p.version}\`` : p.version} | **${p.state}** | ${p.note} |`), '', ...words.map(w => `- **${w.word}:** ${w.meaning}`)];
    const contracts = JSON.parse(readFileSync(join(root, 'standard/codex/profile-contracts.json'), 'utf8'));
    const rows = ['| Profile | Projection | Primary roles | Relation roles | Bounded contract |', '| --- | --- | ---: | ---: | --- |', ...Object.values(contracts).map(c => `| \`${c.id}\` | ${c.projection} | ${c.primary_palette.length} | ${c.relation_roles.length} | [Scope and exclusions](../../website/reference/profiles/${c.id.replace(/[^A-Za-z0-9]+/g, '-')}.html) |`)];
    return { coverage: { source: 'standard/codex/profile-contracts.json', text: `\n${rows.join('\n')}\n` }, stability: { source: 'standard/stability.json', text: `\n${table.join('\n')}\n` }, licence: { source: 'tooling/status/package-licence.md', text: readFileSync(join(root, 'tooling/status/package-licence.md'), 'utf8').match(/<!--licence-->([\s\S]*)<!--\/licence-->/)[1] } };
}
const BLOCK = /<!--(stability|coverage|licence)-->([\s\S]*?)<!--\/\1-->/g;

export function documents(root = ROOT) {
    return execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '--', '*.md'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(f => f && existsSync(join(root, f)) && !DATED.some(d => d.test(f)));
}
const show = (count, word, old) => word ? (/^[A-Z]/.test(old) ? w => w[0].toUpperCase() + w.slice(1) : w => w)(WORDS[count] ?? String(count)) : /,/.test(old) ? count.toLocaleString('en-US') : String(count);

/** One document with today's counts, and what is wrong with it as it stands. */
export function read(file, text, counts, kept = blocks()) {
    const problems = [];
    const fresh = text.replace(BLOCK, (whole, id, old) => {
        if (old === kept[id].text) return whole;
        problems.push(`${file}: its ${id} text is not that of ${kept[id].source}`);
        return `<!--${id}-->${kept[id].text}<!--/${id}-->`;
    }).replace(MARK, (whole, id, word, old) => {
        if (!counts[id]) { problems.push(`${file}: there is no count named ${id}`); return whole; }
        const now = show(counts[id].value, word, old);
        if (now !== old) problems.push(`${file}: says ${old} where ${counts[id].source} gives ${now} (${id})`);
        return `<!--count:${id}${word ?? ''}-->${now}<!--/count-->`;
    });
    const fenced = new Set(); let inside = false;
    text.split('\n').forEach((line, n) => { if (/^\s*```/.test(line)) inside = !inside; if (inside) fenced.add(n); });
    text.split('\n').forEach((line, n) => {
        if (fenced.has(n)) return;
        // A small number of profiles or cases is a part of them ("the eight profiles of this chapter"), not a count of all.
        const part = m => /(?:profiles|cases[,:)]?(?: each)?)$/i.test(m) && !/native|optional/i.test(m) && (Number(m.match(/^\d+/)?.[0] ?? 0) < 100);
        for (const m of ON_PURPOSE.filter(p => p.file === file).reduce((rest, p) => rest.replace(p.text, '·'), line).replace(MARK, '·').matchAll(STATED)) if (!part(m[0])) problems.push(`${file}:${n + 1}: "${m[0]}" is typed by hand; mark it with <!--count:...--> (see tooling/status/counts.mjs)`);
    });
    return { fresh, problems };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const counts = inventory(), mode = process.argv[2];
    if (mode === '--json') console.log(JSON.stringify(Object.fromEntries(Object.entries(counts).map(([id, c]) => [id, c.value]))));
    else if (mode !== '--write' && mode !== '--check') for (const [id, c] of Object.entries(counts)) console.log(`${id.padEnd(20)} ${String(c.value).padStart(6)}   ${c.source}`);
    else {
        const problems = [];
        for (const file of documents()) {
            const text = readFileSync(join(ROOT, file), 'utf8'), first = read(file, text, counts);
            if (mode === '--write' && first.fresh !== text) { writeFileSync(join(ROOT, file), first.fresh); problems.push(...read(file, first.fresh, counts).problems); } else problems.push(...first.problems);
        }
        if (problems.length) { console.error(problems.join('\n') + `\n${problems.length} problems with the counts in the documents. Run node tooling/status/counts.mjs --write for the old ones.`); process.exit(1); }
        console.log(`counts: ok (${documents().length} documents, ${Object.keys(counts).length} counts)`);
    }
}
