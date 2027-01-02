// Everything the status page counts, worked out in one place. tooling/website/status_page.py prints what this says and adds nothing up itself.
//   node tooling/status/figures.mjs            print the five measures and the state of the translations
//   node tooling/status/figures.mjs --json     print everything as JSON, for the page
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TYPE_TESTS, fingerprint, loadResults } from './collect.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
export const isTest = file => /^project\/tests\/.+\.(test|browser)\.mjs$/.test(file);
const isSpecification = file => /^(standard|docs)\//.test(file);

/** Every file of the repository, committed or new. */
export const repositoryFiles = (root = ROOT) => execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(file => file && existsSync(join(root, file))).sort();
/** `*` is anything inside one folder name, `**` is any depth, `{a,b}` is either. */
export function matcher(glob) {
    const source = glob.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\{([^}]*)\}/g, (_, list) => '(?:' + list.split(',').join('|') + ')').replace(/\*\*/g, '\0').replace(/\*/g, '[^/]*').replace(/\0/g, '.*');
    const pattern = new RegExp(`^${source}$`);
    return file => pattern.test(file);
}
export const coveredBy = (item, files) => { const tests = (item.covers ?? []).map(matcher); return files.filter(file => tests.some(test => test(file))); };

/** What must belong to an item: whatever holds rules, code, tests, documents or pages. A test that names a diagram type belongs to that type. */
export function accountable(files, types, root = ROOT) {
    return files.filter(file => {
        if (isTest(file)) { const text = readFileSync(join(root, file), 'utf8'); return !types.some(id => text.includes(id)); }
        return /^(standard|docs)\/.+\.(md|json|ebnf)$/.test(file) && !/^standard\/conformance\/(sbn|scenes)\//.test(file)
            || /^project\/sbn\/packages\/[^/]+\/package\.json$/.test(file)
            || /^(website\/[^/]+\/index\.html|website\/index\.html|tooling\/[^/]+\/[^/]+\.(mjs|py|sh)|examples\/.+|\.github\/workflows\/.+)$/.test(file);
    });
}

const fingerprintText = text => createHash('sha1').update(text).digest('hex').slice(0, 8);
/** The state of every translated text. Each was made from one English text, whose fingerprint is kept beside it: a change to the English shows here by itself. */
export function translations(root = ROOT) {
    const folder = join(root, 'project/sbn/assets/languages'), groups = readdirSync(join(folder, 'en')).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort();
    const english = Object.fromEntries(groups.map(g => [g, readJson(join(folder, 'en', g))])), plural = key => key.split('#')[0];
    const rows = readJson(join(folder, 'manifest.json')).languages.filter(l => l.locale !== 'en').map(({ locale, name, draft }) => {
        const stampPath = join(folder, locale, '_source.json'), stamps = existsSync(stampPath) ? readJson(stampPath) : {};
        const row = { locale, name, draft: draft === true, current: 0, older: [], unrecorded: [], missing: [], deprecated: [] };
        for (const group of groups) {
            const path = join(folder, locale, group), mine = existsSync(path) ? readJson(path) : {}, source = english[group], bases = new Set(Object.keys(source).map(plural));
            for (const key of Object.keys(source)) if (!(key in mine) && !(key.includes('#') && Object.keys(mine).some(k => plural(k) === plural(key)))) row.missing.push(`${group}: ${key}`);
            for (const key of Object.keys(mine)) {
                const text = source[key] ?? (key.includes('#') && bases.has(plural(key)) ? source[plural(key) + '#other'] : undefined);
                if (text === undefined) row.deprecated.push(`${group}: ${key}`);
                else if (!(key in stamps)) row.unrecorded.push(`${group}: ${key}`);
                else if (stamps[key] !== fingerprintText(text)) row.older.push(`${group}: ${key}`);
                else row.current++;
            }
        }
        return row;
    });
    const pages = repositoryFiles(root).filter(f => /^website\/.+\.html$/.test(f) && !f.startsWith('website/download/')), translated = pages.filter(f => readFileSync(join(root, f), 'utf8').includes('data-sbn-i18n-html'));
    return { texts: Object.values(english).reduce((n, g) => n + Object.keys(g).length, 0), rows, pages: { translated: translated.length, englishOnly: pages.length - translated.length } };
}
export const translationsComplete = t => t.rows.every(r => !r.older.length && !r.unrecorded.length && !r.missing.length && !r.deprecated.length);

