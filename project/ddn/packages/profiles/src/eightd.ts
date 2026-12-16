/**
 * eightd.report@1 (catalogue C061): the placing, the checks and the figures of one Eight Disciplines (8D) report, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: eight disciplines (a container each, with x_eightd.discipline and a status), the entries written inside them
 * (objects, each with an optional x_eightd.note, kind and owner, and on a cause entry a verified mark). The only derived values are the number of disciplines
 * done and the number of causes verified. The rules are in standard/codex/EIGHTD-RULES.md. It records an investigation; it proves nothing about a fix.
 */

export type EightdDiscipline = 'd1' | 'd2' | 'd3' | 'd4' | 'd5' | 'd6' | 'd7' | 'd8';
/** The eight disciplines, in the order of the report. */
export const EIGHTD_DISCIPLINES: readonly EightdDiscipline[] = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7', 'd8'];
export type EightdKind = 'member' | 'fact' | 'containment' | 'cause' | 'action' | 'validation' | 'prevention';
export const EIGHTD_KINDS: readonly EightdKind[] = ['member', 'fact', 'containment', 'cause', 'action', 'validation', 'prevention'];
export type EightdStatus = 'open' | 'active' | 'done';

export interface EightdContainerInput { readonly key: string; readonly title: string; readonly discipline?: unknown; readonly status?: unknown; readonly members: readonly string[] }
export interface EightdEntryInput { readonly key: string; readonly title: string; readonly note?: unknown; readonly kind?: unknown; readonly owner?: unknown; readonly verified?: unknown }
/** `incomplete` marks something that is only missing (a discipline name): a warning while the file is a draft, an error in a review. */
export interface EightdIssue { readonly code: 'DDN-8D-DISCIPLINE' | 'DDN-8D-EMPTY' | 'DDN-8D-ORDER' | 'DDN-8D-CAUSE' | 'DDN-8D-VALIDATION' | 'DDN-8D-MEMBER'; readonly message: string; readonly key?: string; readonly incomplete?: boolean }
export interface EightdEntry {
    readonly key: string; readonly title: string;
    /** The note as written (trimmed), or '' when none. */
    readonly note: string;
    /** The owner as written (trimmed), or '' when none. */
    readonly owner: string;
    /** The kind, or '' when none (or not one of the seven). */
    readonly kind: EightdKind | '';
    /** Cause entries only: true when verified is yes. */
    readonly verified: boolean;
}
export interface EightdDisciplineResult {
    readonly discipline: EightdDiscipline;
    /** The entries in the order written (the entries of every container that names this discipline, in the order those containers are written). */
    readonly entries: readonly EightdEntry[];
    /** The status of the first container of the discipline; open when none. */
    readonly status: EightdStatus;
}
export interface EightdResult {
    /** Always eight, in the order of the report. */
    readonly disciplines: readonly EightdDisciplineResult[];
    /** Entries that are in no discipline, in the order written: they are listed under the picture. */
    readonly unplaced: readonly EightdEntry[];
    /** How many disciplines are done. */
    readonly done: number;
    /** D4: the entries of kind cause, and how many of them are marked verified yes. */
    readonly causes: number; readonly verifiedCauses: number;
    readonly issues: readonly EightdIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const known = (value: string): value is EightdDiscipline => (EIGHTD_DISCIPLINES as readonly string[]).includes(value);
/** The plain name of a discipline, as drawn. */
export function eightdName(discipline: EightdDiscipline): string {
    return { d1: 'Team', d2: 'Problem', d3: 'Containment', d4: 'Causes', d5: 'Corrective actions', d6: 'Fix and validate', d7: 'Prevention', d8: 'Closure' }[discipline];
}
/** The one-line plain description under the name, as drawn. */
export function eightdDescription(discipline: EightdDiscipline): string {
    return { d1: 'Who is on the team', d2: 'What went wrong', d3: 'How customers stay protected', d4: 'Why it happened', d5: 'What will fix the causes', d6: 'Proof that the fix works', d7: 'How it will not come back', d8: 'Review and close' }[discipline];
}
/** "3 of 8 disciplines done". */
export const eightdDoneText = (done: number): string => `${done} of 8 disciplines done`;
/** "1 of 3 causes verified". */
export const eightdCauseText = (verified: number, causes: number): string => `${verified} of ${causes} ${causes === 1 ? 'cause' : 'causes'} verified`;

export function computeEightd(containers: readonly EightdContainerInput[], entries: readonly EightdEntryInput[]): EightdResult {
    const issues: EightdIssue[] = [];
    const built = new Map<string, EightdEntry>();
    const placedIn = new Map<string, EightdDiscipline>(), inContainer = new Set<string>(), claimed = new Map<EightdDiscipline, EightdContainerInput>();
    const held = new Map<EightdDiscipline, EightdEntry[]>(EIGHTD_DISCIPLINES.map(d => [d, []] as const));
    for (const container of containers) {
        const written = clean(container.discipline);
        let discipline: EightdDiscipline | undefined;
        if (!written) issues.push({ code: 'DDN-8D-DISCIPLINE', message: 'A discipline needs x_eightd.discipline: d1 to d8', key: container.key, incomplete: true });
        else if (!known(written)) issues.push({ code: 'DDN-8D-DISCIPLINE', message: `"${written}" is not a discipline: use d1, d2, d3, d4, d5, d6, d7 or d8`, key: container.key });
        else if (claimed.has(written)) { issues.push({ code: 'DDN-8D-DISCIPLINE', message: `Two containers are discipline ${written}; their entries are drawn together in it`, key: container.key }); discipline = written; }
        else { claimed.set(written, container); discipline = written; }
        for (const member of container.members) {
            const input = entries.find(e => e.key === member);
            if (!input) continue;
            if (inContainer.has(member)) { issues.push({ code: 'DDN-8D-DISCIPLINE', message: 'An entry can be in only one discipline', key: container.key }); continue; }
            inContainer.add(member);
            const entry = buildEntry(input);
            built.set(member, entry);
            if (discipline) { held.get(discipline)!.push(entry); placedIn.set(member, discipline); }
        }
    }
    const unplaced: EightdEntry[] = [];
    for (const input of entries) {
        if (placedIn.has(input.key)) continue;
        const entry = built.get(input.key) ?? buildEntry(input);
        unplaced.push(entry);
        // An entry inside a container that could not be placed is already reported through that container.
        if (!inContainer.has(input.key)) issues.push({ code: 'DDN-8D-DISCIPLINE', message: 'This entry is in no discipline; it is listed under the picture', key: input.key, incomplete: true });
    }
    const disciplines: EightdDisciplineResult[] = EIGHTD_DISCIPLINES.map(discipline => {
        const owner = claimed.get(discipline), written = owner ? clean(owner.status) : '';
        return { discipline, entries: held.get(discipline)!, status: written === 'active' || written === 'done' ? written : 'open' };
    });
    const at = (d: EightdDiscipline) => disciplines[EIGHTD_DISCIPLINES.indexOf(d)]!;
    for (const { discipline, entries: list, status } of disciplines)
        if (status !== 'open' && !list.length) issues.push({ code: 'DDN-8D-EMPTY', message: `Discipline ${discipline} is ${status} but has no entries`, key: claimed.get(discipline)!.key });
    disciplines.forEach((d, i) => {
        if (d.status !== 'done') return;
        const earlier = disciplines.slice(0, i).find(q => q.status !== 'done');
        if (earlier) issues.push({ code: 'DDN-8D-ORDER', message: `Discipline ${d.discipline} is done but ${earlier.discipline} is not`, key: claimed.get(d.discipline)!.key });
    });
    const causeEntries = at('d4').entries.filter(e => e.kind === 'cause');
    const verifiedCauses = causeEntries.filter(e => e.verified).length;
    if (at('d5').entries.some(e => e.kind === 'action') && !verifiedCauses) issues.push({ code: 'DDN-8D-CAUSE', message: 'Discipline d5 has actions but d4 has no cause marked verified yes: the actions rest on no verified cause', key: claimed.get('d5')!.key });
    if (at('d6').status === 'done' && !at('d6').entries.some(e => e.kind === 'validation')) issues.push({ code: 'DDN-8D-VALIDATION', message: 'Discipline d6 is done but has no entry of kind validation: completing the form does not prove the fix worked', key: claimed.get('d6')!.key });
    if (claimed.has('d1') && !at('d1').entries.some(e => e.kind === 'member')) issues.push({ code: 'DDN-8D-MEMBER', message: 'Discipline d1 has no entry of kind member', key: claimed.get('d1')!.key });
    return { disciplines, unplaced, done: disciplines.filter(d => d.status === 'done').length, causes: causeEntries.length, verifiedCauses, issues };
}

function buildEntry(input: EightdEntryInput): EightdEntry {
    const written = clean(input.kind), kind = (EIGHTD_KINDS as readonly string[]).includes(written) ? written as EightdKind : '';
    return { key: input.key, title: input.title, note: clean(input.note), owner: clean(input.owner), kind, verified: kind === 'cause' && clean(input.verified) === 'yes' };
}
