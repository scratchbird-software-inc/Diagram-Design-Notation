/**
 * dmaic.project@1 (catalogue C060): the placing, the checks and the figures of one DMAIC project record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: five phases (a container each, with x_dmaic.phase and an optional review gate), the entries written
 * inside them (objects, each with an optional x_dmaic.note and kind, and on a measure entry a baseline, a target and a unit). Nothing is computed:
 * the baseline and the target are shown as written. The rules are in standard/codex/DMAIC-RULES.md.
 */

export type DmaicPhase = 'define' | 'measure' | 'analyze' | 'improve' | 'control';
/** The five phases, in the order of the project: Define, Measure, Analyze, Improve, Control. */
export const DMAIC_PHASES: readonly DmaicPhase[] = ['define', 'measure', 'analyze', 'improve', 'control'];
export type DmaicKind = 'artifact' | 'measure' | 'analysis' | 'action' | 'evidence';
export const DMAIC_KINDS: readonly DmaicKind[] = ['artifact', 'measure', 'analysis', 'action', 'evidence'];
export type DmaicGate = 'open' | 'passed';

export interface DmaicContainerInput { readonly key: string; readonly title: string; readonly phase?: unknown; readonly gate?: unknown; readonly gateNote?: unknown; readonly members: readonly string[] }
export interface DmaicEntryInput { readonly key: string; readonly title: string; readonly note?: unknown; readonly kind?: unknown; readonly baseline?: unknown; readonly target?: unknown; readonly unit?: unknown }
/** `incomplete` marks something that is only missing (a phase name): a warning while the file is a draft, an error in a review. */
export interface DmaicIssue { readonly code: 'DDN-DMAIC-PHASE' | 'DDN-DMAIC-EMPTY' | 'DDN-DMAIC-ORDER' | 'DDN-DMAIC-NUMBER' | 'DDN-DMAIC-EVIDENCE'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface DmaicEntry {
    readonly key: string; readonly title: string;
    /** The note as written (trimmed), or '' when none. */
    readonly note: string;
    /** The kind, or '' when none (or not one of the five). */
    readonly kind: DmaicKind | '';
    /** Measure entries only: the numbers as written, when they are numbers, and the unit (trimmed), '' when none. */
    readonly baseline?: number; readonly target?: number; readonly unit: string;
}
export interface DmaicPhaseResult {
    readonly phase: DmaicPhase;
    /** The entries in the order written (the entries of every container that names this phase, in the order those containers are written). */
    readonly entries: readonly DmaicEntry[];
    /** The review at the end of the phase. Open unless the first container of the phase says passed. The gate of Control is not read (always open). */
    readonly gate: DmaicGate;
    readonly gateNote: string;
}
export interface DmaicResult {
    /** Always five, in the order of the project. */
    readonly phases: readonly DmaicPhaseResult[];
    /** Entries that are in no phase, in the order written: they are listed under the picture. */
    readonly unplaced: readonly DmaicEntry[];
    readonly issues: readonly DmaicIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const known = (value: string): value is DmaicPhase => (DMAIC_PHASES as readonly string[]).includes(value);
const given = (value: unknown): boolean => value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '');
/** A number as written by the author: a finite number (a text such as "12" is not one). */
export const dmaicNumber = (value: unknown): number | undefined => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
/** The phase titles. */
export function dmaicPhaseTitle(phase: DmaicPhase): string { return phase === 'define' ? 'Define' : phase === 'measure' ? 'Measure' : phase === 'analyze' ? 'Analyze' : phase === 'improve' ? 'Improve' : 'Control'; }
/** A number as the drawing writes it: the shortest decimal that reads back as the same number, no thousands separators. */
export const dmaicFigure = (value: number): string => String(value);
/** The text of a measure entry: "12.5 -> 8 min", "Baseline 12.5 min" or "Target 8 min", with the unit after the numbers; '' when it has no number. */
export function dmaicMeasureText(entry: Pick<DmaicEntry, 'baseline' | 'target' | 'unit'>): string {
    const { baseline, target, unit } = entry;
    const text = baseline !== undefined && target !== undefined ? `${dmaicFigure(baseline)} -> ${dmaicFigure(target)}` : baseline !== undefined ? `Baseline ${dmaicFigure(baseline)}` : target !== undefined ? `Target ${dmaicFigure(target)}` : '';
    return text && unit ? `${text} ${unit}` : text;
}

export function computeDmaic(containers: readonly DmaicContainerInput[], entries: readonly DmaicEntryInput[]): DmaicResult {
    const issues: DmaicIssue[] = [];
    const built = new Map<string, DmaicEntry>();
    const placedIn = new Map<string, DmaicPhase>(), inContainer = new Set<string>(), claimed = new Map<DmaicPhase, DmaicContainerInput>();
    const held = new Map<DmaicPhase, DmaicEntry[]>(DMAIC_PHASES.map(p => [p, []] as const));
    for (const container of containers) {
        const written = clean(container.phase);
        let phase: DmaicPhase | undefined;
        if (!written) issues.push({ code: 'DDN-DMAIC-PHASE', message: 'A phase needs x_dmaic.phase: define, measure, analyze, improve or control', key: container.key, incomplete: true });
        else if (!known(written)) issues.push({ code: 'DDN-DMAIC-PHASE', message: `"${written}" is not a DMAIC phase: use define, measure, analyze, improve or control`, key: container.key });
        else if (claimed.has(written)) { issues.push({ code: 'DDN-DMAIC-PHASE', message: `Two containers are the ${written} phase; their entries are drawn together in it`, key: container.key }); phase = written; }
        else { claimed.set(written, container); phase = written; }
        for (const member of container.members) {
            const input = entries.find(e => e.key === member);
            if (!input) continue;
            if (inContainer.has(member)) { issues.push({ code: 'DDN-DMAIC-PHASE', message: 'An entry can be in only one phase', key: container.key }); continue; }
            inContainer.add(member);
            const entry = buildEntry(input, issues);
            built.set(member, entry);
            if (phase) { held.get(phase)!.push(entry); placedIn.set(member, phase); }
        }
    }
    const unplaced: DmaicEntry[] = [];
    for (const input of entries) {
        if (placedIn.has(input.key)) continue;
        const entry = built.get(input.key) ?? buildEntry(input, issues);
        unplaced.push(entry);
        // An entry inside a container that could not be placed is already reported through that container.
        if (!inContainer.has(input.key)) issues.push({ code: 'DDN-DMAIC-PHASE', message: 'This entry is in no phase; it is listed under the picture', key: input.key, incomplete: true });
    }
    const phases: DmaicPhaseResult[] = DMAIC_PHASES.map(phase => {
        const owner = claimed.get(phase);
        // The gate is the review at the end of a phase; Control has no phase after it, so its gate is not read.
        const passed = phase !== 'control' && owner !== undefined && clean(owner.gate) === 'passed';
        return { phase, entries: held.get(phase)!, gate: passed ? 'passed' : 'open', gateNote: phase !== 'control' && owner ? clean(owner.gateNote) : '' };
    });
    for (const { phase, entries: list } of phases) if (!list.length) issues.push({ code: 'DDN-DMAIC-EMPTY', message: `The ${phase} phase has no entries`, ...(claimed.has(phase) ? { key: claimed.get(phase)!.key } : {}) });
    phases.forEach((p, i) => {
        if (p.gate !== 'passed') return;
        const key = claimed.get(p.phase)!.key, earlier = phases.slice(0, i).find(q => q.gate === 'open');
        if (earlier) issues.push({ code: 'DDN-DMAIC-ORDER', message: `The ${p.phase} gate is passed but the ${earlier.phase} gate is still open`, key });
        if (!p.entries.some(e => e.kind === 'evidence' || e.kind === 'artifact')) issues.push({ code: 'DDN-DMAIC-EVIDENCE', message: `The ${p.phase} gate is passed but the phase has no entry of kind evidence or artifact to review`, key });
    });
    return { phases, unplaced, issues };
}

function buildEntry(input: DmaicEntryInput, issues: DmaicIssue[]): DmaicEntry {
    const written = clean(input.kind), kind = (DMAIC_KINDS as readonly string[]).includes(written) ? written as DmaicKind : '';
    const base = { key: input.key, title: input.title, note: clean(input.note), kind } as const;
    if (kind !== 'measure') return { ...base, unit: '' };
    const baseline = dmaicNumber(input.baseline), target = dmaicNumber(input.target);
    for (const [name, raw, value] of [['baseline', input.baseline, baseline], ['target', input.target, target]] as const)
        if (given(raw) && value === undefined) issues.push({ code: 'DDN-DMAIC-NUMBER', message: `${input.title}: the ${name} must be a number`, key: input.key });
    return { ...base, ...(baseline !== undefined ? { baseline } : {}), ...(target !== undefined ? { target } : {}), unit: clean(input.unit) };
}
