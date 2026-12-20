/**
 * adr.log@1 (catalogue C087): the records, the supersession links and the checks of one architecture decision log, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view option adr_log (the name of the log), records (objects with x_adr: number, status, date, context, decision, alternatives, rationale, consequences) and links
 * (sysml.trace connectors written from the NEWER record to the OLDER record it replaces). The log records what was written: it never decides, never edits a historical record and never judges a decision.
 * The only derived values are the caption counts and the link numbers. The rules are in standard/codex/ADR-RULES.md.
 */
export const ADR_STATUSES = ['proposed', 'accepted', 'rejected', 'deprecated', 'superseded'] as const;
/** The order of the caption. */
export const ADR_CAPTION_ORDER = ['accepted', 'proposed', 'rejected', 'deprecated', 'superseded'] as const;
export interface AdrRecordInput { readonly key: string; readonly title: string; readonly number?: unknown; readonly status?: unknown; readonly date?: unknown; readonly context?: unknown; readonly decision?: unknown; readonly alternatives?: unknown; readonly rationale?: unknown; readonly consequences?: unknown }
export interface AdrLinkInput { readonly key?: string; readonly from: string; readonly to: string }
export type AdrCode = 'DDN-ADR-LOG' | 'DDN-ADR-STATUS' | 'DDN-ADR-FIELD' | 'DDN-ADR-SUPERSEDE' | 'DDN-ADR-DUPLICATE' | 'DDN-ADR-EMPTY';
/** `incomplete` marks something only missing (the log name, a status): a warning while drafting, an error in a review. `error` marks a wrong value. An issue with no key belongs to the whole view. */
export interface AdrIssue { readonly code: AdrCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
export interface AdrRecord { readonly key: string; readonly title: string; readonly number: string; readonly status: string; readonly date: string; readonly context: string; readonly decision: string; readonly alternatives: readonly string[]; readonly rationale: string; readonly consequences: string; /** The number as written, else the title. */ readonly name: string }
export interface AdrLink { readonly key: string; readonly from: string; readonly to: string; /** From 1, in the order written; a repeated link takes no number. */ readonly number: number }
export interface AdrResult { readonly records: readonly AdrRecord[]; readonly links: readonly AdrLink[]; readonly issues: readonly AdrIssue[] }

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
const same = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
/** The alternatives: split at every semicolon, each item trimmed, empty items dropped. */
export const adrItems = (value: unknown): string[] => typeof value === 'string' ? value.split(';').map(s => s.trim()).filter(Boolean) : [];
export function computeAdr(inputs: readonly AdrRecordInput[], links: readonly AdrLinkInput[], log: unknown, known: ReadonlySet<string> = new Set()): AdrResult {
    const issues: AdrIssue[] = [];
    const records: AdrRecord[] = inputs.map(s => {
        const number = clean(s.number), status = clean(s.status), r = { key: s.key, title: s.title, number, status, date: clean(s.date), context: clean(s.context), decision: clean(s.decision), alternatives: adrItems(s.alternatives), rationale: clean(s.rationale), consequences: clean(s.consequences), name: number || s.title };
        if (!status) issues.push({ code: 'DDN-ADR-STATUS', message: 'This record has no status', key: s.key, incomplete: true });
        else if (!(ADR_STATUSES as readonly string[]).includes(status)) issues.push({ code: 'DDN-ADR-STATUS', message: `The status "${status}" is not one of proposed, accepted, rejected, deprecated, superseded`, key: s.key, error: true });
        if (['accepted', 'rejected', 'deprecated', 'superseded'].includes(status) && !r.decision) issues.push({ code: 'DDN-ADR-FIELD', message: `A ${status} record with no decision text`, key: s.key });
        if (!r.context) issues.push({ code: 'DDN-ADR-FIELD', message: 'A record with no context', key: s.key });
        return r;
    });
    const seen = new Map<string, string>();
    for (const r of records) if (r.number) { const n = same(r.number); if (seen.has(n)) issues.push({ code: 'DDN-ADR-DUPLICATE', message: `The record number ${r.number} is used twice`, key: r.key }); else seen.set(n, r.key); }
    const ids = new Set(records.map(r => r.key)), pairs = new Set<string>(), next = new Map<string, string[]>(), kept: AdrLink[] = [];
    const reaches = (a: string, b: string): boolean => { const todo = [a], visited = new Set<string>(); while (todo.length) { const x = todo.pop()!; if (x === b) return true; if (visited.has(x)) continue; visited.add(x); todo.push(...(next.get(x) ?? [])); } return false; };
    for (const link of links) {
        const at = link.key ?? link.from, bad = (message: string) => issues.push({ code: 'DDN-ADR-SUPERSEDE', message: message + ': this link is not drawn and not counted', key: at, error: true });
        if (!ids.has(link.from) || !ids.has(link.to)) { if (known.has(link.from) && known.has(link.to)) bad('A supersession link must join two records'); continue; }
        if (link.from === link.to) { bad('A record cannot supersede itself'); continue; }
        const id = link.from + '\u0000' + link.to;
        if (pairs.has(id)) { issues.push({ code: 'DDN-ADR-DUPLICATE', message: 'This link is written twice; it is drawn and counted once', key: at }); continue; }
        if (reaches(link.to, link.from)) { bad('This link closes a cycle of supersessions'); continue; }
        pairs.add(id); next.set(link.from, [...(next.get(link.from) ?? []), link.to]); kept.push({ key: link.key ?? id, from: link.from, to: link.to, number: kept.length + 1 });
    }
    const old = new Set(kept.map(l => l.to));
    for (const r of records) {
        if (old.has(r.key) && r.status && r.status !== 'superseded') issues.push({ code: 'DDN-ADR-SUPERSEDE', message: `This record is superseded by a link but its status is ${r.status}, not superseded`, key: r.key });
        if (r.status === 'superseded' && !old.has(r.key)) issues.push({ code: 'DDN-ADR-SUPERSEDE', message: 'The status is superseded but no link supersedes this record', key: r.key });
    }
    if (!records.length) issues.push({ code: 'DDN-ADR-EMPTY', message: 'No record is written' });
    if (!clean(log)) issues.push({ code: 'DDN-ADR-LOG', message: 'No log name is written', incomplete: true });
    return { records, links: kept, issues };
}
/** "6 records: 3 accepted, 1 proposed" ("1 record"); a count of zero is left out and a record with another or no status is in the first number only. */
export function adrCaption(result: AdrResult): string {
    const n = result.records.length, parts = ADR_CAPTION_ORDER.map(s => [s, result.records.filter(r => r.status === s).length] as const).filter(([, c]) => c).map(([s, c]) => `${c} ${s}`);
    return `${n} ${n === 1 ? 'record' : 'records'}${parts.length ? ': ' + parts.join(', ') : ''}`;
}
