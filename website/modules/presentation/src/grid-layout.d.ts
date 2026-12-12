import type { Json, Primitive } from '@ddn/types';
import { type DataScene } from './data-common.js';
/**
 * The shared grid: settings (`projection.options.grid`), sizes and alignment. Lengths are written at the base font size of 16 and are multiplied by the view's `font_size / 16`.
 * Specified in standard/presentation/rendering-grid.md.
 */
export type Align = 'left' | 'center' | 'right' | 'justify';
export type VAlign = 'top' | 'middle' | 'bottom';
export interface Size {
    mode: 'fixed' | 'auto' | 'fill';
    value: number;
    min: number;
    max: number;
    weight: number;
}
export interface GridFont {
    size?: number;
    weight?: number;
    color?: string;
    family?: string;
}
export interface GridColumn {
    width?: Size;
    align?: Align;
    valign?: VAlign;
    wrap?: boolean;
    background?: string;
}
export interface GridRow {
    height?: Size;
    background?: string;
}
export interface GridCell {
    align?: Align;
    valign?: VAlign;
    background?: string;
    color?: string;
}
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
    header: {
        font: GridFont;
        background?: string;
        height: Size;
        align: Align;
        valign: VAlign;
        borderColor: string;
        borderWidth: number;
    };
    columns: Map<number, GridColumn>;
    rows: Map<number, GridRow>;
    cells: Map<string, GridCell>;
}
export declare const AUTO_COLUMN: Size;
export declare const AUTO_ROW: Size;
/** Read `projection.options.grid` (section 2 of rendering-grid.md). Returns the grid, or the message of the first thing wrong. */
export declare function readGrid(raw: unknown, s: number, defaults: {
    padding: number;
    gap: number;
    rowMin: number;
}): Grid | string;
/** One panel's need across the tracks it covers: `natural` is its widest unwrapped piece of text, `word` its widest word, each plus the padding. */
export interface TrackNeed {
    column: number;
    colspan: number;
    natural: number;
    word: number;
}
/**
 * Section 3 of rendering-grid.md: the width of every track. `specs[i]` is the size of track i, `target` the width the grid must have (a fixed `width`, or the available width
 * for `fill`) or undefined, `maxWidth` the widest the grid may be.
 */
export declare function trackWidths(specs: readonly Size[], needs: readonly TrackNeed[], gap: number, target: number | undefined, maxWidth: number): number[];
/** Cut a line to `width` with a closing ellipsis (or, with `keepEnd`, make sure it ends with one). */
export declare function ellipsize(scene: DataScene, text: string, width: number, size: number, keepEnd?: boolean, weight?: number): string;
/** One line of text in a box `x .. x + width`: left, centred, right or justified (the words spread so that the line fills the width; not the last line of a paragraph). */
export declare function alignedLine(scene: DataScene, text: string, x: number, width: number, align: Align, last: boolean, baseline: number, size: number, style?: Record<string, Json>, weight?: number): Primitive[];
