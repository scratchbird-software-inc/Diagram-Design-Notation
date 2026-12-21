/**
 * mon.board@1 (catalogue C113): the sources, the states, the freshness words, the gauge ranges, the events, the counts and the checks of one monitoring snapshot, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view options mon_board (the name of the snapshot), mon_asof (the moment it represents, as written), mon_stale (minutes) and mon_note, and the objects with x_mon:
 * sources (kind source or no kind: value, unit, age, observed, warn, crit, bad, min, max, note) and events (kind event: time, source, severity, note). The snapshot ingests nothing, stores no series, takes no action
 * and says nothing about health beyond the fixed comparison words. The only derived values are the state word of each source, its freshness word, its gauge range and the caption. The rules are in standard/codex/MON-RULES.md.
 */
import { pmSame } from './pm.js';
import { burndownAxis } from './burndown.js';
export const MON_SEVERITIES = ['info', 'warning', 'critical'] as const;
export interface MonInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly value?: unknown; readonly unit?: unknown; readonly age?: unknown; readonly observed?: unknown; readonly warn?: unknown; readonly crit?: unknown; readonly bad?: unknown; readonly min?: unknown; readonly max?: unknown; readonly note?: unknown; readonly time?: unknown; readonly source?: unknown; readonly severity?: unknown }
export type MonCode = 'DDN-MON-BOARD' | 'DDN-MON-KIND' | 'DDN-MON-VALUE' | 'DDN-MON-THRESHOLD' | 'DDN-MON-RANGE' | 'DDN-MON-SEVERITY' | 'DDN-MON-SOURCE' | 'DDN-MON-DUPLICATE' | 'DDN-MON-EMPTY';
/** `incomplete` marks something that is only missing (the name, the as-of): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface MonIssue { readonly code: MonCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
export interface MonSource {
    readonly key: string; readonly title: string; readonly unit: string; readonly observed: string; readonly note: string;
    /** The value as a number, or undefined when missing or not a finite number; `written` then holds what was written ('' when nothing). */
    readonly value: number | undefined; readonly written: string;
    readonly age: number | undefined; readonly ageWritten: string;
    readonly warn: number | undefined; readonly crit: number | undefined; readonly bad: 'above' | 'below';
    /** '' when there is no value, no usable threshold or an unusable bad word. */
    readonly state: '' | 'ok' | 'warning' | 'critical';
    /** '' when mon_stale or age is not usable. */
    readonly fresh: '' | 'fresh' | 'stale';
    /** The gauge range, or undefined when min is not below max. */
    readonly range: { readonly min: number; readonly max: number } | undefined;
    /** 'low' or 'high' when the value is outside the range (the marker is clamped to the end), '' otherwise. */
    readonly off: '' | 'low' | 'high';
    /** Whether a gauge is drawn: the source has a value, a threshold or a written minimum or maximum. */
    readonly scale: boolean;
}
export interface MonEvent { readonly key: string; readonly title: string; readonly time: string; readonly source: string; readonly severity: string; readonly note: string }
export interface MonOther { readonly key: string; readonly title: string; readonly kind: string }
export interface MonResult { readonly sources: readonly MonSource[]; readonly events: readonly MonEvent[]; readonly others: readonly MonOther[]; readonly stale: number | undefined; readonly counts: { readonly ok: number; readonly warning: number; readonly critical: number; readonly stale: number }; readonly issues: readonly MonIssue[] }

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
const r12 = (v: number): number => Number(v.toPrecision(12));
const num = (v: unknown): number | undefined => typeof v === 'number' && Number.isFinite(v) ? v : undefined;
/** A displayed number: at most 4 decimals, trailing zeros removed, never "-0". */
export const monNumber = (v: number): string => String(Number(v.toFixed(4)) || 0);
/** The position of a number on a gauge from 0 (the minimum) to 1 (the maximum), clamped. */
export const monFraction = (v: number, range: { readonly min: number; readonly max: number }): number => Math.min(1, Math.max(0, (r12(v) - r12(range.min)) / (r12(range.max) - r12(range.min))));
export function computeMon(inputs: readonly MonInput[], board: unknown, asof: unknown, staleOption: unknown): MonResult {
    const issues: MonIssue[] = [], seen = new Set<string>(), sources: MonSource[] = [], events: MonEvent[] = [], others: MonOther[] = [];
    if (!clean(board)) issues.push({ code: 'DDN-MON-BOARD', message: 'No snapshot name is written (mon_board)', incomplete: true });
    if (!clean(asof)) issues.push({ code: 'DDN-MON-BOARD', message: 'No as-of moment is written (mon_asof)', incomplete: true });
    let stale: number | undefined;
    if (staleOption !== undefined && staleOption !== null) { stale = num(staleOption); if (stale === undefined || stale <= 0) { issues.push({ code: 'DDN-MON-VALUE', message: `mon_stale must be a finite number above 0 (minutes), and ${String(staleOption)} is not one`, error: true }); stale = undefined; } }
    const bad = (key: string, message: string) => issues.push({ code: 'DDN-MON-VALUE', message, key, error: true });
    const numeric = (key: string, name: string, v: unknown): number | undefined => { if (v === undefined || v === null) return undefined; const n = num(v); if (n === undefined) bad(key, `${name} must be a finite number, and "${String(v)}" is not one`); return n; };
    const titles = new Set(inputs.filter(i => !clean(i.kind) || clean(i.kind) === 'source').map(i => pmSame(i.title)));
    for (const s of inputs) {
        const kind = clean(s.kind);
        if (kind === 'event') {
            const severity = clean(s.severity), source = clean(s.source);
            if (severity && !(MON_SEVERITIES as readonly string[]).includes(severity)) issues.push({ code: 'DDN-MON-SEVERITY', message: `The severity "${severity}" is not info, warning or critical`, key: s.key, error: true });
            if (source && !titles.has(pmSame(source))) issues.push({ code: 'DDN-MON-SOURCE', message: `The source "${source}" matches no source title`, key: s.key });
            events.push({ key: s.key, title: clean(s.title), time: clean(s.time), source, severity, note: clean(s.note) });
            continue;
        }
        if (kind && kind !== 'source') { issues.push({ code: 'DDN-MON-KIND', message: 'The kind must be source or event', key: s.key, error: true }); others.push({ key: s.key, title: clean(s.title), kind }); continue; }
        const title = clean(s.title), value = numeric(s.key, 'value', s.value), age = numeric(s.key, 'age', s.age), warn = numeric(s.key, 'warn', s.warn), crit = numeric(s.key, 'crit', s.crit);
        let min = numeric(s.key, 'min', s.min), max = numeric(s.key, 'max', s.max);
        if (age !== undefined && age < 0) { bad(s.key, 'age must not be negative'); }
        const badWord = clean(s.bad), direction = badWord === 'below' ? 'below' : 'above', badOk = !badWord || badWord === 'above' || badWord === 'below';
        if (!badOk) issues.push({ code: 'DDN-MON-THRESHOLD', message: `bad must be above or below, and "${badWord}" is neither`, key: s.key, error: true });
        if (warn !== undefined && crit !== undefined && (direction === 'above' ? r12(warn) > r12(crit) : r12(warn) < r12(crit))) issues.push({ code: 'DDN-MON-THRESHOLD', message: direction === 'above' ? 'With bad above, warn must not be greater than crit' : 'With bad below, warn must not be less than crit', key: s.key, error: true });
        if (title) { const k = pmSame(title); if (seen.has(k)) issues.push({ code: 'DDN-MON-DUPLICATE', message: `Two sources are called "${title}"`, key: s.key }); else seen.add(k); }
        if (s.value === undefined || s.value === null) issues.push({ code: 'DDN-MON-VALUE', message: 'This source has no value', key: s.key });
        const hit = (t: number, v: number) => direction === 'above' ? r12(v) >= r12(t) : r12(v) <= r12(t);
        const state = value === undefined || !badOk || (warn === undefined && crit === undefined) ? '' : crit !== undefined && hit(crit, value) ? 'critical' : warn !== undefined && hit(warn, value) ? 'warning' : 'ok';
        const usable = age !== undefined && age >= 0, fresh = stale === undefined || !usable ? '' : r12(age!) > r12(stale) ? 'stale' : 'fresh';
        const largest = Math.max(0, ...[value, warn, crit].filter((v): v is number => v !== undefined));
        min ??= 0; max ??= burndownAxis(r12(largest)).max;
        let range: MonSource['range'];
        if (r12(min) < r12(max)) range = { min, max }; else if (s.min !== undefined || s.max !== undefined) issues.push({ code: 'DDN-MON-RANGE', message: `min (${monNumber(min)}) must be less than max (${monNumber(max)})`, key: s.key, error: true });
        const off = value === undefined || !range ? '' : r12(value) < r12(range.min) ? 'low' : r12(value) > r12(range.max) ? 'high' : '';
        sources.push({ key: s.key, title, unit: clean(s.unit), observed: clean(s.observed), note: clean(s.note), value, written: value === undefined && s.value !== undefined && s.value !== null ? String(s.value) : '', age, ageWritten: age === undefined && s.age !== undefined && s.age !== null ? String(s.age) : '', warn, crit, bad: direction, state, fresh, range, off, scale: [s.value, s.warn, s.crit, s.min, s.max].some(v => v !== undefined && v !== null) });
    }
    if (!sources.length && !events.length && !others.length) issues.push({ code: 'DDN-MON-EMPTY', message: 'No source and no event is written' });
    const count = (f: (s: MonSource) => boolean) => sources.filter(f).length;
    return { sources, events, others, stale, counts: { ok: count(s => s.state === 'ok'), warning: count(s => s.state === 'warning'), critical: count(s => s.state === 'critical'), stale: count(s => s.fresh === 'stale') }, issues };
}
/** "8 sources: 3 ok, 2 warning, 1 critical, 2 stale; 6 events": zero counts and parts that do not apply are left out ("0 sources" when nothing at all is written). */
export function monCaption(result: MonResult): string {
    const n = result.sources.length, e = result.events.length, c = result.counts;
    const states = [['ok', c.ok], ['warning', c.warning], ['critical', c.critical], ['stale', c.stale]].filter(([, k]) => k as number > 0).map(([w, k]) => `${k} ${w}`);
    const parts = [n || !e ? `${n} ${n === 1 ? 'source' : 'sources'}${states.length ? ': ' + states.join(', ') : ''}` : '', e ? `${e} ${e === 1 ? 'event' : 'events'}` : ''].filter(Boolean);
    return parts.join('; ');
}
