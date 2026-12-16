/**
 * daily.board@1 (catalogue C042): the columns, the counts and the checks of one daily progress inspection board, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: entries (objects with x_daily kind, state, owner, note, raised and status), links (assoc connectors written from
 * an impediment to the work item it blocks) and the view options sprint_goal and day. The only derived values are the number of entries in each column and the
 * caption "n work items, i impediments (o open), u updates". Nothing is computed from day or raised (they are text shown as written), nobody is assigned and
 * there is no status report, attendance, velocity, burndown or score. The rules are in standard/codex/DAILY-RULES.md.
 */

export type DailyKind = 'work' | 'impediment' | 'update';
export const DAILY_KINDS: readonly DailyKind[] = ['work', 'impediment', 'update'];

export interface DailyEntryInput {
    readonly key: string;
    readonly title: string;
    readonly kind?: unknown;
    readonly state?: unknown;
    readonly owner?: unknown;
    readonly note?: unknown;
    readonly raised?: unknown;
    readonly status?: unknown;
}
export interface DailyLinkInput { readonly from: string; readonly to: string }
/** `incomplete` marks something that is only missing (the sprint goal, a kind): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. */
export interface DailyIssue {
    readonly code: 'DDN-DAILY-GOAL' | 'DDN-DAILY-KIND' | 'DDN-DAILY-STATUS' | 'DDN-DAILY-LINK' | 'DDN-DAILY-STALE';
    readonly message: string;
    readonly key?: string;
    readonly incomplete?: boolean;
    readonly error?: boolean;
}
export interface DailyEntry {
    readonly key: string;
    readonly title: string;
    /** The written kind; '' when it is missing or not one of the three (such an entry is drawn in the column "Unsorted"). */
    readonly kind: DailyKind | '';
    readonly state: string;
    readonly owner: string;
    readonly note: string;
    readonly raised: string;
    /** The written status of an impediment: `open` or `resolved`; '' for no mark, for any other word and for any other kind. */
    readonly status: 'open' | 'resolved' | '';
}
export interface DailyColumn {
    /** The kind the column holds; '' for the column "Unsorted". */
    readonly kind: DailyKind | '';
    readonly heading: string;
    readonly entries: readonly DailyEntry[];
}
export interface DailyResult {
    readonly sprintGoal: string;
    readonly day: string;
    /** In the order written. */
    readonly entries: readonly DailyEntry[];
    /** Work in progress, Impediments, Updates (always, in that order), then Unsorted only when it holds an entry. */
    readonly columns: readonly DailyColumn[];
    readonly work: number;
    readonly impediments: number;
    readonly open: number;
    readonly updates: number;
    readonly issues: readonly DailyIssue[];
}

export const DAILY_HEADINGS: Readonly<Record<DailyKind | 'unsorted', string>> = { work: 'Work in progress', impediment: 'Impediments', update: 'Updates', unsorted: 'Unsorted' };
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
/** "1 entry", "3 entries". */
export const dailyCount = (n: number): string => n === 1 ? '1 entry' : `${n} entries`;
/** "4 work items, 2 impediments (1 open), 3 updates" ("1 work item", "1 impediment", "1 update" when the number is 1). */
export const dailyCaption = (work: number, impediments: number, open: number, updates: number): string => `${work} work item${work === 1 ? '' : 's'}, ${impediments} impediment${impediments === 1 ? '' : 's'} (${open} open), ${updates} update${updates === 1 ? '' : 's'}`;

export function computeDaily(inputs: readonly DailyEntryInput[], links: readonly DailyLinkInput[], sprintGoal: unknown, day: unknown): DailyResult {
    const issues: DailyIssue[] = [];
    const goal = clean(sprintGoal);
    if (!goal) issues.push({ code: 'DDN-DAILY-GOAL', message: 'A daily board needs a sprint goal: set the view option sprint_goal', incomplete: true });
    const entries: DailyEntry[] = inputs.map(n => {
        const k = clean(n.kind), kind = (DAILY_KINDS as readonly string[]).includes(k) ? k as DailyKind : '', s = clean(n.status);
        return { key: n.key, title: n.title, kind, state: clean(n.state), owner: clean(n.owner), note: clean(n.note), raised: clean(n.raised), status: kind === 'impediment' && (s === 'open' || s === 'resolved') ? s : '' };
    });
    const byKey = new Map(entries.map(e => [e.key, e] as const));
    inputs.forEach((n, i) => {
        const written = clean(n.kind), e = entries[i]!, status = clean(n.status);
        if (!written) issues.push({ code: 'DDN-DAILY-KIND', message: 'This entry has no kind: set x_daily.kind to work, impediment or update', key: n.key, incomplete: true });
        else if (!e.kind) issues.push({ code: 'DDN-DAILY-KIND', message: `kind is work, impediment or update, and "${written}" is none of them`, key: n.key, error: true });
        if (status) {
            if (e.kind && e.kind !== 'impediment') issues.push({ code: 'DDN-DAILY-STATUS', message: 'A status is read on an impediment only', key: n.key });
            else if (status !== 'open' && status !== 'resolved') issues.push({ code: 'DDN-DAILY-STATUS', message: 'status is open or resolved; any other word draws no mark', key: n.key });
        }
        if (e.status === 'open' && !e.raised) issues.push({ code: 'DDN-DAILY-STALE', message: 'This open impediment says nothing about when it was raised: set raised', key: n.key });
    });
    // A link is written from an impediment to the work item it blocks. A repeated link is checked once.
    const seen = new Set<string>();
    for (const link of links) {
        const a = byKey.get(link.from), z = byKey.get(link.to), id = link.from + '\0' + link.to;
        if (!a || !z || seen.has(id)) continue;
        seen.add(id);
        if (a.kind !== 'impediment') issues.push({ code: 'DDN-DAILY-LINK', message: 'A link starts at an impediment and ends at the work item it blocks, and this one starts at something else', key: link.from, error: true });
        else if (z.kind !== 'work') issues.push({ code: 'DDN-DAILY-LINK', message: 'A link starts at an impediment and ends at the work item it blocks, and this one ends at something else', key: link.to, error: true });
    }
    const columns: DailyColumn[] = DAILY_KINDS.map(kind => ({ kind, heading: DAILY_HEADINGS[kind], entries: entries.filter(e => e.kind === kind) }));
    const unsorted = entries.filter(e => !e.kind);
    if (unsorted.length) columns.push({ kind: '', heading: DAILY_HEADINGS.unsorted, entries: unsorted });
    const imp = entries.filter(e => e.kind === 'impediment');
    return { sprintGoal: goal, day: clean(day), entries, columns, work: entries.filter(e => e.kind === 'work').length, impediments: imp.length, open: imp.filter(e => e.status === 'open').length, updates: entries.filter(e => e.kind === 'update').length, issues };
}
