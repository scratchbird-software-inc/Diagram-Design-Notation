// Make a whole language from the English, or fill in single texts. Hindi (hi) and Punjabi (pa) may also be seeded with the English text and filled in by translators. This tool keeps that honest.
//
//   node project/sbn/tooling/language-fill.mjs seed <locale>...                 copy English into a new language folder and write its untranslated list
//   node project/sbn/tooling/language-fill.mjs list [<locale>]                  count the keys still to translate, by file
//   node project/sbn/tooling/language-fill.mjs work <locale> <out-dir> [size]   write work-NN.json chunks ({"file.json:key": "English"}, at most 250 keys each)
//   node project/sbn/tooling/language-fill.mjs apply <locale> <done.json>...    merge done-NN.json ({"file.json:key": "translation"}) into the language files
//   node project/sbn/tooling/language-fill.mjs whole <locale> <dir>              every English text of every file, in numbered chunks, to make a language from nothing
//   node project/sbn/tooling/language-fill.mjs test <locale> <dir>               check the done-NN.json files in that folder without writing anything
//   node project/sbn/tooling/language-fill.mjs replace <locale> <dir>            remove the language's old texts and write the new ones, with the English each was made from
//   node project/sbn/tooling/language-fill.mjs check [<locale>]                 run the same checks on what is in the files now (exit 1 on a problem)
//
// The list of keys still to translate is untranslated-seed.json beside the language folders. A translator's job is done when it is empty.
// `apply` refuses a whole file when any entry breaks a rule (placeholders, markup, <code>, protected terms, closing …, script, still English).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = resolve(fileURLToPath(new URL('../../..', import.meta.url)));
export const assets = join(root, 'project/sbn/assets/languages');
export const seedPath = join(assets, 'untranslated-seed.json');
export const samePath = join(assets, 'same-as-english.json');
/** The languages this tool manages, with the script their text must be written in. */
export const SCRIPTS = { hi: /\p{Script=Devanagari}/u, pa: /\p{Script=Gurmukhi}/u };
/** Terms that stay as written in every language (the list language-catalogues.test.mjs holds every language to) and names that are never translated. */
export const PROTECTED = ['SBN', 'SBNN', 'SBNA', 'Mermaid', 'SVG', 'PNG', 'JSON', 'CSS', 'ScratchBird Software Inc.', 'ScratchWeaver', 'GPL-2.0-or-later', 'scratchbird.ca'];
/** Names of formats, products and fonts that carry no translatable words (used only to decide that a value has nothing to translate). */
const NAMES = ['ScratchBird', 'SBStudio', 'ScratchWeaver', 'PlantUML', 'Mermaid', 'draw.io', 'diagrams.net', 'GraphML', 'Graphviz', 'BPMN', 'Structurizr', 'GitHub', 'Inter', 'JetBrains Mono', 'Source Serif 4', 'Source Serif', 'Caveat', 'Tabler', 'Iconoir', 'SVG', 'PNG', 'PDF', 'HTML', 'JSON', 'CSS', 'URL', 'UTF-8', 'DOT', 'GPL-2.0-or-later', 'MIT', 'OFL', 'SBNN', 'SBNA', 'SBN'];
const GROUP_FILES = () => readdirSync(join(assets, 'en')).filter(name => name.endsWith('.json') && !name.startsWith('_')).sort();
const base = key => key.split('#')[0];
const slots = text => [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = text => (text.match(/<\/?[a-z][^>]*>/gi) || []).map(tag => tag.replace(/\s+/g, ' ').toLowerCase());
const codes = text => text.match(/<code>.*?<\/code>/g) || [];
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 1) + '\n');

/** What has no words to translate once placeholders, markup, code, addresses and fixed names are removed. */
export function hasNothingToTranslate(text) {
    let rest = text.replace(/<code>.*?<\/code>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\{\w+\}/g, ' ').replace(/https?:\/\/\S+|[\w.-]+@[\w.-]+\.\w+|\b[\w-]+\.(?:html|json|sbn|svg|png|js|css|md)\b/g, ' ');
    for (const name of [...NAMES, ...PROTECTED].sort((a, b) => b.length - a.length)) rest = rest.split(name).join(' ');
    return !/\p{L}/u.test(rest);
}
export const readGroup = (locale, file) => readJson(join(assets, locale, file));
export const groupFiles = GROUP_FILES;
export function sameAllowed(locale) { return new Set(existsSync(samePath) ? readJson(samePath)[locale] ?? [] : []); }
export function readSeed() { return existsSync(seedPath) ? readJson(seedPath) : { format: 'sbn-untranslated-seed-1' }; }
export function seededKeys(locale) { const seed = readSeed()[locale] ?? {}; return new Set(Object.entries(seed).flatMap(([file, keys]) => keys.map(key => file + ':' + key))); }

