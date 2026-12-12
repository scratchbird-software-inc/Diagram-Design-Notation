// Builds the DDN text of a timeline for tests and for the examples of website/examples/basics/132 to 134.
const quote = value => JSON.stringify(value);
const pad = n => '    '.repeat(n);
function emit(key, value, indent, lines) {
    if (value === undefined) return;
    if (Array.isArray(value)) { lines.push(pad(indent) + key); for (const item of value) emit('item', item, indent + 1, lines); }
    else if (value !== null && typeof value === 'object') { lines.push(pad(indent) + key); for (const [k, v] of Object.entries(value)) emit(k, v, indent + 1, lines); }
    else lines.push(pad(indent) + key + ' ' + (typeof value === 'string' ? quote(value) : String(value)));
}
/** rows: [{label, start, end?, ...}]; links: [[from, to, title]] with 1-based row numbers (a row number beyond the rows is an element that is not drawn); a row may carry its own `role`. */
export function timelineSource({ profile = 'timeline.basic@1', title = 'Timeline', rows, options = {}, calendar, links = [], hidden = 0, role = 'record' }) {
    const lines = ['version ddn-next-1', ''];
    [...rows, ...Array.from({ length: hidden }, (_, i) => ({ label: 'Hidden ' + (i + 1), start: '2026-01-01' }))].forEach((row, i) => {
        lines.push(`element ${quote('t' + (i + 1))} as ${quote(row.role ?? role)}`, '    with', `        id ${quote('t' + (i + 1))}`, `        title ${quote(row.label ?? row.name ?? 'Row ' + (i + 1))}`);
        const { role: _role, ...record } = row; emit('metadata', { x_record: record }, 2, lines); lines.push('');
    });
    links.forEach(([from, to, name], i) => {
        lines.push(`relation ${quote('d' + (i + 1))} as "depends"`, '    with', `        id ${quote('d' + (i + 1))}`, `        title ${quote(name ?? 'depends')}`, '        endpoints');
        for (const end of [from, to]) lines.push('            item', '                definition', `                    id ${quote('t' + end)}`);
        lines.push('');
    });
    const ids = [...rows.map((_, i) => 't' + (i + 1)), ...Array.from({ length: hidden }, (_, i) => 't' + (rows.length + i + 1)), ...links.map((_, i) => 'd' + (i + 1))];
    lines.push(`view "view" as ${quote(profile)}`, '    with', '        id "view"', `        title ${quote(title)}`, '        selection', '            include');
    for (const id of ids) lines.push('                item', `                    id ${quote(id)}`);
    emit('projection', { options: { records: rows.map((_, i) => ({ id: 't' + (i + 1) })), ...(links.length ? { dependencies: links.map((_, i) => ({ id: 'd' + (i + 1) })) } : {}), ...options } }, 2, lines);
    if (calendar) emit('calendar', calendar, 2, lines);
    lines.push('        background', '            color "#ffffff"', '');
    return lines.join('\n');
}
export const D = (label, start, end) => ({ label, start, ...(end === undefined ? {} : { end }) });
