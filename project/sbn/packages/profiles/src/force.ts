/**
 * force.field@1 (catalogue C069): the placing, the checks and the figures of one force-field picture, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: two sides (a container each, with x_force.side: driving or restraining), the forces written inside them
 * (objects, each with an optional x_force.note, evidence and score) and the view option change. The only derived values are the counts of forces on each
 * side. A score is an ordinal rating from 1 to 5 shown as written: it is never added, averaged or compared. The rules are in standard/codex/FORCE-RULES.md.
 * It lays out the author's reasoning; it never predicts whether the change will happen.
 */
export type ForceSide = 'driving' | 'restraining';
/** The two sides, in the order of the picture: driving at the left, restraining at the right. */
export const FORCE_SIDES: readonly ForceSide[] = ['driving', 'restraining'];
/** The line weight of the arrow for each score; a force with no valid score is drawn with the weight of score 1. */
export const FORCE_WEIGHTS: Readonly<Record<number, number>> = { 1: 1.5, 2: 2.5, 3: 4, 4: 5.5, 5: 7 };

export interface ForceContainerInput { readonly key: string; readonly title: string; readonly side?: unknown; readonly members: readonly string[] }
export interface ForceInput { readonly key: string; readonly title: string; readonly note?: unknown; readonly evidence?: unknown; readonly score?: unknown }
/** `incomplete` marks something that is only missing (a side name, a placing or the change): a warning while the file is a draft, an error in a review. */
export interface ForceIssue { readonly code: 'DDN-FORCE-SIDE' | 'DDN-FORCE-CHANGE' | 'DDN-FORCE-SCORE' | 'DDN-FORCE-EVIDENCE' | 'DDN-FORCE-EMPTY' | 'DDN-FORCE-MIXED'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface Force {
    readonly key: string; readonly title: string;
    /** The note as written (trimmed), or '' when none. */
    readonly note: string;
    /** The evidence as written (trimmed), or '' when none. */
    readonly evidence: string;
    /** The score when it is an integer from 1 to 5; undefined when none or not valid. */
    readonly score?: number;
}
export interface ForceSideResult {
    readonly side: ForceSide;
    /** The forces in the order written (those of every container that names this side, in the order those containers are written). */
    readonly forces: readonly Force[];
    /** True when a container names this side. */
    readonly claimed: boolean;
}
export interface ForceResult {
    /** Always two, driving then restraining. */
    readonly sides: readonly ForceSideResult[];
    /** Forces that are in no side, in the order written: they are listed under the picture. */
    readonly unplaced: readonly Force[];
    readonly issues: readonly ForceIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const known = (value: string): value is ForceSide => (FORCE_SIDES as readonly string[]).includes(value);
const given = (value: unknown): boolean => value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '');
/** A score as written by the author: an integer from 1 to 5 (a text such as "3" is not one). */
export const forceScore = (value: unknown): number | undefined => typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : undefined;
/** The line weight of the arrow of a force. */
export const forceWeight = (score: number | undefined): number => FORCE_WEIGHTS[score ?? 1]!;
/** The plain heading of a side, as drawn. */
export const forceName = (side: ForceSide): string => side === 'driving' ? 'Driving forces' : 'Restraining forces';
/** "1 force", "3 forces". */
export const forceCountText = (count: number): string => `${count} ${count === 1 ? 'force' : 'forces'}`;

export function computeForce(containers: readonly ForceContainerInput[], entries: readonly ForceInput[], change: unknown, viewKey?: string): ForceResult {
    const issues: ForceIssue[] = [];
    const built = new Map<string, Force>();
    const placedIn = new Map<string, ForceSide>(), inContainer = new Set<string>(), claimed = new Map<ForceSide, ForceContainerInput>();
    const held = new Map<ForceSide, Force[]>(FORCE_SIDES.map(s => [s, []] as const));
    for (const container of containers) {
        const written = clean(container.side);
        let side: ForceSide | undefined;
        if (!written) issues.push({ code: 'DDN-FORCE-SIDE', message: 'A side needs x_force.side: driving or restraining', key: container.key, incomplete: true });
        else if (!known(written)) issues.push({ code: 'DDN-FORCE-SIDE', message: `"${written}" is not a side: use driving or restraining`, key: container.key });
        else if (claimed.has(written)) { issues.push({ code: 'DDN-FORCE-SIDE', message: `Two containers are the ${written} side; their forces are drawn together on it`, key: container.key }); side = written; }
        else { claimed.set(written, container); side = written; }
        for (const member of container.members) {
            const input = entries.find(e => e.key === member);
            if (!input) continue;
            if (inContainer.has(member)) { issues.push({ code: 'DDN-FORCE-SIDE', message: 'A force can be on only one side', key: container.key }); continue; }
            inContainer.add(member);
            const force = buildForce(input, issues);
            built.set(member, force);
            if (side) { held.get(side)!.push(force); placedIn.set(member, side); }
        }
    }
    const unplaced: Force[] = [];
    for (const input of entries) {
        if (placedIn.has(input.key)) continue;
        const force = built.get(input.key) ?? buildForce(input, issues);
        unplaced.push(force);
        // A force inside a container that could not be placed is already reported through that container.
        if (!inContainer.has(input.key)) issues.push({ code: 'DDN-FORCE-SIDE', message: 'This force is on no side; it is listed under the picture', key: input.key, incomplete: true });
    }
    const sides: ForceSideResult[] = FORCE_SIDES.map(side => ({ side, forces: held.get(side)!, claimed: claimed.has(side) }));
    if (!clean(change)) issues.push({ code: 'DDN-FORCE-CHANGE', message: 'The view has no change option: say which change is being considered', ...(viewKey ? { key: viewKey } : {}), incomplete: true });
    for (const { side, forces, claimed: has } of sides) {
        if (!forces.length) issues.push({ code: 'DDN-FORCE-EMPTY', message: `The ${side} side has no forces`, ...(has ? { key: claimed.get(side)!.key } : {}) });
        const scored = forces.filter(f => f.score !== undefined).length;
        if (scored > 0 && scored < forces.length) issues.push({ code: 'DDN-FORCE-MIXED', message: `On the ${side} side some forces have a score and some do not: an unscored force looks weaker`, ...(has ? { key: claimed.get(side)!.key } : {}) });
    }
    for (const f of [...sides.flatMap(s => s.forces), ...unplaced]) if (!f.evidence) issues.push({ code: 'DDN-FORCE-EVIDENCE', message: `The force "${f.title}" has no evidence`, key: f.key });
    return { sides, unplaced, issues };
}

function buildForce(input: ForceInput, issues: ForceIssue[]): Force {
    const score = forceScore(input.score);
    if (given(input.score) && score === undefined) issues.push({ code: 'DDN-FORCE-SCORE', message: `${input.title}: the score must be a whole number from 1 to 5`, key: input.key });
    return { key: input.key, title: input.title, note: clean(input.note), evidence: clean(input.evidence), ...(score !== undefined ? { score } : {}) };
}
