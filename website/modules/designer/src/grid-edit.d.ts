import type { Json } from '@ddn/types';
/**
 * Pure edits of the `grid` settings of a view (rendering-grid.md): columns, cells, merges. No DOM, so the same rules are tested in node.
 * Every function returns a new value; an invalid request returns `{ error }` and changes nothing.
 */
export type Grid = {
    [key: string]: Json;
};
export type Failure = {
    readonly error: string;
};
type Entry = {
    [key: string]: Json;
};
export interface Merge {
    readonly row: number;
    readonly column: number;
    readonly rowspan: number;
    readonly colspan: number;
}
/** The merged cells now declared: the entries of `cells` that cover more than one place. */
export declare function merges(grid: Grid): Merge[];
/** Merge the rectangle whose top left cell is (row, column). The top left cell keeps its entry (and its style); the covered cells' entries stay but are not drawn. */
export declare function mergeCells(grid: Grid, row: number, column: number, rowspan: number, colspan: number): Grid | Failure;
/** Un-merge the cell that covers (row, column): its spans are removed; an entry left with no setting of its own goes away. */
export declare function unmergeCells(grid: Grid, row: number, column: number): Grid | Failure;
export declare const columns: (grid: Grid) => Entry[];
/** Set (or with `undefined` remove) one setting of column `index` of the list. */
export declare function setColumn(grid: Grid, index: number, key: string, value: Json | undefined): Grid;
export declare function addColumn(grid: Grid, column?: Entry): Grid;
export declare function removeColumn(grid: Grid, index: number): Grid;
export declare function moveColumn(grid: Grid, index: number, by: -1 | 1): Grid;
/** Set (or with `undefined` remove) a setting at a path of objects, dropping objects that become empty. */
export declare function setPath(grid: Grid, path: readonly string[], value: Json | undefined): Grid;
export type WidthMode = 'auto' | 'fill' | 'fixed' | 'custom';
/** How a column width is written: `auto` (also when absent), `fill`, a number (`fixed`), or an object the form leaves as it is (`custom`). */
export declare function widthMode(width: Json | undefined): WidthMode;
export {};
