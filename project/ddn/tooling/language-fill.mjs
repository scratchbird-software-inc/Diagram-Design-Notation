// Hindi (hi) and Punjabi (pa) are seeded with the English text and filled in by translators. This tool keeps that honest.
//
//   node project/ddn/tooling/language-fill.mjs seed <locale>...                 copy English into a new language folder and write its untranslated list
//   node project/ddn/tooling/language-fill.mjs list [<locale>]                  count the keys still to translate, by file
//   node project/ddn/tooling/language-fill.mjs work <locale> <out-dir> [size]   write work-NN.json chunks ({"file.json:key": "English"}, at most 250 keys each)
//   node project/ddn/tooling/language-fill.mjs apply <locale> <done.json>...    merge done-NN.json ({"file.json:key": "translation"}) into the language files
//   node project/ddn/tooling/language-fill.mjs check [<locale>]                 run the same checks on what is in the files now (exit 1 on a problem)
//
// The list of keys still to translate is untranslated-seed.json beside the language folders. A translator's job is done when it is empty.
// `apply` refuses a whole file when any entry breaks a rule (placeholders, markup, <code>, protected terms, closing …, script, still English).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
export const assets = join(root, 'project/ddn/assets/languages');
export const seedPath = join(assets, 'untranslated-seed.json');
export const samePath = join(assets, 'same-as-english.json');
/** The languages this tool manages, with the script their text must be written in. */
export const SCRIPTS = { hi: /\p{Script=Devanagari}/u, pa: /\p{Script=Gurmukhi}/u };
/** Terms that stay as written in every language (the list language-catalogues.test.mjs holds every language to) and names that are never translated. */
export const PROTECTED = ['DDN', 'DDNN', 'DDNA', 'Mermaid', 'SVG', 'PNG', 'JSON', 'CSS', 'ScratchBird Software Inc.', 'ScratchWeaver', 'GPL-2.0-or-later', 'scratchbird.ca'];
/** Names of formats, products and fonts that carry no translatable words (used only to decide that a value has nothing to translate). */
const NAMES = ['ScratchBird', 'ScratchRobin', 'ScratchWeaver', 'PlantUML', 'Mermaid', 'draw.io', 'diagrams.net', 'GraphML', 'Graphviz', 'BPMN', 'Structurizr', 'GitHub', 'Inter', 'JetBrains Mono', 'Source Serif 4', 'Source Serif', 'Caveat', 'Tabler', 'Iconoir', 'SVG', 'PNG', 'PDF', 'HTML', 'JSON', 'CSS', 'URL', 'UTF-8', 'DOT', 'GPL-2.0-or-later', 'MIT', 'OFL', 'DDNN', 'DDNA', 'DDN'];
const GROUP_FILES = () => readdirSync(join(assets, 'en')).filter(name => name.endsWith('.json') && !name.startsWith('_')).sort();
const base = key => key.split('#')[0];
const slots = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = text => (text.match(/<\/?[a-z][^>]*>/gi) || []).map(tag => tag.replace(/\s+/g, ' ').toLowerCase());
const codes = text => text.match(/<code>.*?<\/code>/g) || [];
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 1) + '\n');

/** What has no words to translate once placeholders, markup, code, addresses and fixed names are removed. */
export function hasNothingToTranslate(text) {
    let rest = text.replace(/<code>.*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\{\w+\}/g, ' ').replace(/https?:\/\/\S+|[\w.-]+@[\w.-]+\.\w+|\b[\w-]+\.(?:html|json|ddn|svg|png|js|css|md)\b/g, ' ');
    for (const name of [...NAMES, ...PROTECTED].sort((a, b) => b.length - a.length)) rest = rest.split(name).join(' ');
    return !/\p{L}/u.test(rest);
}
export const readGroup = (locale, file) => readJson(join(assets, locale, file));
export const groupFiles = GROUP_FILES;
export function sameAllowed(locale) { return new Set(existsSync(samePath) ? readJson(samePath)[locale] ?? [] : []); }
export function readSeed() { return existsSync(seedPath) ? readJson(seedPath) : { format: 'ddn-untranslated-seed-1' }; }
export function seededKeys(locale) { const seed = readSeed()[locale] ?? {}; return new Set(Object.entries(seed).flatMap(([file, keys]) => keys.map(key => file + ':' + key))); }

