// Builds the DDN text of a panel view for tests and for the examples of website/examples/basics/140 to 143.
const quote = value => JSON.stringify(value);
const pad = n => '    '.repeat(n);
function emit(key, value, indent, lines) {
    if (value === undefined) return;
    if (Array.isArray(value)) { lines.push(pad(indent) + key); for (const item of value) emit('item', item, indent + 1, lines); }
    else if (value !== null && typeof value === 'object') { lines.push(pad(indent) + key); for (const [k, v] of Object.entries(value)) emit(k, v, indent + 1, lines); }
    else lines.push(pad(indent) + key + ' ' + (typeof value === 'string' ? quote(value) : String(value)));
}
/**
 * list: [{key, title, heading?, row?, column?, rowspan?, colspan?, condition?, view?, items: [{title, text?, shared?, sets?, record?}]}]
 * child: {profile, title, projection} is a second view that a panel with `view: true` embeds; more: [{id, title, record}] extra record elements.
 */
export function panelSource({ profile = 'panels.basic@1', title = 'Panels', list = [], options = {}, child, more = [], role = 'note' }) {
    const lines = ['version ddn-next-1', ''], inclusion = [], seen = new Set();
    const element = (id, text, metadata, content, kind = role) => { lines.push(`element ${quote(id)} as ${quote(kind)}`, '    with', `        id ${quote(id)}`, `        title ${quote(text)}`); if (content) emit('content', content, 2, lines); if (metadata) emit('metadata', metadata, 2, lines); lines.push(''); };
    list.forEach((p, i) => {
        const items = (p.items ?? []).map((it, j) => ({ ...it, id: it.shared ? 's_' + it.shared : `c${i + 1}_${j + 1}` }));
        const record = { ...(p.key !== undefined ? { id: p.key } : {}), ...Object.fromEntries(['row', 'column', 'rowspan', 'colspan'].filter(k => p[k] !== undefined).map(k => [k, p[k]])), ...(items.length ? { items: items.map(it => ({ id: it.id })) } : {}) };
        element('p' + (i + 1), p.title, { x_record: record });
        for (const it of items) if (!seen.has(it.id)) { seen.add(it.id); element(it.id, it.title, it.record || it.sets ? { ...(it.record ? { x_record: it.record } : {}), ...(it.sets ? { x_sets: it.sets } : {}) } : undefined, it.text !== undefined ? { text: it.text } : undefined); }
        inclusion.push({ target: { id: p.view ? 'child' : 'p' + (i + 1) }, kind: p.view ? 'view' : 'text', title: p.heading ?? p.title, ...(p.condition !== undefined ? { condition: p.condition } : {}) });
    });
    for (const m of more) element(m.id, m.title, { x_record: m.record });
    lines.push(`view "view" as ${quote(profile)}`, '    with', '        id "view"', `        title ${quote(title)}`, '        selection', '            include empty list');
    emit('projection', { options: { ...(list.length ? { panels: inclusion } : {}), ...options } }, 2, lines);
    lines.push('        background', '            color "#ffffff"', '');
    if (child) { lines.push('view "child" as ' + quote(child.profile), '    with', '        id "child"', `        title ${quote(child.title ?? 'Child')}`, '        selection', '            include empty list'); emit('projection', child.projection, 2, lines); lines.push('        background', '            color "#ffffff"', ''); }
    return lines.join('\n');
}
