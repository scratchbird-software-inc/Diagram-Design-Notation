/**
 * cohort.retention@1 (catalogue C159): the cells, the totals and the checks of one cohort retention record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: cohorts (containers with x_cohort size and note) and period counts (objects written inside a cohort with x_cohort period, count and note).
 * A record states what was written: the only derived values are the percent of each written cell (count / size, rounded to the nearest whole percent, half up), the "all cohorts" total of each column
 * (the sum of the counts divided by the sum of the sizes, over only the cohorts that have that period written), the columns (every whole period number from the smallest to the largest written anywhere)
 * and the caption "c cohorts, p periods". Nothing forecasts, judges a figure good or bad or defines a retention method. The rules are in standard/codex/COHORT-RULES.md.
 */
export const COHORT_KIND = 'cohort', COHORT_PERIOD_KIND = 'period';
export interface CohortInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly size?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface CohortPeriodInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly period?: unknown; readonly count?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export type CohortCode = 'DDN-COHORT-SIZE' | 'DDN-COHORT-PERIOD' | 'DDN-COHORT-OVER' | 'DDN-COHORT-DUPLICATE-PERIOD' | 'DDN-COHORT-DUPLICATE' | 'DDN-COHORT-KIND' | 'DDN-COHORT-OUTSIDE' | 'DDN-COHORT-EMPTY';
/** `error` marks a wrong value; an issue without it is a warning. An issue with no key belongs to the whole view. */
export interface CohortIssue { readonly code: CohortCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface CohortCell { readonly count: number; readonly percent: number | undefined; readonly exact: number | undefined }
export interface CohortRow {
    readonly key: string; readonly title: string; readonly note: string;
    /** The kind as written when it is not cohort ('' otherwise). */
    readonly badKind: string;
    /** The size; undefined when missing or not a whole number that is not negative. */
    readonly size: number | undefined;
    /** The size as written when it is present but not valid; '' otherwise. */
    readonly sizeWritten: string;
    /** The cells by period number (the first period written with a number holds it). */
    readonly cells: ReadonlyMap<number, CohortCell>;
    /** The notes of periods, in the order written: the period number and the text. */
    readonly periodNotes: readonly { readonly period: number; readonly note: string }[];
    /** Periods that are not drawn as a cell, as text: a number written twice, or a period or count that is not a whole number that is not negative. */
    readonly notDrawn: readonly string[];
}
export interface CohortTotal { readonly period: number; readonly count: number; readonly size: number; readonly cohorts: number; readonly percent: number | undefined; readonly exact: number | undefined }
export interface CohortResult {
    readonly cohorts: readonly CohortRow[]; readonly columns: readonly number[]; readonly totals: readonly CohortTotal[];
    /** Periods written outside every cohort (not counted): the text as written. */
    readonly outside: readonly string[];
    /** Objects with a kind that is not period (not counted): title and kind as written. */
    readonly other: readonly { readonly title: string; readonly kind: string }[];
    readonly issues: readonly CohortIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const same = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
/** A whole number that is not negative from a number or from a text of digits; undefined otherwise. */
const whole = (v: unknown): number | undefined => typeof v === 'number' ? (Number.isSafeInteger(v) && v >= 0 ? v : undefined) : typeof v === 'string' && /^\d{1,15}$/.test(v.trim()) ? Number(v.trim()) : undefined;
const written = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v : String(v);
/** count / size as a whole percent, rounded to the nearest, a half rounded up, by whole-number arithmetic; undefined when the size is 0. */
export const cohortPercent = (count: number, size: number): number | undefined => size > 0 ? Math.floor((200 * count + size) / (2 * size)) : undefined;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "6 cohorts, 7 periods" ("1 cohort", "1 period"): p counts the columns, every whole number from the smallest to the largest period written. */
export const cohortCaption = (cohorts: number, periods: number): string => `${plural(cohorts, 'cohort', 'cohorts')}, ${plural(periods, 'period', 'periods')}`;

export function computeCohort(cohortsIn: readonly CohortInput[], objectsIn: readonly CohortPeriodInput[]): CohortResult {
    const issues: CohortIssue[] = [], add = (code: CohortCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const cohortKeys = new Set(cohortsIn.map(c => c.key)), objectKeys = new Set(objectsIn.map(o => o.key)), byKey = new Map(objectsIn.map(o => [o.key, o] as const));
    for (const c of cohortsIn) { const kind = clean(c.kind); if (kind && kind !== COHORT_KIND) add('DDN-COHORT-KIND', 'A cohort kind must be cohort', c.key, true); }
    const other: { title: string; kind: string }[] = [], notPeriod = new Set<string>();
    for (const o of objectsIn) { const kind = clean(o.kind); if (kind && kind !== COHORT_PERIOD_KIND) { add('DDN-COHORT-KIND', 'A period kind must be period', o.key, true); other.push({ title: clean(o.title), kind }); notPeriod.add(o.key); } }
    // The nesting: a cohort inside a cohort, an object inside an object (errors, flagged once). The first cohort that lists an object holds it.
    const flagged = new Set<string>(), flag = (k: string, message: string) => { if (!flagged.has(k)) { flagged.add(k); add('DDN-COHORT-OUTSIDE', message, k, true); } };
    for (const c of cohortsIn) for (const m of c.members) if (cohortKeys.has(m)) flag(m, 'No cohort inside a cohort');
    for (const o of objectsIn) for (const m of o.members ?? []) if (cohortKeys.has(m) || objectKeys.has(m)) flag(m, 'No object inside a period');
    const holder = new Map<string, string>();
    for (const c of cohortsIn) for (const m of c.members) if (objectKeys.has(m) && !holder.has(m)) holder.set(m, c.key);
    const text = (o: CohortPeriodInput) => [clean(o.title), 'period ' + written(o.period), 'count ' + written(o.count)].filter(Boolean).join(', ');
    const titles = new Set<string>(), seenColumns: number[] = [];
    const cohorts: CohortRow[] = cohortsIn.map(c => {
        const title = clean(c.title), id = same(title);
        if (id) { if (titles.has(id)) add('DDN-COHORT-DUPLICATE', `Two cohorts have the same title: ${title}`, c.key); else titles.add(id); }
        const raw = c.size, size = whole(raw);
        if (raw === undefined || raw === null || raw === '') add('DDN-COHORT-SIZE', 'This cohort has no size', c.key, false, true);
        else if (size === undefined) add('DDN-COHORT-SIZE', `The size must be a whole number, not ${written(raw)}`, c.key, true);
        else if (size === 0) add('DDN-COHORT-SIZE', 'The size is 0', c.key);
        const cells = new Map<number, CohortCell>(), periodNotes: { period: number; note: string }[] = [], notDrawn: string[] = [];
        let any = false;
        for (const m of c.members) {
            const o = byKey.get(m);
            if (!o || notPeriod.has(m) || holder.get(m) !== c.key) continue;
            any = true;
            const p = whole(o.period), n = whole(o.count);
            if (p === undefined || n === undefined) { const missing = (v: unknown) => v === undefined || v === null || v === ''; add('DDN-COHORT-PERIOD', 'A period needs a whole period number and count', o.key, !(missing(o.period) || missing(o.count)), missing(o.period) || missing(o.count)); notDrawn.push(text(o) + ' (not read)'); continue; }
            if (cells.has(p)) { add('DDN-COHORT-DUPLICATE-PERIOD', `Period ${p} is written twice`, o.key, true); notDrawn.push(text(o) + ' (written twice)'); continue; }
            if (size !== undefined && n > size) add('DDN-COHORT-OVER', `The count ${n} is above the size`, o.key);
            const percent = size === undefined ? undefined : cohortPercent(n, size);
            cells.set(p, { count: n, percent, exact: size === undefined || size === 0 ? undefined : 100 * n / size }); seenColumns.push(p);
            const note = clean(o.note); if (note) periodNotes.push({ period: p, note });
        }
        if (!any) add('DDN-COHORT-EMPTY', 'No period in this cohort', c.key);
        return { key: c.key, title, note: clean(c.note), badKind: clean(c.kind) !== '' && clean(c.kind) !== COHORT_KIND ? clean(c.kind) : '', size, sizeWritten: raw === undefined || raw === null || size !== undefined ? '' : written(raw), cells, periodNotes, notDrawn };
    });
    const outside = objectsIn.filter(o => !holder.has(o.key) && !notPeriod.has(o.key)).map(o => { flag(o.key, 'A period must be inside a cohort'); return text(o); });
    if (!cohorts.length) add('DDN-COHORT-EMPTY', 'No cohort is written');
    const columns: number[] = [];
    if (seenColumns.length) for (let p = Math.min(...seenColumns); p <= Math.max(...seenColumns); p++) columns.push(p);
    // The "all cohorts" total of a column: only the cohorts that have the period written and a valid size.
    const totals = columns.map(period => {
        let count = 0, size = 0, n = 0;
        for (const c of cohorts) { const cell = c.cells.get(period); if (cell && c.size !== undefined) { count += cell.count; size += c.size; n++; } }
        return { period, count, size, cohorts: n, percent: cohortPercent(count, size), exact: size > 0 ? 100 * count / size : undefined };
    });
    return { cohorts, columns, totals, outside, other, issues };
}
