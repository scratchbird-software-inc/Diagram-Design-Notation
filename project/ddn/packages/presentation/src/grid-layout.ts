import type { Json, Primitive } from '@ddn/types';
import { array, object, str, num } from './model.js';
import { finite, label, type DataScene } from './data-common.js';

/**
 * The shared grid: settings (`projection.options.grid`), sizes and alignment. Lengths are written at the base font size of 16 and are multiplied by the view's `font_size / 16`.
 * Specified in standard/presentation/rendering-grid.md.
 */
export type Align = 'left' | 'center' | 'right' | 'justify';
export type VAlign = 'top' | 'middle' | 'bottom';
export interface Size { mode: 'fixed' | 'auto' | 'fill'; value: number; min: number; max: number; weight: number }
export interface GridFont { size?: number; weight?: number; color?: string; family?: string }
export interface GridColumn { width?: Size; align?: Align; valign?: VAlign; wrap?: boolean; background?: string }
export interface GridRow { height?: Size; background?: string }
export interface GridCell { align?: Align; valign?: VAlign; background?: string; color?: string }
export interface Grid {
    width: Size | undefined;
    maxWidth: number;
    columnWidth: Size;
    rowHeight: Size;
    wrap: boolean;
    overflow: 'ellipsis' | 'clip';
    maxLines: number;
    padding: number;
    gapX: number;
    gapY: number;
    font: GridFont;
    align: Align;
    valign: VAlign;
    borderColor: string;
    borderWidth: number;
    stripeEven?: string;
    stripeOdd?: string;
    header: { font: GridFont; background?: string; height: Size; align: Align; valign: VAlign; borderColor: string; borderWidth: number };
    columns: Map<number, GridColumn>;
    rows: Map<number, GridRow>;
    cells: Map<string, GridCell>;
}
const ALIGN = ['left', 'center', 'right', 'justify'], VALIGN = ['top', 'middle', 'bottom'];
const COLOR = /^(transparent|#[0-9a-fA-F]{3}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{8})$/;
export const AUTO_COLUMN: Size = { mode: 'auto', value: 0, min: 48, max: 320, weight: 1 };
export const AUTO_ROW: Size = { mode: 'auto', value: 0, min: 0, max: Infinity, weight: 1 };

class GridError extends Error {}
const bad = (message: string): never => { throw new GridError(message); };
const length = (value: unknown, what: string, s: number): number => finite(value) && value >= 0 ? value * s : bad(`A grid ${what} must be a number from 0.`);
const colour = (value: unknown): string => typeof value === 'string' && COLOR.test(value) ? value : bad('A grid colour must be #rgb, #rrggbb, #rrggbbaa or transparent.');
const across = (value: unknown): Align => ALIGN.includes(value as string) ? value as Align : bad('Alignment must be left, center, right or justify.');
const down = (value: unknown): VAlign => VALIGN.includes(value as string) ? value as VAlign : bad('Vertical alignment must be top, middle or bottom.');
/** Read a size: a number (fixed), `auto`, `fill`, or `{mode, value, min, max, weight}`; `fallback` supplies what is not written. */
function size(raw: unknown, fallback: Size, s: number): Size {
    if (raw === undefined) return fallback;
    if (typeof raw === 'number') return finite(raw) && raw > 0 ? { ...fallback, mode: 'fixed', value: raw * s } : bad('A grid size must be a positive number, auto, fill or an object.');
    if (raw === 'auto' || raw === 'fill') return raw === 'fill' ? { ...fallback, mode: raw, max: Infinity } : { ...fallback, mode: raw };
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return bad('A grid size must be a positive number, auto, fill or an object.');
    const o = object(raw), mode = o.mode === undefined ? fallback.mode : o.mode;
    if (mode !== 'fixed' && mode !== 'auto' && mode !== 'fill') return bad('A grid size mode must be fixed, auto or fill.');
    const result: Size = {
        mode, value: o.value === undefined ? fallback.value : length(o.value, 'size', s), min: o.min === undefined ? fallback.min : length(o.min, 'size', s), max: o.max === undefined ? (mode === 'fill' ? Infinity : fallback.max) : length(o.max, 'size', s),
        weight: o.weight === undefined ? fallback.weight : finite(o.weight) && o.weight > 0 ? o.weight : bad('A grid weight must be a positive number.'),
    };
    if (result.mode === 'fixed' && !(result.value > 0)) return bad('A fixed grid size needs a positive value.');
    if (result.min > result.max) return bad('A grid size has its minimum above its maximum.');
    return result;
}
function font(raw: unknown, base: GridFont): GridFont {
    if (raw === undefined) return base;
    const o = object(raw), result: GridFont = { ...base };
    if (o.size !== undefined) result.size = finite(o.size) && o.size > 0 ? o.size : bad('A grid font size must be a positive number.');
    if (o.weight !== undefined) result.weight = finite(o.weight) && o.weight >= 100 && o.weight <= 900 ? o.weight : bad('A grid font weight must be 100 to 900.');
    if (o.color !== undefined) result.color = colour(o.color);
    if (o.family !== undefined) result.family = str(o.family);
    return result;
}
/** Read `projection.options.grid` (section 2 of rendering-grid.md). Returns the grid, or the message of the first thing wrong. */
export function readGrid(raw: unknown, s: number, defaults: { padding: number; gap: number; rowMin: number }): Grid | string {
    try { return parse(raw, s, defaults); } catch (error) { if (error instanceof GridError) return error.message; throw error; }
}
function parse(raw: unknown, s: number, defaults: { padding: number; gap: number; rowMin: number }): Grid {
    const o = object(raw), header = object(o.header), borders = object(o.borders), headerBorder = object(header.border), stripes = object(o.stripes);
    const columnWidth = size(o.column_width, AUTO_COLUMN, s), rowHeight = size(o.row_height, { ...AUTO_ROW, min: defaults.rowMin * s }, s);
    const width = o.width === undefined || o.width === 'auto' ? undefined : size(o.width, AUTO_ROW, s);
    const gap = typeof o.gap === 'number' ? { x: o.gap, y: o.gap } : object(o.gap), align = o.align === undefined ? 'left' : across(o.align), valign = o.valign === undefined ? 'top' : down(o.valign);
    const columns = new Map<number, GridColumn>(), rows = new Map<number, GridRow>(), cells = new Map<string, GridCell>();
    for (const item of array(o.columns)) {
        const c = object(item), index = c.index;
        if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || columns.has(index)) bad('A grid column needs a distinct index from 0.');
        const entry: GridColumn = {};
        if (c.width !== undefined || c.min_width !== undefined || c.max_width !== undefined) {
            let sized = size(c.width, columnWidth, s);
            if (c.min_width !== undefined) sized = { ...sized, min: length(c.min_width, 'size', s) };
            if (c.max_width !== undefined) sized = { ...sized, max: length(c.max_width, 'size', s) };
            if (sized.min > sized.max) bad('A grid size has its minimum above its maximum.');
            entry.width = sized;
        }
        if (c.align !== undefined) entry.align = across(c.align);
        if (c.valign !== undefined) entry.valign = down(c.valign);
        if (typeof c.wrap === 'boolean') entry.wrap = c.wrap;
        if (c.background !== undefined) entry.background = colour(c.background);
        columns.set(index as number, entry);
    }
    for (const item of array(o.rows)) {
        const r = object(item), index = r.index;
        if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || rows.has(index)) bad('A grid row needs a distinct index from 0.');
        const entry: GridRow = {};
        if (r.height !== undefined) entry.height = size(r.height, rowHeight, s);
        if (r.background !== undefined) entry.background = colour(r.background);
        rows.set(index as number, entry);
    }
    for (const item of array(o.cells)) {
        const c = object(item), id = str(c.id);
        if (!id || cells.has(id)) bad('A grid cell needs a distinct id.');
        const entry: GridCell = {};
        if (c.align !== undefined) entry.align = across(c.align);
        if (c.valign !== undefined) entry.valign = down(c.valign);
        if (c.background !== undefined) entry.background = colour(c.background);
        if (c.color !== undefined) entry.color = colour(c.color);
        cells.set(id, entry);
    }
    const result: Grid = {
        width, maxWidth: o.max_width === undefined ? Infinity : length(o.max_width, 'width', s), columnWidth, rowHeight, wrap: o.wrap !== false, overflow: o.overflow === 'clip' ? 'clip' : 'ellipsis', maxLines: o.max_lines === undefined ? Infinity : num(o.max_lines, Infinity),
        padding: (o.padding === undefined ? defaults.padding : length(o.padding, 'padding', 1)) * s, gapX: (gap.x === undefined ? defaults.gap : length(gap.x, 'gap', 1)) * s, gapY: (gap.y === undefined ? defaults.gap : length(gap.y, 'gap', 1)) * s,
        font: font(o.font, {}), align, valign, borderColor: borders.color === undefined ? '#94a3b8' : colour(borders.color), borderWidth: borders.width === undefined ? 1 : length(borders.width, 'border width', 1),
        header: { font: font(header.font, { size: 14, weight: 700 }), height: size(header.height, AUTO_ROW, s), align: header.align === undefined ? 'left' : across(header.align), valign: header.valign === undefined ? 'top' : down(header.valign), borderColor: headerBorder.color === undefined ? '#cbd5e1' : colour(headerBorder.color), borderWidth: headerBorder.width === undefined ? 1.5 : length(headerBorder.width, 'border width', 1) },
        columns, rows, cells,
    };
    if (stripes.even !== undefined) result.stripeEven = colour(stripes.even);
    if (stripes.odd !== undefined) result.stripeOdd = colour(stripes.odd);
    if (header.background !== undefined) result.header.background = colour(header.background);
    return result;
}

