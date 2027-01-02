// A reporter for Node's test runner: one JSON line for each test that finished, so a run can be recorded in the status register.
// tooling/workspace/run.mjs adds it beside the normal reporter; tooling/status/collect.mjs reads what it writes.
import { relative } from 'node:path';

export default async function* record(source) {
    const open = new Map();
    for await (const { type, data } of source) {
        if (type === 'test:start') { const names = open.get(data.file) ?? []; names.length = data.nesting; names[data.nesting] = data.name; open.set(data.file, names); }
        // The last line says how many tests the whole run counted, so a run that stopped early cannot pass for a finished one.
        if (type === 'test:summary' && !data.file) yield JSON.stringify({ summary: data.counts, success: data.success }) + '\n';
        if (type !== 'test:pass' && type !== 'test:fail') continue;
        if (!data.file || data.details?.type === 'suite') continue;
        const parents = (open.get(data.file) ?? []).slice(0, data.nesting), skipped = data.skip !== undefined || data.todo !== undefined;
        yield JSON.stringify({ file: relative(process.cwd(), data.file).replaceAll('\\', '/'), name: [...parents, data.name].join(' > '), result: skipped ? 'skipped' : type === 'test:pass' ? 'passed' : 'failed' }) + '\n';
    }
}
