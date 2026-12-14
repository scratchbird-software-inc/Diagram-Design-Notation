// Write (or check) the English source catalogues as JSON, one file per group, with sorted keys. Translators and the
// validator read these files; the TypeScript catalogues next to the code stay the authority. Usage:
//   node project/ddn/tooling/language-source.mjs [--check]
//   node project/ddn/tooling/language-source.mjs --stamp <locale>   record which English text a translation was made from
import {readFileSync, writeFileSync, existsSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve, join} from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const build = process.env.DDN_BUILD_ROOT ?? join(root, '.work/builds/ddn');
const directory = join(root, 'project/ddn/assets/languages/en');
export const groups = {
    viewer: ['viewer/src/messages-en.js', 'viewerMessages'],
    ui: ['viewer/src/messages-ui-en.js', 'uiMessages'],
    shell: ['standalone/src/messages-en.js', 'shellMessages'],
    diagnostics: ['standalone/src/messages-diagnostics-en.js', 'diagnosticMessages'],
    designer: ['designer/src/messages-en.js', 'designerMessages'],
    'designer-parts': ['designer/src/messages-parts-en.js', 'designerPartMessages'],
    'designer-grid': ['designer/src/messages-grid-en.js', 'gridPanelMessages'],
    'viewer-toggle': ['viewer/src/messages-toggle-en.js', 'toggleMessages'],
};
export async function sourceCatalogues() {
    const result = {};
    for (const [group, [file, name]] of Object.entries(groups)) {
        const module = await import(pathToFileURL(join(build, 'ddn/packages', file)).href);
        result[group] = Object.fromEntries(Object.entries(module[name]).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
    }
    // The website's and the converter page's texts are written by hand (their pages are generated from them), not by code; the page text
    // (content) is collected from the generated pages by tooling/website/build-content.py.
    for (const group of ['website', 'converter', 'content']) if (existsSync(join(directory, group + '.json'))) result[group] = JSON.parse(readFileSync(join(directory, group + '.json'), 'utf8'));
    return result;
}
const text = value => JSON.stringify(value, null, 1) + '\n';
/** A short fingerprint of an English text, recorded beside each translated key so a later change to the English is noticed. */
export const fingerprint = text => createHash('sha1').update(text).digest('hex').slice(0, 8);
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes('--stamp')) {
    const locale = process.argv[process.argv.indexOf('--stamp') + 1], folder = join(root, 'project/ddn/assets/languages', locale), english = {}, stamp = {};
    for (const file of readdirSync(directory).filter(name => name.endsWith('.json'))) Object.assign(english, JSON.parse(readFileSync(join(directory, file), 'utf8')));
    for (const file of readdirSync(folder).filter(name => name.endsWith('.json') && !name.startsWith('_')).sort())
        for (const key of Object.keys(JSON.parse(readFileSync(join(folder, file), 'utf8')))) { const source = english[key] ?? english[key.split('#')[0] + '#other']; if (source !== undefined) stamp[key] = fingerprint(source); }
    writeFileSync(join(folder, '_source.json'), JSON.stringify(Object.fromEntries(Object.entries(stamp).sort(([a], [b]) => a < b ? -1 : 1)), null, 1) + '\n');
    console.log(locale + ': stamped ' + Object.keys(stamp).length + ' keys');
} else if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const catalogues = await sourceCatalogues(), check = process.argv.includes('--check'), stale = [];
    for (const [group, messages] of Object.entries(catalogues)) {
        const path = join(directory, group + '.json');
        if (check) { if (!existsSync(path) || readFileSync(path, 'utf8') !== text(messages)) stale.push(group); }
        else writeFileSync(path, text(messages));
    }
    if (check) { if (stale.length) { console.error('Out of date: ' + stale.join(', ') + '. Run: node project/ddn/tooling/language-source.mjs'); process.exit(1); } console.log('English source catalogues are current.'); }
    else console.log(Object.entries(catalogues).map(([g, m]) => g + ' ' + Object.keys(m).length).join(', '));
}