/** One panel's need across the tracks it covers: `natural` is its widest unwrapped piece of text, `word` its widest word, each plus the padding. */
export interface TrackNeed { column: number; colspan: number; natural: number; word: number }

/**
 * Section 3 of rendering-grid.md: the width of every track. `specs[i]` is the size of track i, `target` the width the grid must have (a fixed `width`, or the available width
 * for `fill`) or undefined, `maxWidth` the widest the grid may be.
 */
export function trackWidths(specs: readonly Size[], needs: readonly TrackNeed[], gap: number, target: number | undefined, maxWidth: number): number[] {
    const n = specs.length, width = new Array<number>(n).fill(0), floor = new Array<number>(n).fill(0), ceiling = new Array<number>(n).fill(Infinity);
    // With no width to fill, a `fill` track is an `auto` one.
    const flexible = (i: number) => specs[i]!.mode === 'fill' && target !== undefined;
    for (let i = 0; i < n; i++) {
        const spec = specs[i]!, own = needs.filter(need => need.colspan === 1 && need.column === i), natural = Math.max(0, ...own.map(need => need.natural)), word = Math.max(0, ...own.map(need => need.word));
        if (spec.mode === 'fixed') { width[i] = spec.value; floor[i] = spec.value; ceiling[i] = spec.value; }
        else { floor[i] = Math.max(spec.min, word); ceiling[i] = Math.max(spec.max, floor[i]!); width[i] = Math.max(floor[i]!, Math.min(natural, spec.max)); }
    }
    // A panel across several tracks asks for the missing width to be shared equally among the tracks that can still grow.
    for (const need of [...needs].filter(n => n.colspan > 1).sort((a, b) => a.colspan - b.colspan)) {
        const tracks = Array.from({ length: need.colspan }, (_, k) => need.column + k), room = (i: number) => specs[i]!.mode === 'fixed' ? 0 : ceiling[i]! - width[i]!, span = () => tracks.reduce((a, i) => a + width[i]!, 0) + gap * (need.colspan - 1);
        let missing = Math.min(need.natural, tracks.reduce((a, i) => a + (specs[i]!.mode === 'fixed' ? width[i]! : ceiling[i]!), 0) + gap * (need.colspan - 1)) - span();
        for (let pass = 0; pass < tracks.length && missing > 1e-9; pass++) {
            const open = tracks.filter(i => room(i) > 1e-9);
            if (!open.length) break;
            const share = missing / open.length;
            for (const i of open) { const grow = Math.min(share, room(i)); width[i]! += grow; missing -= grow; }
        }
        // The hard need (a word, a child view) is met even beyond the maximum.
        const hard = need.word - span(), free = tracks.filter(i => specs[i]!.mode !== 'fixed');
        if (hard > 1e-9 && free.length) for (const i of free) { width[i]! += hard / free.length; ceiling[i] = Math.max(ceiling[i]!, width[i]!); }
    }
    const total = () => width.reduce((a, b) => a + b, 0) + gap * Math.max(0, n - 1);
    // `fill` tracks share what the other tracks leave, by weight, each at least its floor (never a broken word) and at most its maximum.
    const fill = [...Array(n).keys()].filter(flexible);
    if (fill.length) {
        const others = [...Array(n).keys()].filter(i => !flexible(i)).reduce((a, i) => a + width[i]!, 0);
        let remaining = Math.max(0, Math.min(target!, maxWidth) - gap * (n - 1) - others), open = [...fill];
        for (const i of fill) width[i] = floor[i]!;
        for (let again = true; again && open.length;) {
            again = false;
            const weights = open.reduce((a, i) => a + specs[i]!.weight, 0);
            for (const i of open) {
                const share = remaining * specs[i]!.weight / weights;
                if (share < floor[i]! - 1e-9) { remaining -= floor[i]!; open = open.filter(j => j !== i); again = true; break; }
                if (share > ceiling[i]! + 1e-9) { width[i] = ceiling[i]!; remaining -= ceiling[i]!; open = open.filter(j => j !== i); again = true; break; }
            }
            if (!again) { const weights2 = open.reduce((a, i) => a + specs[i]!.weight, 0); for (const i of open) width[i] = remaining * specs[i]!.weight / weights2; }
        }
    }
    const limit = Math.min(target ?? Infinity, maxWidth);
    if (total() > limit + 1e-9) {
        const excess = total() - limit, give = width.map((w, i) => specs[i]!.mode === 'fixed' || flexible(i) ? 0 : Math.max(0, w - floor[i]!)), room = give.reduce((a, b) => a + b, 0);
        if (room > 0) { const take = Math.min(excess, room); for (let i = 0; i < n; i++) width[i]! -= give[i]! / room * take; }
    }
    return width;
}

