#!/usr/bin/env node
// Run the real verifier on a few small flowchart files and record what it says, so the website's Features page quotes real output.
// Writes tooling/website/content/review-a-validation.json. Needs the built packages (bash tooling/run.sh build:sbn).
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifySource} from './verify-sbn.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
const head = 'view "Orders" as flow.documented@2\n';
const cases = [
    {id: 'valid', label: 'A good file', note: 'Start, a step and an end, joined in order. The verifier finds nothing wrong.', source: head + '    element "A" as flow.start : "Start"\n    element "B" as flow.process : "Take order"\n    element "C" as flow.end : "Done"\n    connect "A" to "B" as flow.next\n    connect "B" to "C" as flow.next\n'},
    {id: 'relation', label: 'A connection this type does not have', note: 'A flowchart has flow.next for its arrows. A class-diagram association is not one of its connections.', source: head + '    element "A" as flow.start : "Start"\n    element "B" as flow.process : "Take order"\n    connect "A" to "B" as uml.association\n'},
    {id: 'role', label: 'A thing this type does not have', note: 'A class is not a flowchart shape, so it is refused, and so is the arrow that ends on it.', source: head + '    element "A" as flow.start : "Start"\n    element "B" as uml.class : "Customer"\n    connect "A" to "B" as flow.next\n'},
    {id: 'self', label: 'A step that points at itself', note: 'In a flowchart an arrow may not loop back to the same start, and a start has no arrow coming in.', source: head + '    element "A" as flow.start : "Start"\n    connect "A" to "A" as flow.next\n'},
    {id: 'missing', label: 'A name that is not defined', note: 'The arrow ends on Z, which the view never declares.', source: head + '    element "A" as flow.start : "Start"\n    connect "A" to "Z" as flow.next\n'},
];
for (const c of cases) {
    const r = await verifySource(c.source);
    c.output = `orders.sbnd: ${r.ok ? 'valid' : 'NOT valid'} (${r.stage})` + (r.diagnostics ?? []).map(d => `\n  ${d.severity} ${d.code}: ${d.message}`).join('');
    c.ok = r.ok;
}
// The home page's broken kanban file with its one wrong value put right: what the verifier says about the fixed file.
const broken = readFileSync(join(root, 'tooling/website/content/home-broken.sbnd'), 'utf8');
if (!broken.includes('wip "three"')) throw new Error('home-broken.sbnd no longer has the wrong value this script fixes');
const fixed = await verifySource(broken.replace('wip "three"', 'wip 3'));
const kanbanFixed = `home-fixed.sbnd: ${fixed.ok ? 'valid' : 'NOT valid'} (${fixed.stage})` + (fixed.diagnostics ?? []).map(d => `\n  ${d.severity} ${d.code}: ${d.message}`).join('');
writeFileSync(join(root, 'tooling/website/content/review-a-validation.json'), JSON.stringify({note: 'Recorded from the real verifier by tooling/website/build-review-a-validation.mjs; do not edit.', kanbanFixed, cases}, null, 1) + '\n');
console.log('recorded ' + cases.length + ' cases');
