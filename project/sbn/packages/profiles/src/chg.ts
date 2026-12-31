/**
 * chg.log@1 (catalogue C114): the rows, the criteria tallies, the approval records, the status counts and the checks of one change log, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view options chg_log (the name of the log) and chg_note, and the changes (objects with x_chg: kind, id, type, affected, plan, criteria, met, approvals, status, outcome,
 * result, note). The log only writes down what was written: an approval record is only a written record of someone's decision, never an authorisation; nothing here approves, blocks, performs or schedules a change or judges
 * whether a change was good. The only derived values are the row numbers, the tally "p of n" of each change and the caption. The rules are in standard/codex/CHG-RULES.md.
 */
import { pmList, pmSame } from './pm.js';
export const CHG_KIND = 'change';
export const CHG_STATUSES = ['proposed', 'approved', 'scheduled', 'implemented', 'closed', 'cancelled'] as const;
export const CHG_OUTCOMES = ['successful', 'partial', 'failed', 'rolled back'] as const;
export const CHG_DECISIONS = ['approved', 'rejected', 'deferred'] as const;
export interface ChgInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly id?: unknown; readonly type?: unknown; readonly affected?: unknown; readonly plan?: unknown; readonly criteria?: unknown; readonly met?: unknown; readonly approvals?: unknown; readonly status?: unknown; readonly outcome?: unknown; readonly result?: unknown; readonly note?: unknown }
export type ChgCode = 'DDN-CHG-LOG' | 'DDN-CHG-KIND' | 'DDN-CHG-STATUS' | 'DDN-CHG-OUTCOME' | 'DDN-CHG-APPROVAL' | 'DDN-CHG-MET' | 'DDN-CHG-NOAPPROVAL' | 'DDN-CHG-REJECTED' | 'DDN-CHG-OUTCOMEEARLY' | 'DDN-CHG-CLOSED' | 'DDN-CHG-PLAN' | 'DDN-CHG-AFFECTED' | 'DDN-CHG-DUPLICATE' | 'DDN-CHG-EMPTY';
/** `incomplete` marks something that is only missing (the log name): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface ChgIssue { readonly code: ChgCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
/** One approval record. `who` and `decision` are empty when the record does not parse (then `text` is all that is drawn); `known` is true when the decision is one of the three words. */
export interface ChgApproval { readonly text: string; readonly who: string; readonly decision: string; readonly parsed: boolean; readonly known: boolean }
export interface ChgRow {
    readonly key: string; readonly number: number; readonly title: string; readonly id: string; readonly type: string; readonly affected: readonly string[]; readonly plan: string;
    /** The criteria in the order written, each with whether a met item matches it. */
    readonly criteria: readonly { readonly text: string; readonly met: boolean }[];
    /** The met items that match no criteria item, in the order written. */
    readonly extras: readonly string[];
    /** The number of criteria that are met (p). The number of criteria is criteria.length (n). */
    readonly met: number;
    readonly approvals: readonly ChgApproval[];
    readonly status: string; readonly statusKnown: boolean; readonly outcome: string; readonly outcomeKnown: boolean; readonly result: string; readonly note: string;
}
export interface ChgResult { readonly rows: readonly ChgRow[]; readonly counts: readonly number[]; readonly issues: readonly ChgIssue[] }
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
const LATE = ['scheduled', 'implemented', 'closed'], EARLY = ['proposed', 'approved', 'scheduled', 'cancelled'];
export function computeChg(inputs: readonly ChgInput[], log: unknown): ChgResult {
    const issues: ChgIssue[] = [], counts: number[] = CHG_STATUSES.map(() => 0), seen = new Set<string>();
    if (!clean(log)) issues.push({ code: 'DDN-CHG-LOG', message: 'No log name is written (chg_log)', incomplete: true });
    const rows: ChgRow[] = inputs.map((s, i) => {
        const kind = clean(s.kind), status = clean(s.status), outcome = clean(s.outcome), id = clean(s.id), plan = clean(s.plan), affected = pmList(s.affected);
        const bad = (code: ChgCode, message: string) => issues.push({ code, message, key: s.key, error: true }), warn = (code: ChgCode, message: string) => issues.push({ code, message, key: s.key });
        if (kind && kind !== CHG_KIND) bad('DDN-CHG-KIND', 'The kind of a change must be change');
        const statusKnown = (CHG_STATUSES as readonly string[]).includes(status), outcomeKnown = (CHG_OUTCOMES as readonly string[]).includes(outcome);
        if (status && !statusKnown) bad('DDN-CHG-STATUS', `The status "${status}" is not one of ${CHG_STATUSES.join(', ')}`);
        if (outcome && !outcomeKnown) bad('DDN-CHG-OUTCOME', `The outcome "${outcome}" is not one of ${CHG_OUTCOMES.join(', ')}`);
        if (statusKnown) counts[CHG_STATUSES.indexOf(status as (typeof CHG_STATUSES)[number])]!++;
        const have = new Set(pmList(s.met).map(pmSame)), list = pmList(s.criteria), wanted = new Set(list.map(pmSame));
        const criteria = list.map(text => ({ text, met: have.has(pmSame(text)) })), extras = pmList(s.met).filter(t => !wanted.has(pmSame(t)));
        for (const t of extras) warn('DDN-CHG-MET', `The met item "${t}" matches no criteria item`);
        const approvals: ChgApproval[] = pmList(s.approvals).map(text => {
            const at = text.lastIndexOf(':'), who = at < 0 ? '' : text.slice(0, at).trim(), decision = at < 0 ? '' : text.slice(at + 1).trim(), parsed = !!who && !!decision, known = parsed && (CHG_DECISIONS as readonly string[]).includes(decision);
            if (!parsed) bad('DDN-CHG-APPROVAL', `The approval record "${text}" is not of the form Who: decision`);
            else if (!known) bad('DDN-CHG-APPROVAL', `The decision "${decision}" is not one of ${CHG_DECISIONS.join(', ')}`);
            return { text, who, decision, parsed, known };
        });
        const decided = (word: string) => approvals.some(a => a.known && a.decision === word);
        if (LATE.includes(status) && !decided('approved')) warn('DDN-CHG-NOAPPROVAL', `Status ${status} with no recorded approval`);
        if (LATE.includes(status) && decided('rejected')) warn('DDN-CHG-REJECTED', `Status ${status} with a rejected record`);
        if (outcome && EARLY.includes(status)) warn('DDN-CHG-OUTCOMEEARLY', `An outcome on a change whose status is ${status}`);
        if (status === 'closed' && !outcome) warn('DDN-CHG-CLOSED', 'Closed with no outcome');
        if (!plan) warn('DDN-CHG-PLAN', 'This change has no plan');
        if (!affected.length) warn('DDN-CHG-AFFECTED', 'This change has no affected objects');
        if (id) { const k = pmSame(id); if (seen.has(k)) warn('DDN-CHG-DUPLICATE', `The change identifier ${id} is used twice`); else seen.add(k); }
        return { key: s.key, number: i + 1, title: clean(s.title), id, type: clean(s.type), affected, plan, criteria, extras, met: criteria.filter(c => c.met).length, approvals, status, statusKnown, outcome, outcomeKnown, result: clean(s.result), note: clean(s.note) };
    });
    if (!rows.length) issues.push({ code: 'DDN-CHG-EMPTY', message: 'No change is written' });
    return { rows, counts, issues };
}
/** "8 changes: proposed 1, approved 1, scheduled 1, implemented 2, closed 2, cancelled 1": one count for each status in the fixed order, written `name x`, zero counts left out ("1 change"); a change with a missing or unknown status is in the first number only. */
export function chgCaption(result: ChgResult): string {
    const n = result.rows.length, parts = CHG_STATUSES.map((s, i) => result.counts[i] ? `${s} ${result.counts[i]}` : '').filter(Boolean);
    return `${n} ${n === 1 ? 'change' : 'changes'}${parts.length ? ': ' + parts.join(', ') : ''}`;
}
