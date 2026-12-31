/**
 * pdca.cycle@1 (catalogue C059): the placing, the checks and the figures of one turn of a PDCA or PDSA cycle, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: four stages (a container each, with x_pdca.stage), the entries written inside them (objects, each with
 * an optional x_pdca.note, and in the Check stage a measure, a target, an observed value and a direction, in the Act stage a decision). The only derived
 * value is met or not met for a Check entry that has both numbers. The rules are in standard/codex/PDCA-RULES.md.
 */

export type PdcaStage = 'plan' | 'do' | 'check' | 'act';
/** The four stages, in the order of the loop: Plan, Do, Check (Study), Act. */
export const PDCA_STAGES: readonly PdcaStage[] = ['plan', 'do', 'check', 'act'];
export const PDCA_DECISIONS: readonly string[] = ['adopt', 'adapt', 'abandon'];
export type PdcaVariant = 'pdca' | 'pdsa';

export interface PdcaContainerInput { readonly key: string; readonly title: string; readonly stage?: unknown; readonly members: readonly string[] }
export interface PdcaEntryInput {
    readonly key: string; readonly title: string; readonly note?: unknown; readonly measure?: unknown;
    readonly target?: unknown; readonly observed?: unknown; readonly direction?: unknown; readonly decision?: unknown;
}
/** `incomplete` marks something that is only missing (a stage name): a warning while the file is a draft, an error in a review. */
export interface PdcaIssue { readonly code: 'DDN-PDCA-STAGE' | 'DDN-PDCA-EMPTY' | 'DDN-PDCA-MEASURE' | 'DDN-PDCA-NUMBER' | 'DDN-PDCA-DECISION'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface PdcaEntry {
    readonly key: string; readonly title: string;
    /** The note as written (trimmed), or '' when none. */
    readonly note: string;
    /** Check stage only: the measure as written (trimmed), '' when none. */
    readonly measure: string;
    /** Check stage only: the numbers, when they are numbers. */
    readonly target?: number; readonly observed?: number;
    readonly direction: 'higher' | 'lower';
    /** Check stage only, and only when both numbers are present: the one derived mark. */
    readonly verdict?: 'met' | 'not met';
    /** Act stage only: the decision word as written (trimmed), '' when none. */
    readonly decision: string;
}
export interface PdcaStageResult { readonly stage: PdcaStage; /** The entries in the order written (the entries of every container that names this stage, in the order those containers are written). */ readonly entries: readonly PdcaEntry[] }
export interface PdcaResult {
    /** Always four, in the order of the loop. */
    readonly stages: readonly PdcaStageResult[];
    /** Entries that are in no stage, in the order written: they are listed under the picture. */
    readonly unplaced: readonly PdcaEntry[];
    readonly issues: readonly PdcaIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const known = (value: string): value is PdcaStage => (PDCA_STAGES as readonly string[]).includes(value);
const given = (value: unknown): boolean => value !== undefined && value !== null && !(typeof value === 'string' && value.trim() === '');
/** A number as written by the author: a finite number (a text such as "80" is not one). */
export const pdcaNumber = (value: unknown): number | undefined => typeof value === 'number' && Number.isFinite(value) ? value : undefined;
/** The stage titles: the third is Check, or Study in a PDSA cycle. */
export function pdcaStageTitle(stage: PdcaStage, variant: PdcaVariant): string { return stage === 'plan' ? 'Plan' : stage === 'do' ? 'Do' : stage === 'check' ? (variant === 'pdsa' ? 'Study' : 'Check') : 'Act'; }
/** The mark of a Check entry: observed against target in the direction that is better. */
export function pdcaVerdict(target: number, observed: number, direction: 'higher' | 'lower'): 'met' | 'not met' { return (direction === 'lower' ? observed <= target : observed >= target) ? 'met' : 'not met'; }
/** A number as the drawing writes it: the shortest decimal that reads back as the same number, no thousands separators. */
export const pdcaFigure = (value: number): string => String(value);

export function computePdca(containers: readonly PdcaContainerInput[], entries: readonly PdcaEntryInput[]): PdcaResult {
    const issues: PdcaIssue[] = [];
    const built = new Map<string, PdcaEntry>();
    const placedIn = new Map<string, PdcaStage>(), inContainer = new Set<string>(), claimed = new Map<PdcaStage, string>();
    const held = new Map<PdcaStage, PdcaEntry[]>(PDCA_STAGES.map(s => [s, []] as const));
    for (const container of containers) {
        const written = clean(container.stage);
        let stage: PdcaStage | undefined;
        if (!written) issues.push({ code: 'DDN-PDCA-STAGE', message: 'A stage needs x_pdca.stage: plan, do, check or act', key: container.key, incomplete: true });
        else if (!known(written)) issues.push({ code: 'DDN-PDCA-STAGE', message: `"${written}" is not a PDCA stage: use plan, do, check or act`, key: container.key });
        else if (claimed.has(written)) { issues.push({ code: 'DDN-PDCA-STAGE', message: `Two containers are the ${written} stage; their entries are drawn together in it`, key: container.key }); stage = written; }
        else { claimed.set(written, container.key); stage = written; }
        for (const member of container.members) {
            const input = entries.find(e => e.key === member);
            if (!input) continue;
            if (inContainer.has(member)) { issues.push({ code: 'DDN-PDCA-STAGE', message: 'An entry can be in only one stage', key: container.key }); continue; }
            inContainer.add(member);
            const entry = buildEntry(input, stage, issues);
            built.set(member, entry);
            if (stage) { held.get(stage)!.push(entry); placedIn.set(member, stage); }
        }
    }
    const unplaced: PdcaEntry[] = [];
    for (const input of entries) {
        if (placedIn.has(input.key)) continue;
        const entry = built.get(input.key) ?? buildEntry(input, undefined, issues);
        unplaced.push(entry);
        // An entry inside a container that could not be placed is already reported through that container.
        if (!inContainer.has(input.key)) issues.push({ code: 'DDN-PDCA-STAGE', message: 'This entry is in no stage; it is listed under the picture', key: input.key, incomplete: true });
    }
    const stages = PDCA_STAGES.map(stage => ({ stage, entries: held.get(stage)! as readonly PdcaEntry[] }));
    for (const { stage, entries: list } of stages) if (!list.length) issues.push({ code: 'DDN-PDCA-EMPTY', message: `The ${stage} stage has no entries`, ...(claimed.has(stage) ? { key: claimed.get(stage)! } : {}) });
    return { stages, unplaced, issues };
}

function buildEntry(input: PdcaEntryInput, stage: PdcaStage | undefined, issues: PdcaIssue[]): PdcaEntry {
    const direction = clean(input.direction) === 'lower' ? 'lower' : 'higher';
    const base = { key: input.key, title: input.title, note: clean(input.note), direction } as const;
    if (stage === 'check') {
        const target = pdcaNumber(input.target), observed = pdcaNumber(input.observed);
        for (const [name, raw, value] of [['target', input.target, target], ['observed', input.observed, observed]] as const)
            if (given(raw) && value === undefined) issues.push({ code: 'DDN-PDCA-NUMBER', message: `${input.title}: the ${name} must be a number`, key: input.key });
        if ((given(input.target) && !given(input.observed)) || (!given(input.target) && given(input.observed)))
            issues.push({ code: 'DDN-PDCA-MEASURE', message: `${input.title}: a target and an observed value go together; the mark met or not met needs both`, key: input.key });
        return { ...base, measure: clean(input.measure), ...(target !== undefined ? { target } : {}), ...(observed !== undefined ? { observed } : {}), ...(target !== undefined && observed !== undefined ? { verdict: pdcaVerdict(target, observed, direction) } : {}), decision: '' };
    }
    if (stage === 'act') {
        const decision = clean(input.decision);
        if (decision && !PDCA_DECISIONS.includes(decision)) issues.push({ code: 'DDN-PDCA-DECISION', message: `${input.title}: the decision "${decision}" is not adopt, adapt or abandon`, key: input.key });
        return { ...base, measure: '', decision };
    }
    return { ...base, measure: '', decision: '' };
}
