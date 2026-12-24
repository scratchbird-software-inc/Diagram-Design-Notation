/** The light half of the hand-drawn look: which entries ask for it, and the numbering of their items. The drawing itself (handdrawn.ts) is a module of its own,
 * loaded the first time a drawing asks for the look, so a drawing without it never pays for its code. */
import { num, pathValue, str, type DataRecord } from './model.js';
import { styled } from './graph-common.js';
import type { ProjectedRecord } from './project-core.js';

export interface Look { look: string; seed: number; roughness: number }
export const viewLook = (values: DataRecord): Look => ({ look: str(pathValue(values, 'style.look')), seed: num(pathValue(values, 'style.seed'), 42), roughness: num(pathValue(values, 'style.roughness'), 1) });

let draw: typeof import('./handdrawn.js').sketchPrimitive | undefined;
/** Load the drawing of the hand-drawn look. A host calls this when a projection reports `needsSketch`, then projects again. */
export async function loadHanddrawn(): Promise<void> { draw ??= (await import('./handdrawn.js')).sketchPrimitive; }

/** Items of one view are counted in the order of the scene. `pending` is true when an entry asks for the look and the drawing is not loaded yet (the entries are then unchanged). */
export function sketchEntries(entries: readonly ProjectedRecord[], viewLookOf: (view: ProjectedRecord['view']) => Look | undefined, key: (view: ProjectedRecord['view']) => string): { entries: readonly ProjectedRecord[]; pending: boolean } {
    const counter = new Map<string, number>();
    let pending = false;
    const result = entries.map(entry => {
        const id = key(entry.view), index = counter.get(id) ?? 0, inherited = viewLookOf(entry.view);
        counter.set(id, index + 1);
        if (styled(entry, 'style.look', inherited?.look) !== 'handdrawn') return entry;
        if (!draw) { pending = true; return entry; }
        const sketch = draw, seed = num(styled(entry, 'style.seed', inherited?.seed), 42), roughness = num(styled(entry, 'style.roughness', inherited?.roughness), 1);
        return { ...entry, item: { ...entry.item, primitives: entry.item.primitives.flatMap((p, j) => sketch(p, entry.item.layer, index, j, seed, roughness)) } };
    });
    return { entries: result, pending };
}
