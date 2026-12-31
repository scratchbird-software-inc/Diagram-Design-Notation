#!/usr/bin/env node
// Check a .sbnd file the way the AI reference tests do: the text must parse, and the verifier must find it valid at the
// semantic level. Usage: node tooling/website/verify-sbn.mjs FILE.sbnd [--review]   (exit code 1 when it is not valid)
// Files the source includes or reads (icons) are not supplied; "resource" diagnostics about those are listed but not counted.
import {readFileSync} from 'node:fs';
import {join, basename} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), built = join(root, '.work/builds/sbn/sbn/packages');
const {decodeSources} = await import(pathToFileURL(join(built, 'language/src/index.js')));
const {createVerifier} = await import(pathToFileURL(join(built, 'verifier/src/index.js')));
const {createCompleteRuntimeOptions} = await import(pathToFileURL(join(built, 'runtime/src/index.js')));
export async function verifySource(text, level = 'semantic') {
    const input = {entry: 'main.sbnd', files: [{id: 'main.sbnd', text: text.endsWith('\n') ? text : text + '\n', revision: '1', encoding: 'utf-8', writable: true}]};
    const decoded = decodeSources(input);
    if (!decoded.syntaxValid) return {ok: false, stage: 'syntax', diagnostics: decoded.diagnostics};
    const verifier = createVerifier(createCompleteRuntimeOptions());
    try {
        const result = await verifier.verifySources(input, {scope: {kind: 'workarea'}, purpose: 'design', level});
        const diagnostics = result.diagnostics.filter(d => d.severity === 'error');
        return {ok: result.outcome === 'valid', stage: level, outcome: result.outcome, diagnostics: result.diagnostics};
    } finally { verifier.destroy(); }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const file = process.argv[2];
    if (!file) { console.error('Usage: node tooling/website/verify-sbn.mjs FILE.sbnd [--review]'); process.exit(2); }
    const result = await verifySource(readFileSync(file, 'utf8'), process.argv.includes('--review') ? 'review' : 'semantic');
    console.log(result.ok ? `${basename(file)}: valid (${result.stage})` : `${basename(file)}: NOT valid at ${result.stage}${result.outcome ? ' (' + result.outcome + ')' : ''}`);
    for (const d of result.diagnostics ?? []) console.log(`  ${d.severity} ${d.code}: ${d.message}`);
    process.exit(result.ok ? 0 : 1);
}