/** The figures by release. Only accepted items count. Only Working counts as accepted work. Proposals are counted apart. */
export function summarise({ settings, gates, areas }) {
    const weights = Object.fromEntries(settings.complexity.map(c => [c.id, c.weight])), all = areas.flatMap(a => a.items.map(i => ({ ...i, area: a.id })));
    return [...settings.milestones.map(m => m.id), 'patch'].map(id => {
        const items = all.filter(i => i.milestone === id), accepted = items.filter(i => i.accepted), total = accepted.reduce((n, i) => n + weights[i.complexity], 0);
        const done = accepted.filter(i => i.state === 'working').reduce((n, i) => n + weights[i.complexity], 0);
        const count = state => accepted.filter(i => i.state === state).length, mine = gates.filter(g => g.milestone === id);
        return {
            release: id, accepted: accepted.length, proposed: items.length - accepted.length, working: count('working'), partly: count('partly'), missing: count('missing'), unjudged: count('unjudged'),
            weight: total, done, percent: total ? Math.round(100 * done / total) : 0,
            gates: mine.length, gatesAccepted: mine.filter(g => g.accepted).length, gatesBlocking: mine.filter(g => g.blocking).length
        };
    });
}

/** What the evidence says about one item. `tested` needs all of it built, a test, and every linked test passed in a run recorded for these sources. */
export function evidenceFor(item, files, results, fresh) {
    const mine = coveredBy(item, files), suites = mine.filter(isTest), type = item.profile && item.id.startsWith('profile-');
    const built = type ? (item.facts.example ? 'yes' : 'no') : item.built?.state ?? 'no';
    const specified = type ? item.facts.contract : mine.some(isSpecification) || (item.defined ?? []).length > 0;
    const passed = type ? Object.keys(TYPE_TESTS).every(step => results?.types[item.profile]?.[step] === true)
        : suites.length > 0 && suites.every(file => results?.files[file]?.passed > 0 && results.files[file].failed === 0);
    return { specified, built, tests: type ? Object.keys(TYPE_TESTS).length : suites.length, tested: built === 'yes' && passed ? (fresh ? 'yes' : 'stale') : 'no' };
}

/** A gate has passed only when what it names was run on these sources and passed. Anything else is "no result". */
export function gateResult(gate, results, fresh, languages) {
    if (!results || !fresh) return 'none';
    if (gate.id in results.commands) return results.commands[gate.id] === 'passed' ? 'passed' : 'failed';
    if (!gate.proof?.length) return 'none';
    if (gate.id === 'g-translations' && !translationsComplete(languages)) return 'failed';
    const ran = gate.proof.map(file => results.files[file]);
    return ran.some(r => r?.failed) ? 'failed' : ran.every(r => r?.passed > 0) ? 'passed' : 'none';
}

export function figures(register, root = ROOT) {
    const files = repositoryFiles(root), results = loadResults(root), fresh = !!results && results.sources === fingerprint(root), languages = translations(root);
    const evidence = Object.fromEntries(register.areas.flatMap(a => a.items).map(item => [item.id, evidenceFor(item, files, results, fresh)]));
    const gates = Object.fromEntries(register.gates.map(g => [g.id, gateResult(g, results, fresh, languages)]));
    const order = register.settings.milestones.map(m => m.id), rows = summarise(register);
    const measures = rows.map(row => {
        const items = register.areas.flatMap(a => a.items).filter(i => i.accepted && i.milestone === row.release), count = test => items.filter(i => test(evidence[i.id])).length;
        // Gates add up: a release must pass its own and those of every earlier release.
        const mandatory = register.gates.filter(g => g.blocking && (row.release === 'patch' ? g.milestone === 'patch' : order.indexOf(g.milestone) >= 0 && order.indexOf(g.milestone) <= order.indexOf(row.release)));
        return {
            release: row.release, requirements: items.length, specified: count(e => e.specified), implemented: count(e => e.built === 'yes'), partly: count(e => e.built === 'partly'),
            tested: count(e => e.tested === 'yes'), accepted: row.working, acceptedPercent: row.percent,
            gates: mandatory.length, gatesPassed: mandatory.filter(g => gates[g.id] === 'passed').length, gatesFailed: mandatory.filter(g => gates[g.id] === 'failed').length
        };
    });
    return { rows, measures, evidence, gates, languages, results: results && { fresh, suites: results.suites }, types: fresh ? results.types : {} };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    // Loaded late and without waiting at the top level: check.mjs imports this file.
    import('./check.mjs').then(({ loadRegister }) => {
    const all = figures(loadRegister());
    if (process.argv.includes('--json')) process.stdout.write(JSON.stringify(all));
    else {
        for (const m of all.measures.filter(m => m.requirements)) console.log(`${m.release.padEnd(12)} requirements ${m.requirements}: defined ${m.specified}, built ${m.implemented} (and ${m.partly} partly), tested ${m.tested}, accepted ${m.accepted} (${m.acceptedPercent}% by weight); mandatory gates passed ${m.gatesPassed} of ${m.gates}`);
        console.log(`test results: ${!all.results ? 'none recorded' : all.results.fresh ? 'recorded for these sources' : 'out of date'}`);
        for (const r of all.languages.rows) console.log(`${r.locale.padEnd(8)} current ${r.current}, from older English ${r.older.length}, no record ${r.unrecorded.length}, missing ${r.missing.length}, deprecated ${r.deprecated.length}${r.draft ? ', draft' : ''}`);
    }
    });
}
