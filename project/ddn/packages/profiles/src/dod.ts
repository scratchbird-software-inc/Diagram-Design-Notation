/**
 * dod.sheet@1 (catalogue C045): the columns, the counts and the checks of one Definition of Done sheet, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: entries (objects with x_dod kind, note, checked and source), links (assoc connectors written from an
 * evidence item or a scope item to a criterion) and the view options version and increment. The only derived values are the number of entries in each
 * column and the caption "s scope items, c criteria (k checked), e evidence". Nothing is computed from version or increment (they are text shown as
 * written), a checked mark is the author's own claim and is never treated as verified, and nothing here decides that an increment is done: there is no
 * percentage, no pass or fail and no done flag. The rules are in standard/codex/DOD-RULES.md.
 */

export type DodKind = 'scope' | 'criterion' | 'evidence';
export const DOD_KINDS: readonly DodKind[] = ['scope', 'criterion', 'evidence'];
export type DodChecked = 'yes' | 'no';
export const DOD_CHECKED: readonly DodChecked[] = ['yes', 'no'];

export interface DodEntryInput {
    readonly key: string;
    readonly title: string;
    readonly kind?: unknown;
    readonly note?: unknown;
    readonly checked?: unknown;
    readonly source?: unknown;
}
export interface DodLinkInput { readonly from: string; readonly to: string }
/** `incomplete` marks something that is only missing (a kind, the version): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. */
export interface DodIssue {
    readonly code: 'DDN-DOD-VERSION' | 'DDN-DOD-KIND' | 'DDN-DOD-CHECKED' | 'DDN-DOD-LINK' | 'DDN-DOD-EVIDENCE' | 'DDN-DOD-CRITERIA';
    readonly message: string;
    readonly key?: string;
    readonly incomplete?: boolean;
    readonly error?: boolean;
}
export interface DodEntry {
    readonly key: string;
    readonly title: string;
    /** The written kind; '' when it is missing or not one of the three (such an entry is drawn in the column "Unsorted"). */
    readonly kind: DodKind | '';
    readonly note: string;
    /** The written claim on a criterion: `yes` or `no`; '' for no claim, for any other word and for any other kind. */
    readonly checked: DodChecked | '';
    /** As written, read on an evidence item only; '' otherwise. */
    readonly source: string;
}
export interface DodColumn {
    /** The kind the column holds; '' for the column "Unsorted". */
    readonly kind: DodKind | '';
    readonly heading: string;
    readonly entries: readonly DodEntry[];
}
export interface DodResult {
    readonly version: string;
    readonly increment: string;
    /** In the order written. */
    readonly entries: readonly DodEntry[];
    /** Scope, Criteria, Evidence (always, in that order), then Unsorted only when it holds an entry. */
    readonly columns: readonly DodColumn[];
    readonly scope: number;
    readonly criteria: number;
    /** The criteria whose written checked is yes. */
    readonly checked: number;
    readonly evidence: number;
    readonly issues: readonly DodIssue[];
}

export const DOD_HEADINGS: Readonly<Record<DodKind | 'unsorted', string>> = { scope: 'Scope', criterion: 'Criteria', evidence: 'Evidence', unsorted: 'Unsorted' };
/** The two pairs of kinds a link may join, written from the first to the second. */
export const DOD_LINKS: readonly (readonly [DodKind, DodKind])[] = [['evidence', 'criterion'], ['scope', 'criterion']];
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
/** "1 entry", "3 entries". */
export const dodCount = (n: number): string => n === 1 ? '1 entry' : `${n} entries`;
/** "4 scope items, 5 criteria (3 checked), 4 evidence" ("1 scope item", "1 criterion" when the number is 1). */
export const dodCaption = (scope: number, criteria: number, checked: number, evidence: number): string =>
    `${scope} scope item${scope === 1 ? '' : 's'}, ${criteria} criteri${criteria === 1 ? 'on' : 'a'} (${checked} checked), ${evidence} evidence`;

export function computeDod(inputs: readonly DodEntryInput[], links: readonly DodLinkInput[], version: unknown, increment: unknown): DodResult {
    const issues: DodIssue[] = [];
    const entries: DodEntry[] = inputs.map(n => {
        const k = clean(n.kind), kind = (DOD_KINDS as readonly string[]).includes(k) ? k as DodKind : '', c = clean(n.checked);
        return {
            key: n.key, title: n.title, kind, note: clean(n.note), source: kind === 'evidence' ? clean(n.source) : '',
            checked: kind === 'criterion' && (DOD_CHECKED as readonly string[]).includes(c) ? c as DodChecked : ''
        };
    });
    const byKey = new Map(entries.map(e => [e.key, e] as const));
    if (!clean(version)) issues.push({ code: 'DDN-DOD-VERSION', message: 'This sheet has no version: set the view option version to the version of the Definition of Done', incomplete: true });
    inputs.forEach((n, i) => {
        const written = clean(n.kind), e = entries[i]!, checked = clean(n.checked);
        if (!written) issues.push({ code: 'DDN-DOD-KIND', message: 'This entry has no kind: set x_dod.kind to scope, criterion or evidence', key: n.key, incomplete: true });
        else if (!e.kind) issues.push({ code: 'DDN-DOD-KIND', message: `kind is scope, criterion or evidence, and "${written}" is none of them`, key: n.key, error: true });
        if (checked) {
            if (e.kind && e.kind !== 'criterion') issues.push({ code: 'DDN-DOD-CHECKED', message: 'checked is read on a criterion only', key: n.key });
            else if (!(DOD_CHECKED as readonly string[]).includes(checked)) issues.push({ code: 'DDN-DOD-CHECKED', message: 'checked is yes or no; any other word is not drawn', key: n.key });
        }
    });
    // A link is written from an evidence item to the criterion it supports, or from a scope item to the criterion it is checked against. A repeated link is checked once.
    const seen = new Set<string>(), supported = new Set<string>();
    for (const link of links) {
        const a = byKey.get(link.from), z = byKey.get(link.to), id = link.from + '\0' + link.to;
        if (!a || !z || seen.has(id)) continue;
        seen.add(id);
        if (DOD_LINKS.some(([from, to]) => a.kind === from && z.kind === to)) { if (a.kind === 'evidence') supported.add(z.key); continue; }
        issues.push({ code: 'DDN-DOD-LINK', message: 'A link goes from an evidence item to a criterion or from a scope item to a criterion, and this one joins another pair', key: link.from, error: true });
    }
    for (const e of entries) if (e.kind === 'criterion' && e.checked === 'yes' && !supported.has(e.key)) issues.push({ code: 'DDN-DOD-EVIDENCE', message: 'Criterion checked without recorded evidence: link an evidence item to it', key: e.key });
    if (!entries.some(e => e.kind === 'criterion')) issues.push({ code: 'DDN-DOD-CRITERIA', message: 'This sheet has no criteria: add entries with x_dod.kind criterion' });
    const columns: DodColumn[] = DOD_KINDS.map(kind => ({ kind, heading: DOD_HEADINGS[kind], entries: entries.filter(e => e.kind === kind) }));
    const unsorted = entries.filter(e => !e.kind);
    if (unsorted.length) columns.push({ kind: '', heading: DOD_HEADINGS.unsorted, entries: unsorted });
    const count = (kind: DodKind) => entries.filter(e => e.kind === kind).length;
    return { version: clean(version), increment: clean(increment), entries, columns, scope: count('scope'), criteria: count('criterion'), checked: entries.filter(e => e.kind === 'criterion' && e.checked === 'yes').length, evidence: count('evidence'), issues };
}