/** The problems with one translated value, as short texts; an empty list means the value is acceptable. `english` is the English text of the same key. */
export function problemsWith(locale, key, english, value, { allowSame = false, general } = {}) {
    const found = [];
    if (typeof value !== 'string' || value.trim() === '') return ['empty'];
    if (value !== value.trim()) found.push('stray spaces at the ends');
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) found.push('control character');
    if (!key.includes('#') && slots(value) !== slots(english)) found.push(`placeholders differ (English has {${slots(english).split(',').join('} {')}})`);
    if (key.includes('#')) { /* "one" also covers 0 in some languages, so a counted text may use what the general English form uses */ const allowed = new Set(`${slots(english)},${slots(general ?? '')}`.split(',').filter(Boolean)); if (!slots(value).split(',').filter(Boolean).every(name => allowed.has(name))) found.push('uses a placeholder English does not have'); }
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
    const seedFile = readSeed(); seedFile[locale] = list; seedFile.note = 'Keys of hi and pa whose value is still the English seed. A translator removes a key by translating it (node project/sbn/tooling/language-fill.mjs apply). The list must be empty before the languages are reviewed; see indic-languages.test.mjs.';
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
            const found = problemsWith(locale, key, english[file][key], value, { allowSame: allow.has(id), general: english[file][key.split('#')[0] + '#other'] });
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
            const found = problemsWith(locale, key, messages[key], own[key], { allowSame: allow.has(id), general: messages[key.split('#')[0] + '#other'] });
            if (found.length) errors.push(`${id}: ${found.join('; ')}`);
        }
        for (const key of Object.keys(own)) if (!(key in messages)) errors.push(`${file}:${key}: not an English key`);
    }
    return errors;
}

