/**
 * dd.diamond@1 (catalogue C023): the columns, the numbers, the counts and the checks of one Double Diamond record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: phases (containers with x_dd kind phase and a phase word), records (objects with x_dd kind research, problem, concept or evidence,
 * and an optional round, source and note) held by a phase, and arrows (sysml.trace connectors written from the earlier record to the record it led to, with an optional x_dd.why).
 * The four phases are always drawn in the fixed order discover, define, develop, deliver. The only derived values are the caption counts and the arrow numbers (the order written).
 * Nothing here says that a phase is ready or finished, and no order is enforced: an arrow may go forward, skip a phase or go back (iteration). The rules are in standard/codex/DD-RULES.md.
 */

export const DD_PHASES = ['discover', 'define', 'develop', 'deliver'] as const;
export type DdPhase = typeof DD_PHASES[number];
export const DD_KINDS = ['research', 'problem', 'concept', 'evidence'] as const;
export type DdKind = typeof DD_KINDS[number];

export interface DdPhaseInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly phase?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface DdRecordInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly round?: unknown; readonly source?: unknown; readonly note?: unknown }
export interface DdLinkInput { readonly key?: string; readonly from: string; readonly to: string; readonly why?: unknown }
export type DdCode = 'DDN-DD-PHASE' | 'DDN-DD-KIND' | 'DDN-DD-SELF' | 'DDN-DD-DUPLICATE' | 'DDN-DD-WHY' | 'DDN-DD-EVIDENCE' | 'DDN-DD-ORPHAN';
/** `incomplete` marks something that is only missing (a kind, a why text): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. */
export interface DdIssue { readonly code: DdCode; readonly message: string; readonly key?: string; readonly incomplete?: boolean; readonly error?: boolean }
export interface DdColumn {
    /** The phase of a fixed column (index 0 to 3), or undefined for an extra column. */
    readonly phase: DdPhase | undefined;
    /** The key of the container drawn here, or undefined for a phase that was not written and for the "no phase" column. */
    readonly key: string | undefined;
    /** The title and the note of the container as written (empty when none). */
    readonly title: string;
    readonly note: string;
    /** `fixed`: one of the four; `unknown`: a phase word that is not one of the four; `repeat`: a phase written a second time; `loose`: records in no phase. */
    readonly role: 'fixed' | 'unknown' | 'repeat' | 'loose';
    /** True when the author wrote the phase (always true for an extra column). */
    readonly written: boolean;
    /** The records in this column, in the order written. */
    readonly records: readonly string[];
}
export interface DdRecord {
    readonly key: string;
    readonly title: string;
    /** The kind as written ('' when none). */
    readonly kind: string;
    readonly round: string;
    readonly source: string;
    readonly note: string;
    /** The index of the column that holds it in `columns`. */
    readonly column: number;
    /** The position in the order written, from 0. */
    readonly index: number;
}
export interface DdLink {
    readonly key: string;
    readonly from: string;
    readonly to: string;
    readonly why: string;
    /** From 1, in the order written; a repeated arrow takes no number. */
    readonly number: number;
}
export interface DdResult {
    /** The four fixed columns in the fixed order, then the extra columns in the order written. */
    readonly columns: readonly DdColumn[];
    /** In the order written. */
    readonly records: readonly DdRecord[];
    readonly links: readonly DdLink[];
    /** The number of different non-empty round texts as written. */
    readonly rounds: number;
    readonly issues: readonly DdIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "7 records, 8 arrows, 2 rounds" ("1 record", "1 arrow", "1 round" when the number is 1). */
export const ddCaption = (records: number, arrows: number, rounds: number): string => `${plural(records, 'record', 'records')}, ${plural(arrows, 'arrow', 'arrows')}, ${plural(rounds, 'round', 'rounds')}`;
/** The phase word with a capital letter, as drawn when the author wrote no title for it. */
export const ddPhaseName = (phase: DdPhase): string => phase.charAt(0).toUpperCase() + phase.slice(1);
/** The kind word with a capital letter, as drawn on a card. */
export const ddKindName = (kind: string): string => kind.charAt(0).toUpperCase() + kind.slice(1);

export function computeDd(phases: readonly DdPhaseInput[], inputs: readonly DdRecordInput[], links: readonly DdLinkInput[]): DdResult {
    const issues: DdIssue[] = [];
    const keys = new Set(inputs.map(n => n.key));
    const fixed = new Map<DdPhase, { input: DdPhaseInput; records: string[] }>();
    const extras: { input: DdPhaseInput; role: 'unknown' | 'repeat'; records: string[] }[] = [];
    const holder = new Map<string, number>();
    const taken = new Set<string>();
    const columns: DdColumn[] = [];
    for (const phase of phases) {
        const kind = typeof phase.kind === 'string' ? phase.kind.trim() : phase.kind;
        if (kind === undefined || kind === null || kind === '') issues.push({ code: 'DDN-DD-KIND', message: 'This phase has no kind: write x_dd.kind phase', key: phase.key, incomplete: true });
        else if (kind !== 'phase') issues.push({ code: 'DDN-DD-KIND', message: 'The kind of a phase must be phase', key: phase.key, error: true });
        const mine: string[] = [];
        for (const member of phase.members) {
            if (!keys.has(member) || taken.has(member)) continue;
            // (A member with two owners is refused when the file is opened, so this only guards the drawing.)
            taken.add(member); mine.push(member);
        }
        const word = clean(phase.phase), known = (DD_PHASES as readonly string[]).includes(word) ? word as DdPhase : undefined;
        if (!known) { issues.push(word ? { code: 'DDN-DD-PHASE', message: `The phase word "${word}" is not discover, define, develop or deliver: this phase is drawn after the four`, key: phase.key, error: true } : { code: 'DDN-DD-PHASE', message: 'This phase has no x_dd.phase: write discover, define, develop or deliver; it is drawn after the four', key: phase.key, incomplete: true }); extras.push({ input: phase, role: 'unknown', records: mine }); continue; }
        if (fixed.has(known)) { issues.push({ code: 'DDN-DD-PHASE', message: `The phase ${known} is written twice: the second one is drawn after the four`, key: phase.key, error: true }); extras.push({ input: phase, role: 'repeat', records: mine }); continue; }
        fixed.set(known, { input: phase, records: mine });
    }
    for (const word of DD_PHASES) {
        const found = fixed.get(word);
        columns.push({ phase: word, key: found?.input.key, title: found ? found.input.title : '', note: found ? clean(found.input.note) : '', role: 'fixed', written: !!found, records: found?.records ?? [] });
    }
    for (const extra of extras) columns.push({ phase: undefined, key: extra.input.key, title: extra.input.title, note: clean(extra.input.note), role: extra.role, written: true, records: extra.records });
    const loose = inputs.map(n => n.key).filter(k => !taken.has(k));
    if (loose.length) columns.push({ phase: undefined, key: undefined, title: '', note: '', role: 'loose', written: true, records: loose });
    columns.forEach((column, index) => { for (const k of column.records) holder.set(k, index); });
    const records: DdRecord[] = inputs.map((n, index) => ({ key: n.key, title: n.title, kind: clean(n.kind), round: clean(n.round), source: clean(n.source), note: clean(n.note), column: holder.get(n.key) ?? columns.length - 1, index }));
    for (const n of inputs) {
        const kind = clean(n.kind);
        if (!kind) issues.push({ code: 'DDN-DD-KIND', message: 'This record has no kind: write x_dd.kind research, problem, concept or evidence', key: n.key, incomplete: true });
        else if (!(DD_KINDS as readonly string[]).includes(kind)) issues.push({ code: 'DDN-DD-KIND', message: 'The kind of a record must be research, problem, concept or evidence', key: n.key, error: true });
        if (!taken.has(n.key)) issues.push({ code: 'DDN-DD-PHASE', message: 'This record is in no phase: put it inside one; it is drawn in a column marked No phase', key: n.key, error: true });
    }
    const deliver = fixed.get('deliver');
    if (deliver && deliver.records.length && !deliver.records.some(k => clean(inputs.find(n => n.key === k)?.kind) === 'evidence')) issues.push({ code: 'DDN-DD-EVIDENCE', message: 'The deliver phase has records but no evidence record: add what shows it worked', key: deliver.input.key });
    const seen = new Set<string>(), kept: DdLink[] = [];
    for (const link of links) {
        if (!keys.has(link.from) || !keys.has(link.to)) continue;
        if (link.from === link.to) { issues.push({ code: 'DDN-DD-SELF', message: 'A record cannot lead to itself: this arrow is not drawn and not counted', key: link.key ?? link.from, error: true }); continue; }
        const id = link.from + '\u0000' + link.to;
        if (seen.has(id)) { issues.push({ code: 'DDN-DD-DUPLICATE', message: 'This arrow is written twice; it is drawn and counted once', key: link.key ?? link.from }); continue; }
        seen.add(id);
        kept.push({ key: link.key ?? id, from: link.from, to: link.to, why: clean(link.why), number: kept.length + 1 });
        if (!clean(link.why)) issues.push({ code: 'DDN-DD-WHY', message: 'This arrow has no why text: say in words what led from one record to the other', key: link.key ?? link.from, incomplete: true });
    }
    const touched = new Set<string>();
    for (const link of kept) { touched.add(link.from); touched.add(link.to); }
    if (inputs.length >= 2) for (const n of inputs) if (!touched.has(n.key)) issues.push({ code: 'DDN-DD-ORPHAN', message: 'This record has no arrow in or out: connect it to another record or remove it', key: n.key });
    return { columns, records, links: kept, rounds: new Set(records.map(r => r.round).filter(Boolean)).size, issues };
}