/** Cut a line to `width` with a closing ellipsis (or, with `keepEnd`, make sure it ends with one). */
export function ellipsize(scene: DataScene, text: string, width: number, size: number, keepEnd = false, weight = 400): string {
    const base = keepEnd ? text.replace(/\s*…$/, '') : text;
    if (!keepEnd && scene.measure(base, size, weight) <= width) return base;
    let cut = base;
    while (cut && scene.measure(cut.trimEnd() + '…', size, weight) > width) cut = cut.slice(0, -1);
    return cut.trimEnd() + '…';
}
/** One line of text in a box `x .. x + width`: left, centred, right or justified (the words spread so that the line fills the width; not the last line of a paragraph). */
export function alignedLine(scene: DataScene, text: string, x: number, width: number, align: Align, last: boolean, baseline: number, size: number, style: Record<string, Json> = {}, weight = 400): Primitive[] {
    if (!text) return [];
    if (align === 'justify' && !last) {
        const words = text.split(' ').filter(Boolean), natural = scene.measure(text, size, weight);
        if (words.length > 1 && natural < width) {
            const space = scene.measure(' ', size, weight), spread = (width - words.reduce((n, w) => n + scene.measure(w, size, weight), 0)) / (words.length - 1);
            let cursor = x;
            return words.map(word => { const run = label(word, cursor, baseline, size, style); cursor += scene.measure(word, size, weight) + Math.max(space, spread); return run; });
        }
    }
    if (align === 'center') return [label(text, x + width / 2, baseline, size, { ...style, 'text-anchor': 'middle' })];
    if (align === 'right') return [label(text, x + width, baseline, size, { ...style, 'text-anchor': 'end' })];
    return [label(text, x, baseline, size, style)];
}
