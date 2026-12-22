/**
 * sup.record@1 (catalogue C117): the commitments, the issues, the handoffs, the numbers, the matches and the checks of one supplier collaboration record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view options sup_record, sup_buyer, sup_supplier and sup_note, and the objects with x_sup (kind, id, party, due, status, evidence, agreed, raised, commitment, from,
 * to, time, note). The record only writes down what the two sides wrote: it never executes or interprets a contract, never handles payments, never qualifies or ranks a supplier, and a confirmation (agreed) is only
 * a written record that a side said it agrees. The only derived values are the numbers C1, I1, H1, the Concerns matches and the caption. The rules are in standard/codex/SUP-RULES.md.
 */
import { pmClean as clean, pmSame } from './pm.js';
export const SUP_KINDS = ['commitment', 'issue', 'handoff'] as const;
export const SUP_STATUSES = { commitment: ['open', 'delivered', 'accepted', 'disputed'], issue: ['open', 'resolved', 'withdrawn'] } as const;
export const SUP_AGREED = ['both', 'buyer', 'supplier', 'none'] as const;
export interface SupInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly id?: unknown; readonly party?: unknown; readonly raised?: unknown; readonly from?: unknown; readonly to?: unknown; readonly commitment?: unknown; readonly due?: unknown; readonly time?: unknown; readonly status?: unknown; readonly evidence?: unknown; readonly agreed?: unknown; readonly note?: unknown }
export type SupCode = 'DDN-SUP-RECORD' | 'DDN-SUP-KIND' | 'DDN-SUP-STATUS' | 'DDN-SUP-AGREED' | 'DDN-SUP-PARTY' | 'DDN-SUP-COMMITMENT' | 'DDN-SUP-DISPUTED' | 'DDN-SUP-EVIDENCE' | 'DDN-SUP-DUPLICATE' | 'DDN-SUP-EMPTY';
/** `incomplete` marks something that is only missing (the record name, a party name, a kind): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface SupIssue { readonly code: SupCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
/** One entry: `number` counts within its kind from 1 (C1, I1, H1); `concern` is the Concerns text (the matched commitment as "C2 id", else the text as written); `known` says that the status is one of the fixed words for the kind; `agreed` is the word as written and `ticks` says which sides are ticked (buyer, supplier). */
export interface SupEntry { readonly key: string; readonly kind: string; readonly number: number; readonly title: string; readonly id: string; readonly who: readonly string[]; readonly when: string; readonly status: string; readonly known: boolean; readonly concern: string; readonly evidence: string; readonly agreed: string; readonly ticks: readonly [boolean, boolean]; readonly note: string }
export interface SupResult { readonly record: string; readonly buyer: string; readonly supplier: string; readonly commitments: readonly SupEntry[]; readonly issues: readonly SupEntry[]; readonly handoffs: readonly SupEntry[]; readonly others: readonly SupEntry[]; readonly counts: readonly (readonly [string, number])[]; readonly both: number; readonly problems: readonly SupIssue[] }
export function computeSup(inputs: readonly SupInput[], options: { readonly record?: unknown; readonly buyer?: unknown; readonly supplier?: unknown }): SupResult {
    const problems: SupIssue[] = [], record = clean(options.record), buyer = clean(options.buyer), supplier = clean(options.supplier), lists: Record<string, SupEntry[]> = { commitment: [], issue: [], handoff: [], '': [] };
    if (!record) problems.push({ code: 'DDN-SUP-RECORD', message: 'No record name is written (sup_record)', incomplete: true });
    for (const [name, text] of [['sup_buyer', buyer], ['sup_supplier', supplier]] as const) if (!text) problems.push({ code: 'DDN-SUP-RECORD', message: `No party name is written (${name})`, incomplete: true });
    const parties = [buyer, supplier].filter(Boolean).map(pmSame), raw = inputs.filter(s => clean(s.kind) === 'commitment').map(s => clean(s.id)), ids = raw.map(pmSame);
    const counts: Record<string, number> = {}; let both = 0;
    for (const s of inputs) {
        const k = clean(s.kind), key = s.key, p = (code: SupCode, message: string, extra: Partial<SupIssue> = {}) => problems.push({ code, message, key, ...extra });
        if (!(SUP_KINDS as readonly string[]).includes(k)) { p('DDN-SUP-KIND', k ? `The kind "${k}" is not one of commitment, issue, handoff` : 'This element has no kind: write x_sup.kind commitment, issue or handoff', k ? { error: true } : { incomplete: true }); }
        const status = clean(s.status), agreed = clean(s.agreed), who = (k === 'issue' ? [s.raised] : k === 'handoff' ? [s.from, s.to] : [s.party]).map(clean), text = clean(s.commitment), at = text ? ids.indexOf(pmSame(text)) : -1;
        const words: readonly string[] | undefined = SUP_STATUSES[k as keyof typeof SUP_STATUSES];
        if (status && words && !words.includes(status)) p('DDN-SUP-STATUS', `The status "${status}" is not one of ${words.join(', ')}`, { error: true });
        if (agreed && !(SUP_AGREED as readonly string[]).includes(agreed)) p('DDN-SUP-AGREED', `The agreed word "${agreed}" is not one of ${SUP_AGREED.join(', ')}`, { error: true });
        for (const w of who) if (w && !parties.includes(pmSame(w))) p('DDN-SUP-PARTY', `"${w}" matches neither party`);
        if (k === 'handoff' && who[0] && pmSame(who[0]) === pmSame(who[1]!)) p('DDN-SUP-PARTY', 'A handoff goes from a party to itself');
        if ((k === 'issue' || k === 'handoff') && text && at < 0) p('DDN-SUP-COMMITMENT', `The commitment "${text}" matches no commitment id`);
        if (k === 'commitment' && status === 'disputed' && agreed === 'both') p('DDN-SUP-DISPUTED', 'Disputed but confirmed by both');
        if (k === 'commitment' && (status === 'delivered' || status === 'accepted') && !clean(s.evidence)) p('DDN-SUP-EVIDENCE', 'Delivered or accepted with no evidence');
        const ok = (SUP_AGREED as readonly string[]).includes(agreed), list = lists[(SUP_KINDS as readonly string[]).includes(k) ? k : '']!;
        if (words?.includes(status)) counts[(k === 'issue' ? 'issue ' : '') + status] = (counts[(k === 'issue' ? 'issue ' : '') + status] ?? 0) + 1;
        if (agreed === 'both' && list !== lists['']) both++;
        list.push({ key, kind: k, number: list.length + 1, title: clean(s.title), id: clean(s.id), who, when: clean(k === 'handoff' ? s.time : s.due), status, known: !!words?.includes(status), concern: at >= 0 ? `C${at + 1} ${raw[at]}` : text, evidence: clean(s.evidence), agreed, ticks: [ok && (agreed === 'both' || agreed === 'buyer'), ok && (agreed === 'both' || agreed === 'supplier')], note: clean(s.note) });
    }
    for (const [k, word] of [['commitment', 'commitments'], ['issue', 'issues']] as const) {
        const seen = new Set<string>();
        for (const x of lists[k]!) { const id = pmSame(x.id); if (!id) continue; if (seen.has(id)) problems.push({ code: 'DDN-SUP-DUPLICATE', message: `Two ${word} have the id "${x.id}"`, key: x.key }); else seen.add(id); }
    }
    if (!lists.commitment!.length && !lists.issue!.length && !lists.handoff!.length) problems.push({ code: 'DDN-SUP-EMPTY', message: 'No commitment, issue or handoff is written' });
    const order = [...SUP_STATUSES.commitment, ...SUP_STATUSES.issue.map(w => 'issue ' + w)];
    return { record, buyer, supplier, commitments: lists.commitment!, issues: lists.issue!, handoffs: lists.handoff!, others: lists['']!, counts: order.filter(w => counts[w]).map(w => [w, counts[w]!] as const), both, problems };
}
/** "5 commitments, 4 issues, 4 handoffs: open 2, delivered 1, issue open 2; 2 confirmed by both": the three counts are always written ("1 commitment"); a status count of zero is left out; the part after the colon is "k confirmed by both" alone when no entry has a status word. */
export function supCaption(r: SupResult): string {
    const word = (n: number, one: string) => `${n} ${n === 1 ? one : one + 's'}`, list = r.counts.map(([w, n]) => `${w} ${n}`);
    return `${word(r.commitments.length, 'commitment')}, ${word(r.issues.length, 'issue')}, ${word(r.handoffs.length, 'handoff')}: ${list.length ? list.join(', ') + '; ' : ''}${r.both} confirmed by both`;
}
