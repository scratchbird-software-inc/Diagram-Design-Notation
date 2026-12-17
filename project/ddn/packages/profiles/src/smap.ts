/**
 * smap.map@1 (catalogue C015): the counts, the checks and the grouping of one strategy map, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: perspectives (containers with x_smap kind perspective), objectives (objects with x_smap kind objective, an optional owner
 * and an optional note) held by a perspective, and hypotheses (sysml.trace connectors written from the objective that is believed to help to the objective it helps,
 * with an optional x_smap.hypothesis text and an optional x_smap.strength text). The only derived values are the caption counts. A drawn arrow is what the author
 * believes: nothing here tests, measures, scores, ranks or colours a hypothesis, and nothing says that a link is true. The rules are in standard/codex/SMAP-RULES.md.
 */

export type SmapKind = 'perspective' | 'objective';
export const SMAP_KINDS: readonly SmapKind[] = ['perspective', 'objective'];
/** More objectives than this in one perspective wrap to a second row. */
export const SMAP_PER_ROW = 4;
/** The fixed note under the title (drawn text). */
export const SMAP_NOTE = "Arrows show the author's hypotheses, not proven causes";

export interface SmapBandInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly members: readonly string[] }
export interface SmapObjectiveInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly owner?: unknown; readonly note?: unknown }
export interface SmapLinkInput { readonly key?: string; readonly from: string; readonly to: string; readonly hypothesis?: unknown; readonly strength?: unknown }
export type SmapCode = 'DDN-SMAP-KIND' | 'DDN-SMAP-PERSPECTIVE' | 'DDN-SMAP-SELF' | 'DDN-SMAP-DUPLICATE' | 'DDN-SMAP-HYPOTHESIS' | 'DDN-SMAP-EMPTY' | 'DDN-SMAP-ORPHAN';
/** `incomplete` marks something that is only missing (a kind, a hypothesis text): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. */
export interface SmapIssue { readonly code: SmapCode; readonly message: string; readonly key?: string; readonly incomplete?: boolean; readonly error?: boolean }
export interface SmapBand {
    readonly key: string;
    readonly title: string;
    /** The objectives in this perspective, in the order written (an objective held by two perspectives belongs to the first). */
    readonly objectives: readonly string[];
}
export interface SmapObjective {
    readonly key: string;
    readonly title: string;
    readonly owner: string;
    readonly note: string;
    /** The key of the perspective that holds it, or undefined when it is in none. */
    readonly perspective: string | undefined;
    /** The position in the order written, from 0. */
    readonly index: number;
}
export interface SmapLink {
    readonly key: string;
    readonly from: string;
    readonly to: string;
    readonly hypothesis: string;
    readonly strength: string;
    /** The same two objectives also have a hypothesis the other way. */
    readonly opposite: boolean;
}
export interface SmapResult {
    /** In the order written. */
    readonly bands: readonly SmapBand[];
    /** In the order written. */
    readonly objectives: readonly SmapObjective[];
    /** The objectives held by no perspective, in the order written. */
    readonly loose: readonly string[];
    /** The different hypotheses between two different objectives, in the order written; a repeated one counts once (the first one written is kept). */
    readonly links: readonly SmapLink[];
    readonly issues: readonly SmapIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "4 perspectives, 9 objectives, 8 hypotheses" ("1 perspective", "1 objective", "1 hypothesis" when the number is 1). */
export const smapCaption = (perspectives: number, objectives: number, hypotheses: number): string => `${plural(perspectives, 'perspective', 'perspectives')}, ${plural(objectives, 'objective', 'objectives')}, ${plural(hypotheses, 'hypothesis', 'hypotheses')}`;

/** Judge a written kind against the kind the place requires: a missing kind is only incomplete, an unknown one is an error, a known kind in the wrong place is a perspective error. */
function judge(kind: unknown, want: SmapKind, what: string, key: string, issues: SmapIssue[]): void {
    const written = typeof kind === 'string' ? kind.trim() : kind;
    if (written === undefined || written === null || written === '') { issues.push({ code: 'DDN-SMAP-KIND', message: `This ${what} has no kind: write x_smap.kind ${want}`, key, incomplete: true }); return; }
    if (written === want) return;
    if (written === 'perspective' || written === 'objective') issues.push({ code: 'DDN-SMAP-PERSPECTIVE', message: `${what === 'objective' ? 'An' : 'A'} ${what} must be of kind ${want}, not ${written}`, key, error: true });
    else issues.push({ code: 'DDN-SMAP-KIND', message: `The kind of this ${what} must be perspective or objective`, key, error: true });
}

export function computeSmap(bands: readonly SmapBandInput[], inputs: readonly SmapObjectiveInput[], links: readonly SmapLinkInput[]): SmapResult {
    const issues: SmapIssue[] = [];
    const keys = new Set(inputs.map(n => n.key));
    const holder = new Map<string, string>(), held = new Map<string, string[]>();
    for (const band of bands) {
        judge(band.kind, 'perspective', 'perspective', band.key, issues);
        const mine: string[] = []; held.set(band.key, mine);
        for (const member of band.members) {
            if (!keys.has(member)) continue;
            const first = holder.get(member);
            // (A member with two owners is refused when the file is opened, so this only guards the drawing.)
            if (!first) { holder.set(member, band.key); mine.push(member); }
        }
        if (!mine.length) issues.push({ code: 'DDN-SMAP-EMPTY', message: 'This perspective has no objectives', key: band.key });
    }
    for (const n of inputs) {
        judge(n.kind, 'objective', 'objective', n.key, issues);
        if (!holder.has(n.key)) issues.push({ code: 'DDN-SMAP-PERSPECTIVE', message: 'This objective is in no perspective: put it inside one; it is drawn under the map', key: n.key, error: true });
    }
    const seen = new Set<string>(), kept: SmapLinkInput[] = [];
    for (const link of links) {
        if (!keys.has(link.from) || !keys.has(link.to)) continue;
        if (link.from === link.to) { issues.push({ code: 'DDN-SMAP-SELF', message: 'An objective cannot be a hypothesis for itself: this link is not drawn and not counted', key: link.key ?? link.from, error: true }); continue; }
        const id = link.from + '\u0000' + link.to;
        if (seen.has(id)) { issues.push({ code: 'DDN-SMAP-DUPLICATE', message: 'This hypothesis is written twice; it is drawn and counted once', key: link.key ?? link.from }); continue; }
        seen.add(id); kept.push(link);
        if (!clean(link.hypothesis)) issues.push({ code: 'DDN-SMAP-HYPOTHESIS', message: 'This link has no hypothesis text: say in words what you believe, because a bare arrow can be read as proven', key: link.key ?? link.from, incomplete: true });
    }
    const touched = new Set<string>();
    for (const link of kept) { touched.add(link.from); touched.add(link.to); }
    if (inputs.length >= 2) for (const n of inputs) if (!touched.has(n.key)) issues.push({ code: 'DDN-SMAP-ORPHAN', message: 'This objective has no hypothesis in or out: link it to another objective or remove it', key: n.key });
    const objectives: SmapObjective[] = inputs.map((n, index) => ({ key: n.key, title: n.title, owner: clean(n.owner), note: clean(n.note), perspective: holder.get(n.key), index }));
    const result: SmapLink[] = kept.map(l => ({ key: l.key ?? l.from + '\u0000' + l.to, from: l.from, to: l.to, hypothesis: clean(l.hypothesis), strength: clean(l.strength), opposite: seen.has(l.to + '\u0000' + l.from) }));
    return { bands: bands.map(b => ({ key: b.key, title: b.title, objectives: held.get(b.key) ?? [] })), objectives, loose: objectives.filter(o => !o.perspective).map(o => o.key), links: result, issues };
}
