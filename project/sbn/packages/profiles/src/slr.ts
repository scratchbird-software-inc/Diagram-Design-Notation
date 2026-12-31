/**
 * slr.review@1 (catalogue C116): the rows, the observations, the results, the margins, the gauge ranges, the caption and the checks of one service-level review, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view options slr_review (the name and period of the review), slr_agreement and slr_note, and the objectives (objects with x_slr: kind, id, service, window, measure, unit,
 * target, goal, observed or good and total, min, max, note). The review only records and compares numbers the author gives: it never reads or interprets a contract, never computes a penalty, credit or fee, never ranks
 * suppliers and says nothing about a service beyond the fixed words met and missed. The only derived values are the row numbers, the observation of an objective written with good and total, its result, its margin,
 * its gauge range and the caption. The rules are in standard/codex/SLR-RULES.md.
 */
import { pmSame } from './pm.js';
import { burndownAxis } from './burndown.js';
import { monNumber, monFraction } from './mon.js';
export const SLR_KIND = 'objective';
export const SLR_GOALS = ['atleast', 'atmost'] as const;
export interface SlrInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly id?: unknown; readonly service?: unknown; readonly window?: unknown; readonly measure?: unknown; readonly unit?: unknown; readonly target?: unknown; readonly goal?: unknown; readonly observed?: unknown; readonly good?: unknown; readonly total?: unknown; readonly min?: unknown; readonly max?: unknown; readonly note?: unknown }
export type SlrCode = 'DDN-SLR-REVIEW' | 'DDN-SLR-KIND' | 'DDN-SLR-VALUE' | 'DDN-SLR-GOAL' | 'DDN-SLR-OBSERVATION' | 'DDN-SLR-RANGE' | 'DDN-SLR-WINDOW' | 'DDN-SLR-GOOD' | 'DDN-SLR-DUPLICATE' | 'DDN-SLR-EMPTY';
/** `incomplete` marks something that is only missing (the review name): a warning while the file is a draft, an error in a review. `error` marks a wrong value: always an error. An issue with no key belongs to the whole view. */
export interface SlrIssue { readonly code: SlrCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
export interface SlrRow {
    readonly key: string; readonly number: number; readonly title: string; readonly id: string; readonly service: string; readonly window: string; readonly measure: string; readonly note: string;
    /** The unit as written; "%" when the observation is computed and no unit is written. */
    readonly unit: string;
    /** The target as a number, or undefined when missing or not a finite number; `targetWritten` then holds what was written ('' when nothing). */
    readonly target: number | undefined; readonly targetWritten: string;
    /** The goal word as written; `goalKnown` is true when it is atleast or atmost. */
    readonly goal: string; readonly goalKnown: boolean;
    /** The observation used (observed, or good / total x 100), or undefined when none can be used; `observedWritten`, `goodWritten` and `totalWritten` then hold what was written ('' when nothing), so that it can still be drawn as written. */
    readonly observation: number | undefined; readonly observedWritten: string; readonly goodWritten: string; readonly totalWritten: string;
    /** True when the observation is computed from good and total (then good and total are numbers). */
    readonly computed: boolean; readonly good: number | undefined; readonly total: number | undefined;
    /** '' when the target, the goal or the observation is missing or unusable. */
    readonly result: '' | 'met' | 'missed';
    /** observation - target, undefined when either is missing. */
    readonly margin: number | undefined;
    /** The gauge range, or undefined when min is not below max. */
    readonly range: { readonly min: number; readonly max: number } | undefined;
    /** 'low' or 'high' when the observation is outside the range (the marker is clamped to the end), '' otherwise. */
    readonly off: '' | 'low' | 'high';
    /** Whether a gauge is drawn: the objective has a target, an observation or a written minimum or maximum. */
    readonly scale: boolean;
}
export interface SlrResult { readonly rows: readonly SlrRow[]; readonly met: number; readonly missed: number; readonly issues: readonly SlrIssue[] }
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
const r12 = (v: number): number => Number(v.toPrecision(12));
const num = (v: unknown): number | undefined => typeof v === 'number' && Number.isFinite(v) ? v : undefined;
const given = (v: unknown): boolean => v !== undefined && v !== null;
/** A margin as drawn: an explicit + or - sign and at most 4 decimals ("0" when the two numbers are equal at 12 significant digits). */
export const slrMargin = (m: number): string => m === 0 ? '0' : (m < 0 ? '-' : '+') + monNumber(Math.abs(m));
export function computeSlr(inputs: readonly SlrInput[], review: unknown): SlrResult {
    const issues: SlrIssue[] = [], seen = new Set<string>();
    if (!clean(review)) issues.push({ code: 'DDN-SLR-REVIEW', message: 'No review name is written (slr_review)', incomplete: true });
    const rows: SlrRow[] = inputs.map((s, i) => {
        const bad = (code: SlrCode, message: string) => issues.push({ code, message, key: s.key, error: true }), warn = (code: SlrCode, message: string) => issues.push({ code, message, key: s.key });
        const kind = clean(s.kind), goal = clean(s.goal), id = clean(s.id), goalKnown = (SLR_GOALS as readonly string[]).includes(goal);
        if (kind && kind !== SLR_KIND) bad('DDN-SLR-KIND', 'The kind of an objective must be objective');
        const numeric = (name: string, v: unknown): number | undefined => { if (!given(v)) return undefined; const n = num(v); if (n === undefined) bad('DDN-SLR-VALUE', `${name} must be a finite number, and "${String(v)}" is not one`); return n; };
        const target = numeric('target', s.target), observed = numeric('observed', s.observed), good = numeric('good', s.good), total = numeric('total', s.total);
        let min = numeric('min', s.min), max = numeric('max', s.max), usable = true;
        if (good !== undefined && good < 0) { bad('DDN-SLR-VALUE', 'good must not be negative'); usable = false; }
        if (total !== undefined && total <= 0) { bad('DDN-SLR-VALUE', 'total must be greater than 0'); usable = false; }
        const written = [s.observed, s.good, s.total].some(given), badNumber = [[s.observed, observed], [s.good, good], [s.total, total]].some(([w, n]) => given(w) && n === undefined);
        if (given(s.observed) && (given(s.good) || given(s.total))) { bad('DDN-SLR-OBSERVATION', 'observed is written together with good or total: write only one of the two ways'); usable = false; }
        else if (given(s.good) !== given(s.total)) { bad('DDN-SLR-OBSERVATION', 'good and total must be written together'); usable = false; }
        else if (good !== undefined && total !== undefined && usable && good > total) { bad('DDN-SLR-GOOD', `good (${monNumber(good)}) is greater than total (${monNumber(total)})`); usable = false; }
        if (badNumber) usable = false;
        const computed = usable && observed === undefined && good !== undefined && total !== undefined;
        const observation = !usable ? undefined : computed ? r12(r12(good!) / r12(total!) * 100) : observed;
        if (goal && !goalKnown) bad('DDN-SLR-GOAL', `The goal "${goal}" is not atleast or atmost`);
        else if (!goal && given(s.target)) warn('DDN-SLR-GOAL', 'This objective has a target and no goal (atleast or atmost)');
        if (given(s.target) && !written) warn('DDN-SLR-OBSERVATION', 'This objective has a target and no observation');
        if (!clean(s.window)) warn('DDN-SLR-WINDOW', 'This objective has no measurement window');
        if (id) { const k = pmSame(id); if (seen.has(k)) warn('DDN-SLR-DUPLICATE', `The objective identifier ${id} is used twice`); else seen.add(k); }
        const largest = Math.max(0, ...[target, observation].filter((v): v is number => v !== undefined));
        min ??= 0; max ??= burndownAxis(r12(largest)).max;
        let range: SlrRow['range'];
        if (r12(min) < r12(max)) range = { min, max }; else if (given(s.min) || given(s.max)) bad('DDN-SLR-RANGE', `min (${monNumber(min)}) must be less than max (${monNumber(max)})`);
        const off = observation === undefined || !range ? '' : r12(observation) < r12(range.min) ? 'low' : r12(observation) > r12(range.max) ? 'high' : '';
        const result = target === undefined || !goalKnown || observation === undefined ? '' : (goal === 'atleast' ? r12(observation) >= r12(target) : r12(observation) <= r12(target)) ? 'met' : 'missed';
        const margin = target === undefined || observation === undefined ? undefined : r12(r12(observation) - r12(target));
        const text = (v: unknown, n: number | undefined) => n === undefined && given(v) ? String(v) : '', kept = (v: unknown) => observation === undefined && given(v) ? String(v) : '';
        return { key: s.key, number: i + 1, title: clean(s.title), id, service: clean(s.service), window: clean(s.window), measure: clean(s.measure), note: clean(s.note), unit: clean(s.unit) || (computed ? '%' : ''), target, targetWritten: text(s.target, target), goal, goalKnown, observation, observedWritten: kept(s.observed), goodWritten: kept(s.good), totalWritten: kept(s.total), computed, good: computed ? good : undefined, total: computed ? total : undefined, result, margin, range, off, scale: [s.target, s.observed, s.good, s.min, s.max].some(given) };
    });
    if (!rows.length) issues.push({ code: 'DDN-SLR-EMPTY', message: 'No objective is written' });
    return { rows, met: rows.filter(r => r.result === 'met').length, missed: rows.filter(r => r.result === 'missed').length, issues };
}
/** "8 objectives: 5 met, 2 missed": zero counts left out ("1 objective"); an objective with no result is in the first number only. */
export function slrCaption(result: SlrResult): string {
    const n = result.rows.length, parts = [result.met ? `${result.met} met` : '', result.missed ? `${result.missed} missed` : ''].filter(Boolean);
    return `${n} ${n === 1 ? 'objective' : 'objectives'}${parts.length ? ': ' + parts.join(', ') : ''}`;
}