/** The problems with one translated value, as short texts; an empty list means the value is acceptable. `english` is the English text of the same key. */
export function problemsWith(locale, key, english, value, { allowSame = false } = {}) {
    const found = [];
    if (typeof value !== 'string' || value.trim() === '') return ['empty'];
    if (value !== value.trim()) found.push('stray spaces at the ends');
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) found.push('control character');
    if (!key.includes('#') && slots(value) !== slots(english)) found.push(`placeholders differ (English has {${slots(english).split(',').join('} {')}})`);
    if (key.includes('#')) { const allowed = new Set(slots(english).split(',').filter(Boolean)); if (!slots(value).split(',').filter(Boolean).every(name => allowed.has(name))) found.push('uses a placeholder English does not have'); }
    const markup = key.startsWith('c.') || /<[a-z]/i.test(english);
    if (markup) {
        if (JSON.stringify(tags(value)) !== JSON.stringify(tags(english))) found.push('markup differs from English (same tags, same order)');
        if (JSON.stringify(codes(value)) !== JSON.stringify(codes(english))) found.push('<code> must stay exactly as written');
        if (/<script|on\w+=/i.test(value)) found.push('no scripts');
    }
    if (english.endsWith('…') && !value.endsWith('…')) found.push('keep the closing …');
    for (const term of PROTECTED) if (english.includes(term) && !value.includes(term)) found.push(`keep "${term}" as written`);
    const exempt = hasNothingToTranslate(english);
    if (!exempt && !allowSame && value === english) found.push('still the English text');
    if (!exempt && !allowSame && SCRIPTS[locale] && !SCRIPTS[locale].test(value)) found.push(`no ${locale === 'hi' ? 'Devanagari' : 'Gurmukhi'} letters`);
    return found;
}

/** The English catalogue as {file: {key: text}} in file order. */
export function englishGroups() { return Object.fromEntries(GROUP_FILES().map(file => [file, readGroup('en', file)])); }

