/** The light half of the hand-drawn look: which entries ask for it, and the numbering of their items. The drawing itself (handdrawn.ts) is a module of its own,
 * loaded the first time a drawing asks for the look, so a drawing without it never pays for its code. */
import { type DataRecord } from './model.js';
import type { ProjectedRecord } from './project-core.js';
export interface Look {
    look: string;
    seed: number;
    roughness: number;
}
export declare const viewLook: (values: DataRecord) => Look;
/** Load the drawing of the hand-drawn look. A host calls this when a projection reports `needsSketch`, then projects again. */
export declare function loadHanddrawn(): Promise<void>;
/** Items of one view are counted in the order of the scene. `pending` is true when an entry asks for the look and the drawing is not loaded yet (the entries are then unchanged). */
export declare function sketchEntries(entries: readonly ProjectedRecord[], viewLookOf: (view: ProjectedRecord['view']) => Look | undefined, key: (view: ProjectedRecord['view']) => string): {
    entries: readonly ProjectedRecord[];
    pending: boolean;
};
