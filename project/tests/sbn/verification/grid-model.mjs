// An independent model of the grid of standard/presentation/rendering-grid.md, written from the chapter (not from the reference code): the width of the columns, the height of the rows
// and the frames of the panels, with the text measured by the widths of standard/conformance/widths.json (the widths of every string the cases measure).
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const widths = new Map(JSON.parse(readFileSync(path.join(root, 'standard/conformance/widths.json'), 'utf8')).widths.map(w => [`${w.fontKey}|${w.size}|${w.weight}|${w.text}`, w.width]));
export const measure = (text, size, weight = 400) => {
    const w = widths.get(`sans|${size}|${weight}|${text}`);
    if (w === undefined) throw new Error(`no measured width for ${JSON.stringify([text, size, weight])}`);
    return w;
};
export const scene = slug => { const dir = path.join(root, 'standard/conformance/scenes'); return JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8')); };
/** Lines of a text wrapped to `width`: between words and after a slash, never inside a word (rendering-tables.md, section 4). */
export function wrap(text, width, size, weight = 400) {
    const out = [];
    for (const paragraph of text.split(/\r?\n/)) {
        if (!paragraph) { out.push(''); continue; }
        let line = '';
        for (const word of paragraph.match(/[^\s/]*\/\s*|[^\s/]+\s*|\s+/g) ?? ['']) {
            if (line && measure((line + word).trimEnd(), size, weight) > width) { out.push(line.trimEnd()); line = ''; }
            if (!line && !word.trim()) continue;
            line += word;
        }
        out.push(line.trimEnd());
    }
    return out;
}
const words = text => text.split(/\s+/).flatMap(w => w.split(/(?<=\/)/)).filter(Boolean);
export const AUTO = {mode: 'auto', min: 48, max: 320, weight: 1};
/** The matrix cell minimum is 80 (rendering-grid.md, section 11). */
export const MATRIX_AUTO = {...AUTO, min: 80};
/** Section 2: a size from its written form. */
export function size(raw, base) {
    if (raw === undefined) return base;
    if (typeof raw === 'number') return {...base, mode: 'fixed', value: raw};
    if (raw === 'auto') return {...base, mode: 'auto'};
    if (raw === 'fill') return {...base, mode: 'fill', max: Infinity};
    return {...base, ...raw, ...(raw.mode === 'fill' && raw.max === undefined ? {max: Infinity} : {})};
}
/** Section 3: the widths of the columns. panels: [{column, colspan, natural, word}]. */
export function tracks(specs, panels, gap, target, maxWidth = Infinity) {
    const n = specs.length, w = [], floor = [], top = [];
    const flexible = i => specs[i].mode === 'fill' && target !== undefined;
    specs.forEach((spec, i) => {
        const own = panels.filter(p => p.colspan === 1 && p.column === i), natural = Math.max(0, ...own.map(p => p.natural)), word = Math.max(0, ...own.map(p => p.word));
        if (spec.mode === 'fixed') { w[i] = floor[i] = top[i] = spec.value; return; }
        floor[i] = Math.max(spec.min, word); top[i] = Math.max(spec.max, floor[i]); w[i] = Math.max(floor[i], Math.min(natural, spec.max));
    });
    for (const p of panels.filter(p => p.colspan > 1).sort((a, b) => a.colspan - b.colspan)) {
        const cols = [...Array(p.colspan).keys()].map(k => p.column + k), span = () => cols.reduce((a, i) => a + w[i], 0) + gap * (p.colspan - 1);
        let missing = Math.min(p.natural, cols.reduce((a, i) => a + (specs[i].mode === 'fixed' ? w[i] : top[i]), 0) + gap * (p.colspan - 1)) - span();
        for (let pass = 0; pass < cols.length && missing > 1e-9; pass++) {
            const open = cols.filter(i => specs[i].mode !== 'fixed' && top[i] - w[i] > 1e-9);
            if (!open.length) break;
            const share = missing / open.length;
            for (const i of open) { const grow = Math.min(share, top[i] - w[i]); w[i] += grow; missing -= grow; }
        }
        const hard = p.word - span(), free = cols.filter(i => specs[i].mode !== 'fixed');
        if (hard > 1e-9 && free.length) for (const i of free) { w[i] += hard / free.length; top[i] = Math.max(top[i], w[i]); }
    }
    const fill = [...Array(n).keys()].filter(flexible);
    if (fill.length) {
        const others = [...Array(n).keys()].filter(i => !flexible(i)).reduce((a, i) => a + w[i], 0);
        let rest = Math.max(0, Math.min(target, maxWidth) - gap * (n - 1) - others), open = [...fill];
        for (const i of fill) w[i] = floor[i];
        while (open.length) {
            const total = open.reduce((a, i) => a + specs[i].weight, 0), low = open.find(i => rest * specs[i].weight / total < floor[i] - 1e-9), high = open.find(i => rest * specs[i].weight / total > top[i] + 1e-9);
            if (low !== undefined) { rest -= floor[low]; open = open.filter(i => i !== low); }
            else if (high !== undefined) { w[high] = top[high]; rest -= top[high]; open = open.filter(i => i !== high); }
            else { for (const i of open) w[i] = rest * specs[i].weight / total; break; }
        }
    }
    const limit = Math.min(target ?? Infinity, maxWidth), sum = () => w.reduce((a, b) => a + b, 0) + gap * (n - 1);
    if (sum() > limit + 1e-9) {
        const give = w.map((x, i) => specs[i].mode === 'fixed' || flexible(i) ? 0 : Math.max(0, x - floor[i])), room = give.reduce((a, b) => a + b, 0);
        if (room > 0) { const take = Math.min(sum() - limit, room); w.forEach((_, i) => { w[i] -= give[i] / room * take; }); }
    }
    return w;
}
/**
 * The frames of a grid of panels. spec: {columns, panels: [{id, title, row, column, colspan = 1, rowspan = 1, items: [{title, text}]}], grid: {...settings}, width (option), height (option)}.
 * Returns {tracks, rows, frames: {id: {x, y, width, height}}, header: {id: height}, items: {id: [{y, height, title, body}]}}.
 */
export function layout(spec) {
    const g = spec.grid ?? {}, side = (key, along) => typeof g.padding === 'object' ? g.padding[key] ?? g.padding[along] ?? 18 : g.padding ?? 18, padLeft = side('left', 'x'), padRight = side('right', 'x'), padding = (padLeft + padRight) / 2, gx = typeof g.gap === 'object' ? g.gap.x ?? 22 : g.gap ?? 22, gy = typeof g.gap === 'object' ? g.gap.y ?? 22 : g.gap ?? 22;
    const head = g.header?.font ?? {}, hs = head.size ?? 14, hw = head.weight ?? 700, bs = g.font?.size ?? 12, ts = bs + 2, hl = hs + 6, tl = ts + 6, bl = bs * 1.5, wrapText = g.wrap !== false, maxLines = g.max_lines ?? Infinity, clip = g.overflow === 'clip';
    const panels = spec.panels.map(p => ({colspan: 1, rowspan: 1, ...p, items: p.items ?? []}));
    const specs = Array.from({length: spec.columns}, (_, i) => {
        const c = (g.columns ?? []).find(c => c.index === i) ?? {};
        let s = size(c.width, size(g.column_width, AUTO));
        if (c.min_width !== undefined) s = {...s, min: c.min_width};
        if (c.max_width !== undefined) s = {...s, max: c.max_width};
        return s;
    });
    const natural = p => Math.max(0, ...[[p.title, hs, hw], ...p.items.flatMap(i => [[i.title, ts, 600], [i.text ?? '', bs, 400]])].filter(([t]) => t).map(([t, s, wt]) => Math.max(...t.split(/\r?\n/).map(l => measure(l, s, wt))))) + padLeft + padRight;
    const word = p => wrapText ? Math.max(0, ...[[p.title, hs, hw], ...p.items.flatMap(i => [[i.title, ts, 600], [i.text ?? '', bs, 400]])].filter(([t]) => t).flatMap(([t, s, wt]) => words(t).map(x => measure(x, s, wt)))) + padLeft + padRight : natural(p);
    const available = spec.width ?? 896, target = g.width === undefined || g.width === 'auto' ? undefined : g.width === 'fill' ? available : g.width;
    const cols = tracks(specs, panels.map(p => ({column: p.column, colspan: p.colspan, natural: natural(p), word: word(p)})), gx, target, g.max_width ?? Infinity);
    const left = c => cols.slice(0, c).reduce((a, b) => a + b, 0) + gx * c, wide = p => cols.slice(p.column, p.column + p.colspan).reduce((a, b) => a + b, 0) + gx * (p.colspan - 1);
    const fit = (t, space, s, wt) => { const width = space + 0.001, ls = wrapText ? wrap(t, width, s, wt) : t.split(/\r?\n/); return ls.length > maxLines ? ls.slice(0, maxLines) : ls; };
    const rowCount = Math.max(...panels.map(p => p.row + p.rowspan)), rowSpec = r => size((g.rows ?? []).find(x => x.index === r)?.height, size(g.row_height, {mode: 'auto', min: spec.rowMin ?? 0, max: Infinity, weight: 1}));
    const headerSize = size(g.header?.height, {mode: 'auto', min: 0, max: Infinity});
    const rows = Array.from({length: rowCount}, (_, r) => rowSpec(r).mode === 'fixed' ? rowSpec(r).value : rowSpec(r).min ?? 0);
    const header = {}, items = {};
    for (const p of panels) {
        const inner = wide(p) - padLeft - padRight, headLines = fit(p.title, inner, hs, hw);
        header[p.id] = headerSize.mode === 'fixed' ? headerSize.value : Math.max(headerSize.min ?? 0, headLines.length * hl + 24);
        items[p.id] = p.items.map(i => { const t = fit(i.title, inner, ts, 600), b = i.text ? fit(i.text, inner, bs, 400) : []; return {title: t, body: b, height: t.length * tl + b.length * bl + 25}; });
    }
    for (const p of [...panels].sort((a, b) => a.rowspan - b.rowspan)) {
        const covered = [...Array(p.rowspan).keys()].map(k => p.row + k), flex = covered.filter(r => rowSpec(r).mode !== 'fixed');
        const needed = header[p.id] + 20 + items[p.id].reduce((a, i) => a + i.height, 0), existing = covered.reduce((a, r) => a + rows[r], 0) + gy * (p.rowspan - 1);
        if (flex.length) for (const r of flex) rows[r] += Math.max(0, needed - existing) / flex.length;
    }
    rows.forEach((h, r) => { const s = rowSpec(r); if (s.mode === 'auto' && h > (s.max ?? Infinity)) rows[r] = s.max; });
    const total = rows.reduce((a, b) => a + b, 0) + gy * (rowCount - 1), flexRows = rows.map((_, r) => r).filter(r => rowSpec(r).mode !== 'fixed');
    if ((spec.height ?? 0) > total && flexRows.length) for (const r of flexRows) rows[r] += (spec.height - total) / flexRows.length;
    const top = r => 58 + rows.slice(0, r).reduce((a, b) => a + b, 0) + r * gy, frames = {};
    for (const p of panels) frames[p.id] = {x: 32 + left(p.column), y: top(p.row), width: wide(p), height: rows.slice(p.row, p.row + p.rowspan).reduce((a, b) => a + b, 0) + gy * (p.rowspan - 1)};
    return {tracks: cols, rows, frames, header, items, padding};
}

/**
 * Sections 3 and 5 of rendering-grid.md for a grid of cells (a table, a matrix): cells [{row, column, rowspan, colspan, text, size, weight, lineHeight, wrap?}],
 * specs: the size of every column, rowSpec(r): the size of a row. Returns {widths, heights, lines} with lines in the order of the cells.
 */
export function layoutCells({cells, columns, rows, specs, rowSpec, padX, padY, target, maxWidth = Infinity, wrapOn = true, minHeight = 0}) {
    const needs = cells.map(c => {
        const natural = Math.max(0, ...c.text.split(/\r?\n/).map(l => measure(l, c.size, c.weight))), word = Math.max(0, ...words(c.text).map(w => measure(w, c.size, c.weight)));
        return {column: c.column, colspan: c.colspan, natural: natural + padX * 2, word: ((c.wrap ?? wrapOn) ? word : natural) + padX * 2};
    });
    const widths = tracks(specs, needs, 0, target, maxWidth);
    const lines = cells.map(c => {
        const wide = widths.slice(c.column, c.column + c.colspan).reduce((a, b) => a + b, 0) - padX * 2 + 0.001;
        return (c.wrap ?? wrapOn) ? wrap(c.text, wide, c.size, c.weight) : c.text.split(/\r?\n/);
    });
    const heights = Array.from({length: rows}, (_, r) => { const s = rowSpec(r); return s.mode === 'fixed' ? s.value : s.min ?? 0; });
    const order = cells.map((_, i) => i).sort((a, b) => cells[a].rowspan - cells[b].rowspan || a - b);
    for (const i of order) {
        const c = cells[i], covered = [...Array(c.rowspan).keys()].map(k => c.row + k), flex = covered.filter(r => rowSpec(r).mode !== 'fixed');
        const needed = Math.max(1, lines[i].length) * c.lineHeight + padY * 2, existing = covered.reduce((a, r) => a + heights[r], 0);
        if (flex.length) for (const r of flex) heights[r] += Math.max(0, needed - existing) / flex.length;
    }
    heights.forEach((h, r) => { const s = rowSpec(r); if (s.mode === 'auto' && h > (s.max ?? Infinity)) heights[r] = s.max; });
    const total = heights.reduce((a, b) => a + b, 0), flexRows = heights.map((_, r) => r).filter(r => rowSpec(r).mode !== 'fixed');
    if (minHeight > total && flexRows.length) for (const r of flexRows) heights[r] += (minHeight - total) / flexRows.length;
    return {widths, heights, lines};
}

// The matrix laid out again from rendering-grid.md, section 11: the heading cell and the column headings in row 0, the row headings in column 0, the cells after them.
export function matrixModel({heading, rows, columns, texts, cellSize = 17, grid = {}}) {
    const head = grid.header?.visible === false ? 0 : 1, hs = grid.header?.font?.size ?? 13, rs = grid.row_header?.font?.size ?? 13, bs = grid.font?.size ?? cellSize, lh = grid.line_height ?? 1.4, cs = Math.max(8, hs - 2);
    const cells = [];
    if (head) { cells.push({row: 0, column: 0, rowspan: 1, colspan: 1, text: heading, size: cs, weight: 600, lineHeight: cs + 6}); columns.forEach((c, i) => cells.push({row: 0, column: i + 1, rowspan: 1, colspan: 1, text: c, size: hs, weight: grid.header?.font?.weight ?? 600, lineHeight: hs + 6})); }
    rows.forEach((r, i) => cells.push({row: i + head, column: 0, rowspan: 1, colspan: 1, text: r, size: rs, weight: grid.row_header?.font?.weight ?? 600, lineHeight: rs + 6}));
    rows.forEach((_, i) => columns.forEach((_c, j) => cells.push({row: i + head, column: j + 1, rowspan: 1, colspan: 1, text: texts[i][j], size: bs, weight: grid.font?.weight ?? 600, lineHeight: bs * lh})));
    const specs = [size(grid.row_header?.width, size(grid.column_width, MATRIX_AUTO)), ...columns.map((_, j) => size((grid.columns ?? []).find(c => c.index === j)?.width, size(grid.column_width, MATRIX_AUTO)))];
    const rowSpec = r => r < head ? size(grid.header?.height, {mode: 'auto', min: 0, max: Infinity}) : size((grid.rows ?? []).find(x => x.index === r - head)?.height, size(grid.row_height, {mode: 'auto', min: 0, max: Infinity}));
    const target = grid.width === undefined || grid.width === 'auto' ? undefined : grid.width === 'fill' ? 896 : grid.width;
    const L = layoutCells({cells, columns: columns.length + 1, rows: rows.length + head, specs, rowSpec, padX: 12, padY: 12, target, maxWidth: grid.max_width ?? Infinity});
    const x = c => 32 + L.widths.slice(0, c).reduce((a, b) => a + b, 0), y = r => 58 + L.heights.slice(0, r).reduce((a, b) => a + b, 0);
    return {...L, head, cells, x, y, width: L.widths.reduce((a, b) => a + b, 0), bottom: y(rows.length + head)};
}

