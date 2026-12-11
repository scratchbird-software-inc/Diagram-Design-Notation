// Builds the DDN text of a matrix for tests and for the examples of website/examples/basics/129 to 131.
const quote = value => JSON.stringify(value);
const pad = n => '    '.repeat(n);
function emit(key, value, indent, lines) {
    if (value === undefined) return;
    if (Array.isArray(value)) { lines.push(pad(indent) + key); for (const item of value) emit('item', item, indent + 1, lines); }
    else if (value !== null && typeof value === 'object') { lines.push(pad(indent) + key); for (const [k, v] of Object.entries(value)) emit(k, v, indent + 1, lines); }
    else lines.push(pad(indent) + key + ' ' + (typeof value === 'string' ? quote(value) : String(value)));
}
export const ROLES = { raci: ['analysis.task', 'analysis.role', 'analysis.assignment'], crud: ['analysis.task', 'entity', 'analysis.access'], storymap: ['activity', 'object', 'assoc'] };
const AXES = { bcg: ['growth', 'share'], ansoff: ['market', 'product'], tows: ['internal', 'external'] };
/** cells: [row, column, metadata, title, 'reversed'?]; levels: [[row levels], [column levels]] for the strategy matrices. */
export function matrixSource({ kind, title = 'Matrix', rows, columns, cells, options = {}, levels, extra = [] }) {
    const [rowRole, colRole, relRole] = ROLES[kind] ?? ['record', 'record', 'assoc'];
    const lines = ['version ddn-next-1', ''];
    const element = (id, role, text, metadata) => { lines.push(`element ${quote(id)} as ${quote(role)}`, '    with', `        id ${quote(id)}`, `        title ${quote(text)}`); if (metadata) emit('metadata', metadata, 2, lines); lines.push(''); };
    rows.forEach((t, i) => element('row' + (i + 1), rowRole, t, AXES[kind] && { x_category: { axis: AXES[kind][0], level: levels?.[0]?.[i] } }));
    columns.forEach((t, i) => element('col' + (i + 1), colRole, t, AXES[kind] && { x_category: { axis: AXES[kind][1], level: levels?.[1]?.[i] } }));
    for (const [id, text] of extra) element(id, 'record', text);
    cells.forEach(([r, c, metadata, name, how], i) => {
        const ends = how === 'reversed' ? ['col' + (c + 1), 'row' + (r + 1)] : how === 'outside' ? ['row' + (r + 1), 'outside'] : ['row' + (r + 1), 'col' + (c + 1)];
        lines.push(`relation ${quote('cell' + (i + 1))} as ${quote(relRole)}`, '    with', `        id ${quote('cell' + (i + 1))}`, `        title ${quote(name ?? 'cell ' + (i + 1))}`, '        endpoints');
        for (const end of ends) lines.push('            item', '                definition', `                    id ${quote(end)}`);
        emit('metadata', metadata, 2, lines); lines.push('');
    });
    const ids = [...rows.map((_, i) => 'row' + (i + 1)), ...columns.map((_, i) => 'col' + (i + 1)), ...extra.map(([id]) => id), ...cells.map((_, i) => 'cell' + (i + 1))];
    lines.push(`view "view" as ${quote(`matrix.${kind}@1`)}`, '    with', '        id "view"', `        title ${quote(title)}`, '        selection', '            include');
    for (const id of ids) lines.push('                item', `                    id ${quote(id)}`);
    const item = id => ({ id });
    emit('projection', { options: { rows: rows.map((_, i) => item('row' + (i + 1))), columns: columns.map((_, i) => item('col' + (i + 1))), relation: relRole, ...options } }, 2, lines);
    lines.push('        background', '            color "#ffffff"', '');
    return lines.join('\n');
}
export const code = c => ({ x_assignment: { code: c } });
export const val = v => ({ x_record: { value: v } });
