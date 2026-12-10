// Where a group's title goes and how it is drawn (standard/presentation/group-titles.md). The title sits in a band 28 logical pixels
// thick along one side of the group's frame; text on the left side is rotated -90 degrees and on the right side +90 degrees.
import type { Bounds, Primitive } from '@ddn/types';
import { label, line } from './graph-glyphs.js';
import { fitWithEllipsis } from './text-estimate.js';

export const SIDES = ['top', 'left', 'right', 'bottom'] as const;
export const ALIGNS = ['start', 'center', 'end'] as const;
export type TitleSide = typeof SIDES[number];
export type TitleAlign = typeof ALIGNS[number];
export const BAND = 28;
export const isSide = (value: unknown): value is TitleSide => typeof value === 'string' && (SIDES as readonly string[]).includes(value);
export const isAlign = (value: unknown): value is TitleAlign => typeof value === 'string' && (ALIGNS as readonly string[]).includes(value);

/** The text anchor, position and rotation of a title: the first baseline's anchor point, along the band as chosen. */
export function titlePlacement(side: TitleSide, align: TitleAlign, b: Bounds): { x: number; y: number; anchor: 'start' | 'middle' | 'end'; rotate: number } {
    const anchor = align === 'start' ? 'start' : align === 'center' ? 'middle' : 'end';
    if (side === 'top' || side === 'bottom') {
        const x = align === 'start' ? b.x + 9 : align === 'center' ? b.x + b.width / 2 : b.x + b.width - 9;
        return { x, y: side === 'top' ? b.y + 20 : b.y + b.height - 8, anchor, rotate: 0 };
    }
    // On the left the text reads upward, so it starts at the bottom; on the right it reads downward, so it starts at the top.
    const along = side === 'left' ? { start: b.y + b.height - 9, center: b.y + b.height / 2, end: b.y + 9 } : { start: b.y + 9, center: b.y + b.height / 2, end: b.y + b.height - 9 };
    return { x: side === 'left' ? b.x + 20 : b.x + b.width - 20, y: along[align], anchor, rotate: side === 'left' ? -90 : 90 };
}

/** The title text of a group and, when `band` is set, the line across the inside edge of its band. An empty name draws neither. */
export function groupTitlePrimitives(name: string, side: TitleSide, align: TitleAlign, b: Bounds, band: boolean): Primitive[] {
    if (!name) return [];
    // A title on the left or right runs along the frame: it is cut with an ellipsis to the room between the two 9 margins (a title on the top or bottom is drawn in full).
    const shown = side === 'left' || side === 'right' ? fitWithEllipsis(name, 13, Math.max(0, b.height - 18)) : name;
    const at = titlePlacement(side, align, b), ps: Primitive[] = [label(shown, at.x, at.y, 13, '#334155', { 'font-weight': 600, 'text-anchor': at.anchor, ...(at.rotate ? { rotate: at.rotate } : {}) })];
    if (band) {
        if (side === 'top') ps.push(line([b.x + 25, b.y + BAND], [b.x + b.width, b.y + BAND], '#94a3b8', 1));
        else if (side === 'bottom') ps.push(line([b.x, b.y + b.height - BAND], [b.x + b.width, b.y + b.height - BAND], '#94a3b8', 1));
        else if (side === 'left') ps.push(line([b.x + BAND, b.y], [b.x + BAND, b.y + b.height], '#94a3b8', 1));
        else ps.push(line([b.x + b.width - BAND, b.y], [b.x + b.width - BAND, b.y + b.height], '#94a3b8', 1));
    }
    return ps;
}
