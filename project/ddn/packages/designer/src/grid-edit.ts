import type { Json } from '@ddn/types';
/**
 * Pure edits of the `grid` settings of a view (rendering-grid.md): columns, cells, merges. No DOM, so the same rules are tested in node.
 * Every function returns a new value; an invalid request returns `{ error }` and changes nothing.
 */
export type Grid = { [key: string]: Json };
export type Failure = { readonly error: string };
type Entry = { [key: string]: Json };
const isObject = (v: unknown): v is { [key: string]: Json } => !!v && typeof v === 'object' && !Array.isArray(v);
const list = (grid: Grid, key: string): Entry[] => Array.isArray(grid[key]) ? (grid[key] as Json[]).filter(isObject) : [];
const int = (v: unknown): number => typeof v === 'number' && Number.isInteger(v) ? v : 0;
const withList = (grid: Grid, key: string, entries: Entry[]): Grid => { const next: Grid = { ...grid }; if (entries.length) next[key] = entries; else delete next[key]; return next; };

export interface Merge { readonly row: number; readonly column: number; readonly rowspan: number; readonly colspan: number }
const spans = (entry: Entry): Merge => ({ row: int(entry.row), column: int(entry.column), rowspan: Math.max(1, int(entry.rowspan) || 1), colspan: Math.max(1, int(entry.colspan) || 1) });
/** The merged cells now declared: the entries of `cells` that cover more than one place. */
export function merges(grid: Grid): Merge[] { return list(grid, 'cells').map(spans).filter(m => m.rowspan > 1 || m.colspan > 1); }
const covers = (m: Merge, row: number, column: number) => row >= m.row && row < m.row + m.rowspan && column >= m.column && column < m.column + m.colspan;

/** Merge the rectangle whose top left cell is (row, column). The top left cell keeps its entry (and its style); the covered cells' entries stay but are not drawn. */
export function mergeCells(grid: Grid, row: number, column: number, rowspan: number, colspan: number): Grid | Failure {
    if (![row, column].every(v => Number.isInteger(v) && v >= 0) || ![rowspan, colspan].every(v => Number.isInteger(v) && v >= 1)) return { error: 'merge.numbers' };
    if (rowspan === 1 && colspan === 1) return { error: 'merge.single' };
    const wanted: Merge = { row, column, rowspan, colspan };
    for (const m of merges(grid)) for (let r = row; r < row + rowspan; r++) for (let c = column; c < column + colspan; c++) if (covers(m, r, c)) return { error: 'merge.overlap' };
    const entries = list(grid, 'cells'), at = entries.findIndex(e => int(e.row) === row && int(e.column) === column);
    if (at >= 0) entries[at] = { ...entries[at]!, rowspan: wanted.rowspan, colspan: wanted.colspan };
    else entries.push({ row, column, rowspan: wanted.rowspan, colspan: wanted.colspan });
    return withList(grid, 'cells', entries);
}
/** Un-merge the cell that covers (row, column): its spans are removed; an entry left with no setting of its own goes away. */
export function unmergeCells(grid: Grid, row: number, column: number): Grid | Failure {
    const entries = list(grid, 'cells'), at = entries.findIndex(e => { const m = spans(e); return (m.rowspan > 1 || m.colspan > 1) && covers(m, row, column); });
    if (at < 0) return { error: 'merge.none' };
    const { rowspan: _r, colspan: _c, ...rest } = entries[at]!, bare = Object.keys(rest).every(k => ['row', 'column', 'id'].includes(k));
    if (bare) entries.splice(at, 1); else entries[at] = rest;
    return withList(grid, 'cells', entries);
}

export const columns = (grid: Grid): Entry[] => list(grid, 'columns');
/** Set (or with `undefined` remove) one setting of column `index` of the list. */
export function setColumn(grid: Grid, index: number, key: string, value: Json | undefined): Grid {
    const entries = columns(grid); if (index < 0 || index >= entries.length) return grid;
    const next = { ...entries[index]! }; if (value === undefined) delete next[key]; else next[key] = value;
    entries[index] = next; return withList(grid, 'columns', entries);
}
export function addColumn(grid: Grid, column: Entry = {}): Grid { return withList(grid, 'columns', [...columns(grid), column]); }
export function removeColumn(grid: Grid, index: number): Grid { const entries = columns(grid); if (index < 0 || index >= entries.length) return grid; entries.splice(index, 1); return withList(grid, 'columns', entries); }
export function moveColumn(grid: Grid, index: number, by: -1 | 1): Grid {
    const entries = columns(grid), to = index + by; if (index < 0 || index >= entries.length || to < 0 || to >= entries.length) return grid;
    [entries[index], entries[to]] = [entries[to]!, entries[index]!]; return withList(grid, 'columns', entries);
}
/** Set (or with `undefined` remove) a setting at a path of objects, dropping objects that become empty. */
export function setPath(grid: Grid, path: readonly string[], value: Json | undefined): Grid {
    const [head, ...rest] = path; if (head === undefined) return grid;
    const next: Grid = { ...grid };
    if (rest.length === 0) { if (value === undefined) delete next[head]; else next[head] = value; return next; }
    const inner = setPath(isObject(next[head]) ? next[head] as Grid : {}, rest, value);
    if (Object.keys(inner).length) next[head] = inner; else delete next[head];
    return next;
}
export type WidthMode = 'auto' | 'fill' | 'fixed' | 'custom';
/** How a column width is written: `auto` (also when absent), `fill`, a number (`fixed`), or an object the form leaves as it is (`custom`). */
export function widthMode(width: Json | undefined): WidthMode { return width === undefined || width === 'auto' ? 'auto' : width === 'fill' ? 'fill' : typeof width === 'number' ? 'fixed' : 'custom'; }
