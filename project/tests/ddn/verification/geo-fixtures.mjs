// Builds the DDN text of a map for tests and for the examples of website/examples/basics/136 to 139: the GeoJSON is written in the file, in the
// `geography` field of a record that the view names.
const quote = value => JSON.stringify(value);
const pad = n => '    '.repeat(n);
function emit(key, value, indent, lines) {
    if (value === undefined) return;
    if (Array.isArray(value)) { lines.push(pad(indent) + key); for (const item of value) emit('item', item, indent + 1, lines); }
    else if (value !== null && typeof value === 'object') { lines.push(pad(indent) + key); for (const [k, v] of Object.entries(value)) emit(k, v, indent + 1, lines); }
    else lines.push(pad(indent) + key + ' ' + (typeof value === 'string' ? quote(value) : String(value)));
}
/** profile: 'geo.outline@1' | 'geo.symbols@1' | 'geo.choropleth@1'; rows: the records of a data mark, each {title?, ...fields}. */
export function geoSource({ profile = 'geo.outline@1', title = 'Map', geography, rows = [], options = {}, role = 'record' }) {
    const lines = ['version ddn-next-1', ''];
    lines.push(`element "geography" as ${quote(role)}`, '    with', '        id "geography"', '        title "Geography"');
    emit('metadata', { x_record: { geography } }, 2, lines); lines.push('');
    rows.forEach((row, i) => {
        const { title: name, ...record } = row;
        lines.push(`element ${quote('r' + (i + 1))} as ${quote(role)}`, '    with', `        id ${quote('r' + (i + 1))}`, `        title ${quote(name ?? record.region ?? record.name ?? 'Record ' + (i + 1))}`);
        emit('metadata', { x_record: record }, 2, lines); lines.push('');
    });
    lines.push(`view "view" as ${quote(profile)}`, '    with', '        id "view"', `        title ${quote(title)}`, '        selection', '            include empty list');
    emit('projection', { options: { geography: 'geography', ...(rows.length ? { records: rows.map((_, i) => ({ id: 'r' + (i + 1) })) } : {}), ...options } }, 2, lines);
    lines.push('        background', '            color "#ffffff"', '');
    return lines.join('\n');
}
export const feature = (id, geometry, properties = {}) => ({ type: 'Feature', ...(id === undefined ? {} : { id }), properties, geometry });
export const collection = (...features) => ({ type: 'FeatureCollection', features });
export const polygon = (ring, ...holes) => ({ type: 'Polygon', coordinates: [ring, ...holes] });
export const box = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