/** Copy the English group files into a language folder (keys and order as English, values English) and list what needs translating. */
export function seed(locale) {
    const folder = join(assets, locale);
    mkdirSync(folder, { recursive: true });
    const list = {};
    for (const [file, messages] of Object.entries(englishGroups())) {
        writeJson(join(folder, file), messages);
        const pending = Object.entries(messages).filter(([, text]) => !hasNothingToTranslate(text)).map(([key]) => key);
        if (pending.length) list[file] = pending;
    }
    const seedFile = readSeed(); seedFile[locale] = list; seedFile.note = 'Keys of hi and pa whose value is still the English seed. A translator removes a key by translating it (node project/ddn/tooling/language-fill.mjs apply). The list must be empty before the languages are reviewed; see indic-languages.test.mjs.';
    writeJson(seedPath, Object.fromEntries(Object.entries(seedFile).sort(([a], [b]) => (a === 'format' ? -1 : b === 'format' ? 1 : a < b ? -1 : 1))));
    return Object.values(list).reduce((n, keys) => n + keys.length, 0);
}
export function pending(locale) {
    const out = [];
    for (const [file, keys] of Object.entries(readSeed()[locale] ?? {})) for (const key of keys) out.push(file + ':' + key);
    return out;
}
export function counts(locale) {
    return Object.fromEntries(Object.entries(readSeed()[locale] ?? {}).map(([file, keys]) => [file, keys.length]));
}
/** Chunks of at most `size` keys, in file order. Each is {"file.json:key": "English text"}. */
export function chunks(locale, size = 250) {
    const english = englishGroups(), ids = pending(locale), out = [];
    for (let i = 0; i < ids.length; i += size) out.push(Object.fromEntries(ids.slice(i, i + size).map(id => { const [file, ...rest] = id.split(':'); return [id, english[file][rest.join(':')]]; })));
    return out;
}
/** Merge done files into the language folder. Returns {applied, errors}; nothing is written for a file that has an error. */
export function apply(locale, doneFiles) {
    const english = englishGroups(), allow = sameAllowed(locale), result = { applied: 0, errors: {} };
    for (const doneFile of doneFiles) {
        const done = readJson(doneFile), seedFile = readSeed(), errors = [];
        const edits = {};
        for (const [id, value] of Object.entries(done)) {
            const at = id.indexOf(':'), file = id.slice(0, at), key = id.slice(at + 1);
            if (!(file in english) || !(key in english[file])) { errors.push(`${id}: not a key of the English source`); continue; }
            if (!(seedFile[locale]?.[file] ?? []).includes(key)) { errors.push(`${id}: not on the untranslated list (already done, or nothing to translate)`); continue; }
            const found = problemsWith(locale, key, english[file][key], value, { allowSame: allow.has(id) });
            if (found.length) errors.push(`${id}: ${found.join('; ')}`); else (edits[file] ??= {})[key] = value;
        }
        if (errors.length) { result.errors[doneFile] = errors; continue; }
        for (const [file, changes] of Object.entries(edits)) {
            const path = join(assets, locale, file), current = readJson(path);
            for (const [key, value] of Object.entries(changes)) current[key] = value; // an existing key keeps its place
            writeJson(path, current);
            seedFile[locale][file] = seedFile[locale][file].filter(key => !(key in changes));
            if (!seedFile[locale][file].length) delete seedFile[locale][file];
            result.applied += Object.keys(changes).length;
        }
        writeJson(seedPath, seedFile);
    }
    return result;
}
/** Check what is in the language files now. A key on the seed list must still be English; every other key must pass the rules. */
export function check(locale) {
    const english = englishGroups(), seeded = seededKeys(locale), allow = sameAllowed(locale), errors = [];
    for (const [file, messages] of Object.entries(english)) {
        const own = readGroup(locale, file);
        for (const key of Object.keys(messages)) {
            const id = file + ':' + key;
            if (!(key in own)) { errors.push(`${id}: missing`); continue; }
            if (seeded.has(id)) { if (own[key] !== messages[key]) errors.push(`${id}: translated but still on the untranslated list`); continue; }
            const found = problemsWith(locale, key, messages[key], own[key], { allowSame: allow.has(id) });
            if (found.length) errors.push(`${id}: ${found.join('; ')}`);
        }
        for (const key of Object.keys(own)) if (!(key in messages)) errors.push(`${file}:${key}: not an English key`);
    }
    return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [command, ...args] = process.argv.slice(2);
    const locales = args.filter(arg => arg in SCRIPTS);
    if (command === 'seed') for (const locale of locales) console.log(`${locale}: seeded, ${seed(locale)} keys to translate`);
    else if (command === 'list') for (const locale of locales.length ? locales : Object.keys(SCRIPTS)) { const c = counts(locale); console.log(locale + ': ' + Object.values(c).reduce((a, b) => a + b, 0) + ' keys to translate ' + JSON.stringify(c)); }
    else if (command === 'work') {
        const [locale, out, size] = args; mkdirSync(out, { recursive: true });
        const all = chunks(locale, Number(size) || 250);
        all.forEach((chunk, i) => writeJson(join(out, `work-${String(i + 1).padStart(2, '0')}.json`), chunk));
        console.log(`${locale}: ${all.length} chunks, ${all.reduce((n, c) => n + Object.keys(c).length, 0)} keys in ${out}`);
    } else if (command === 'apply') {
        const [locale, ...files] = args, result = apply(locale, files);
        console.log(`${locale}: applied ${result.applied} keys`);
        for (const [file, errors] of Object.entries(result.errors)) { console.error(`REFUSED ${file}: ${errors.length} problems`); for (const error of errors) console.error('  ' + error); }
        process.exitCode = Object.keys(result.errors).length ? 1 : 0;
    } else if (command === 'check') {
        let bad = 0;
        for (const locale of locales.length ? locales : Object.keys(SCRIPTS)) { const errors = check(locale); bad += errors.length; console.log(`${locale}: ${errors.length} problems`); for (const error of errors.slice(0, 40)) console.log('  ' + error); }
        process.exitCode = bad ? 1 : 0;
    } else { console.error('usage: language-fill.mjs seed|list|work|apply|check ...'); process.exitCode = 2; }
}