/** The letters a language is written in, where a value without any of them cannot be a translation. */
const LETTERS = { ...SCRIPTS, ru: /\p{Script=Cyrillic}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, ko: /\p{Script=Hangul}/u, 'zh-Hans': /\p{Script=Han}/u, 'zh-Hant': /\p{Script=Han}/u };
/** Every text a language needs: {id: {english, source}}. A counted text has one entry for each plural form of the language. */
export function wholeLanguage(locale) {
    const forms = new Intl.PluralRules(locale).resolvedOptions().pluralCategories, order = ['zero', 'one', 'two', 'few', 'many', 'other'].filter(form => forms.includes(form)), all = {};
    for (const [file, messages] of Object.entries(englishGroups())) for (const [key, text] of Object.entries(messages)) {
        if (!key.includes('#')) { all[`${file}:${key}`] = { english: text, source: text }; continue; }
        if (!key.endsWith('#other')) continue;
        for (const form of order) { const own = messages[`${base(key)}#${form}`]; all[`${file}:${base(key)}#${form}`] = { english: own ?? text, source: own ?? text, general: text }; }
    }
    return all;
}
/** Read the done files of a folder and say everything that is wrong with them. Nothing is written. `same.json` lists the texts that are rightly the same in both languages. */
export function readWhole(locale, folder) {
    const all = wholeLanguage(locale), values = {}, errors = [], same = new Set(existsSync(join(folder, 'same.json')) ? readJson(join(folder, 'same.json')) : []);
    for (const name of readdirSync(folder).filter(name => /^done-\d+\.json$/.test(name)).sort()) {
        let done; try { done = readJson(join(folder, name)); } catch (error) { errors.push(`${name}: ${error.message}`); continue; }
        for (const [id, value] of Object.entries(done)) if (!(id in all)) errors.push(`${id}: not a text of the English source (${name})`); else if (id in values) errors.push(`${id}: written twice (${name})`); else values[id] = value;
    }
    for (const id of Object.keys(all)) if (!(id in values)) errors.push(`${id}: missing`);
    for (const [id, value] of Object.entries(values)) {
        const key = id.slice(id.indexOf(':') + 1), { english, general } = all[id], found = problemsWith(locale, key, general ?? english, value, { allowSame: true });
        if (typeof value === 'string' && !hasNothingToTranslate(english)) {
            if (value === english && !same.has(id)) found.push('the same as the English; translate it, or list it in same.json when the word really is the same');
            if (LETTERS[locale] && !LETTERS[locale].test(value) && !same.has(id)) found.push('not in the script of the language');
            if (/#(many|other)$/.test(key) && slots(value) !== slots(general)) found.push('leaves out a placeholder');
        }
        if (found.length) errors.push(`${id}: ${found.join('; ')}`);
    }
    for (const id of same) if (values[id] !== undefined && values[id] !== all[id]?.english && !(LETTERS[locale] && !LETTERS[locale].test(values[id]))) errors.push(`${id}: listed in same.json and not the same`);
    const glossary = existsSync(join(folder, 'glossary.json')) ? readJson(join(folder, 'glossary.json')) : {}, terms = Object.keys(readJson(join(assets, 'glossary-terms.json')).terms);
    for (const term of terms) if (!glossary[term]?.trim?.()) errors.push(`glossary.json: no word for "${term}"`);
    for (const term of Object.keys(glossary)) if (!terms.includes(term)) errors.push(`glossary.json: "${term}" is not one of the terms`);
    return { all, values, errors, same: [...same].sort(), glossary: Object.fromEntries(terms.map(term => [term, glossary[term]])) };
}
/** Put a whole new language in place of the old one. Refused when anything is missing or wrong, so a language is never partly new. */
export function replaceWhole(locale, folder) {
    const { all, values, errors, same, glossary } = readWhole(locale, folder);
    if (errors.length) return errors;
    const own = join(assets, locale), files = {}, stamps = {};
    for (const id of Object.keys(all)) { const at = id.indexOf(':'), key = id.slice(at + 1); (files[id.slice(0, at)] ??= {})[key] = values[id]; stamps[key] = createHash('sha1').update(all[id].source).digest('hex').slice(0, 8); }
    mkdirSync(own, { recursive: true });
    for (const name of readdirSync(own)) if (name.endsWith('.json')) rmSync(join(own, name));
    for (const [file, messages] of Object.entries(files)) writeJson(join(own, file), messages);
    writeJson(join(own, '_glossary.json'), glossary);
    writeJson(join(own, '_source.json'), Object.fromEntries(Object.entries(stamps).sort(([a], [b]) => a < b ? -1 : 1)));
    const list = readJson(samePath); list[locale] = same;
    writeJson(samePath, Object.fromEntries(Object.entries(list).sort(([a], [b]) => (a === 'format' ? -1 : b === 'format' ? 1 : a === 'note' ? -1 : b === 'note' ? 1 : a < b ? -1 : 1))));
    return [];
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
    } else if (command === 'whole') {
        const [locale, out] = args, entries = Object.entries(wholeLanguage(locale)).map(([id, { english }]) => [id, english]), parts = [];
        // Chunks of about 9,000 letters, so a translator sees neighbouring texts together and each file stays a comfortable size.
        for (const entry of entries) { let last = parts.at(-1); if (!last || last.size + entry[1].length > 9000 || last.entries.length >= 260) parts.push(last = { size: 0, entries: [] }); last.size += entry[1].length + 20; last.entries.push(entry); }
        mkdirSync(out, { recursive: true });
        parts.forEach((part, i) => writeJson(join(out, `work-${String(i + 1).padStart(2, '0')}.json`), Object.fromEntries(part.entries)));
        console.log(`${locale}: ${entries.length} texts in ${parts.length} files`);
    } else if (command === 'test' || command === 'replace') {
        const [locale, folder] = args, errors = command === 'test' ? readWhole(locale, folder).errors : replaceWhole(locale, folder), missing = errors.filter(error => error.endsWith(': missing'));
        console.log(`${locale}: ${errors.length} problems${command === 'replace' && !errors.length ? ', replaced' : ''}`);
        for (const error of errors.filter(error => !error.endsWith(': missing')).slice(0, 60)) console.log('  ' + error);
        if (missing.length) console.log(`  ${missing.length} texts are missing, for example ${missing.slice(0, 5).join(', ')}`);
        process.exitCode = errors.length ? 1 : 0;
    } else if (command === 'check') {
        let bad = 0;
        for (const locale of locales.length ? locales : Object.keys(SCRIPTS)) { const errors = check(locale); bad += errors.length; console.log(`${locale}: ${errors.length} problems`); for (const error of errors.slice(0, 40)) console.log('  ' + error); }
        process.exitCode = bad ? 1 : 0;
    } else { console.error('usage: language-fill.mjs seed|list|work|apply|whole|test|replace|check ...'); process.exitCode = 2; }
}
