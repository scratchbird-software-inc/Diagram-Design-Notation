#!/usr/bin/env node
// Run the real verifier on the small broken file shown on the home page and record what it says, so the page quotes real output.
// Writes tooling/website/content/home-diagnostic.json. A test (home-diagnostic.test.mjs) runs this again and compares, so the page cannot go stale.
import {readFileSync, writeFileSync} from 'node:fs';
import {join, basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifySource} from './verify-sbn.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
const file = join(root, 'tooling/website/content/home-broken.sbnd');
export async function diagnoseHomeExample() {
    const text = readFileSync(file, 'utf8');
    const result = await verifySource(text);
    if (result.ok || !result.diagnostics?.length) throw new Error('The home page example is supposed to be broken, but the verifier accepted it');
    const d = result.diagnostics[0], offset = d.source.start, before = text.slice(0, offset).split('\n');
    const line = before.length, column = before.at(-1).length + 1;
    const cli = `${basename(file)}: NOT valid at ${result.stage}\n` + result.diagnostics.map(x => `  ${x.severity} ${x.code}: ${x.message}`).join('\n');
    return {cli, stage: result.stage, severity: d.severity, code: d.code, message: d.message, line, column, lines: text.split('\n').slice(line - 1, line + 2).map((content, index) => ({number: line + index, content})), count: result.diagnostics.length};
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    const found = await diagnoseHomeExample();
    writeFileSync(join(root, 'tooling/website/content/home-diagnostic.json'), JSON.stringify(found, null, 1) + '\n');
    console.log(`Verifier diagnostic for the home page: ${found.code} at line ${found.line}`);
}
