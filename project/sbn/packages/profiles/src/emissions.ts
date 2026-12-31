/**
 * emissions.inventory@1 (catalogue C157): the boundary, the activities, the factors, the multiplications, the totals and the checks of one emissions inventory, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: factors (objects with x_emissions kind factor, value, per, source and year), activities (objects with kind activity, scope, amount, unit and evidence), the use link
 * (an assoc with kind uses from an activity to a factor) and four view options (organisation, period_start, period_end, approach). Every derived number is exact decimal arithmetic on the numbers written:
 * emissions = amount x factor value in kg CO2e, shown in t CO2e (kg divided by 1000, rounded half away from zero to three decimals); a total adds the UNROUNDED kg CO2e and rounds once.
 * Nothing is converted between units, no factor is supplied, nothing is judged, certified or reported. The rules, the order of the lists and the bounds are in standard/codex/EMISSIONS-INVENTORY-RULES.md.
 */
export const EMISSIONS_FACTOR_KIND = 'factor', EMISSIONS_ACTIVITY_KIND = 'activity', EMISSIONS_USE_KIND = 'uses';
/** At most this many activities and this many factors are counted; the others are listed and not counted. */
export const EMISSIONS_MAX_ACTIVITIES = 40, EMISSIONS_MAX_FACTORS = 20;
/** The widths of a number: an amount has at most 12 digits before the point and 3 after it; a factor value at most 6 before and 6 after. */
export const EMISSIONS_AMOUNT_DIGITS = [12, 3] as const, EMISSIONS_FACTOR_DIGITS = [6, 6] as const;
export interface EmissionsObjectInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly value?: unknown; readonly per?: unknown; readonly source?: unknown; readonly year?: unknown; readonly scope?: unknown; readonly amount?: unknown; readonly unit?: unknown; readonly evidence?: unknown; readonly members?: readonly string[] }
export interface EmissionsUseInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown }
export interface EmissionsOptions { readonly organisation?: unknown; readonly period_start?: unknown; readonly period_end?: unknown; readonly approach?: unknown }
export type EmissionsCode = 'SBN-EMISSIONS-KIND' | 'SBN-EMISSIONS-NAME' | 'SBN-EMISSIONS-SCOPE' | 'SBN-EMISSIONS-AMOUNT' | 'SBN-EMISSIONS-UNIT' | 'SBN-EMISSIONS-EVIDENCE' | 'SBN-EMISSIONS-FACTOR' | 'SBN-EMISSIONS-NOFACTOR'
    | 'SBN-EMISSIONS-MISMATCH' | 'SBN-EMISSIONS-LINK' | 'SBN-EMISSIONS-BOUNDARY' | 'SBN-EMISSIONS-PERIOD' | 'SBN-EMISSIONS-DUPLICATE' | 'SBN-EMISSIONS-LIMIT' | 'SBN-EMISSIONS-OUTSIDE' | 'SBN-EMISSIONS-EMPTY';
/** `error` marks a wrong value; `incomplete` marks a missing one (a warning while drafting, an error in a review); any other issue is a warning. An issue with no key belongs to the whole view. */
export interface EmissionsIssue { readonly code: EmissionsCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface EmissionsFactorRow {
    readonly key: string; readonly number: number; readonly title: string; readonly per: string; readonly source: string;
    /** The value as written back (digits without trailing zeros), `not written` or `not read: text`; the year likewise. */
    readonly valueText: string; readonly yearText: string;
    /** The value in millionths (a whole number) when it is read; undefined otherwise. */
    readonly value: bigint | undefined;
    /** The number of counted activities that use this factor. */
    readonly usedBy: number;
}
export interface EmissionsActivityRow {
    readonly key: string; readonly number: number; readonly title: string; readonly unit: string; readonly evidence: string;
    /** `1`, `2`, `3`, `not written` or `not read: text`; scope is the number when it is read. */
    readonly scopeText: string; readonly scope: 1 | 2 | 3 | undefined;
    readonly amountText: string; readonly amount: bigint | undefined;
    /** The index of the factor the activity uses (in `factors`), or -1. */
    readonly factor: number;
    /** What the three result columns say: the factor cell, the kg CO2e cell and the t CO2e cell. */
    readonly factorText: string; readonly kgText: string; readonly tText: string;
    /** True when amount x factor was computed (the amount and the factor value are read, the units agree). */
    readonly computed: boolean;
    /** The unrounded kg CO2e in billionths when computed. */
    readonly kg: bigint | undefined;
}
export interface EmissionsTotalRow { readonly label: string; readonly activities: number; readonly computed: number; readonly kgText: string; readonly tText: string; readonly total: boolean }
export interface EmissionsResult {
    readonly organisation: string; readonly period: string; readonly approach: string;
    readonly activities: readonly EmissionsActivityRow[]; readonly factors: readonly EmissionsFactorRow[]; readonly totals: readonly EmissionsTotalRow[];
    /** The lines of the lists under the tables, in the order written. */
    readonly notComputed: readonly string[]; readonly notCounted: readonly string[];
    readonly issues: readonly EmissionsIssue[];
}

const clean = (v: unknown): string => typeof v === 'string' ? v.trim() : typeof v === 'number' && Number.isFinite(v) ? String(v) : '';
const same = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const written = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "12 activities, 5 factors" ("1 activity", "1 factor"). */
export const emissionsCaption = (activities: number, factors: number): string => `${plural(activities, 'activity', 'activities')}, ${plural(factors, 'factor', 'factors')}`;
/** A non-negative decimal as a whole number of 10^-decimals: a number or a text of digits with an optional point, at most `ints` digits before it and `decimals` after it; undefined otherwise. */
export const emissionsDecimal = (v: unknown, ints: number, decimals: number): bigint | undefined => {
    const text = typeof v === 'number' ? (Number.isFinite(v) ? String(v) : '') : typeof v === 'string' ? v.trim() : '';
    const m = /^(\d+)(?:\.(\d+))?$/.exec(text);
    if (!m || m[1]!.length > ints || (m[2] ?? '').length > decimals) return undefined;
    return BigInt(m[1]! + (m[2] ?? '').padEnd(decimals, '0'));
};
/** A whole number of 10^-scale as text without trailing zeros: (1234500, 3) is 1234.5, (4000, 3) is 4. */
export const emissionsFormat = (n: bigint, scale: number): string => {
    const digits = n.toString().padStart(scale + 1, '0'), whole = digits.slice(0, digits.length - scale), fraction = digits.slice(digits.length - scale).replace(/0+$/, '');
    return whole + (fraction ? '.' + fraction : '');
};
/** Billionths of kg as tonnes at three decimals, rounded half away from zero (the values are never negative): 2912500000000 / 10^9 = 2912.5 kg is 2.913 t. Always three decimals. */
export const emissionsTonnes = (kg: bigint): string => {
    const milli = (kg + 500_000_000n) / 1_000_000_000n, digits = milli.toString().padStart(4, '0');
    return digits.slice(0, digits.length - 3) + '.' + digits.slice(digits.length - 3);
};
/** A date as year-month-day with a real calendar day; the text is returned as written (trimmed); undefined otherwise. */
export const emissionsDate = (v: unknown): string | undefined => {
    const text = typeof v === 'string' ? v.trim() : '';
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!m) return undefined;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), days = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1]! ? text : undefined;
};

export function computeEmissions(objectsIn: readonly EmissionsObjectInput[], usesIn: readonly EmissionsUseInput[], options: EmissionsOptions): EmissionsResult {
    const issues: EmissionsIssue[] = [], add = (code: EmissionsCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notCounted: string[] = [], notComputed: string[] = [];
    // The boundary: the organisation, the period and the approach, drawn as written.
    const organisation = clean(options.organisation), approach = clean(options.approach);
    if (!organisation) add('SBN-EMISSIONS-BOUNDARY', 'The organisational boundary (organisation) is not written', undefined, false, true);
    if (!approach) add('SBN-EMISSIONS-BOUNDARY', 'The consolidation approach (approach) is not written', undefined, false, true);
    const startRaw = written(options.period_start), endRaw = written(options.period_end);
    let start: string | undefined, end: string | undefined, period = '';
    if (!startRaw) add('SBN-EMISSIONS-PERIOD', 'The start of the period (period_start) is not written', undefined, false, true);
    else if ((start = emissionsDate(options.period_start)) === undefined) add('SBN-EMISSIONS-PERIOD', `period_start must be a date as year-month-day, not ${startRaw}`, undefined, true);
    if (!endRaw) add('SBN-EMISSIONS-PERIOD', 'The end of the period (period_end) is not written', undefined, false, true);
    else if ((end = emissionsDate(options.period_end)) === undefined) add('SBN-EMISSIONS-PERIOD', `period_end must be a date as year-month-day, not ${endRaw}`, undefined, true);
    if (start !== undefined && end !== undefined && end < start) add('SBN-EMISSIONS-PERIOD', `period_end ${end} is before period_start ${start}`, undefined, true);
    period = (startRaw ? (start ?? `not read: ${startRaw}`) : 'not written') + ' to ' + (endRaw ? (end ?? `not read: ${endRaw}`) : 'not written');
    // The objects: the kind, the nesting, the limits.
    const keys = new Set(objectsIn.map(o => o.key)), flagged = new Set<string>();
    for (const o of objectsIn) for (const m of o.members ?? []) if (keys.has(m) && !flagged.has(m)) { flagged.add(m); add('SBN-EMISSIONS-OUTSIDE', 'No activity or factor inside another element', m, true); }
    const factorsIn: EmissionsObjectInput[] = [], activitiesIn: EmissionsObjectInput[] = [];
    for (const o of objectsIn) {
        const kind = clean(o.kind), name = clean(o.title) || 'Untitled';
        if (!kind) { add('SBN-EMISSIONS-KIND', 'This element has no kind: it must be activity or factor, and it is not counted', o.key, false, true); notCounted.push(`${name}: no kind written, not counted`); }
        else if (kind === EMISSIONS_FACTOR_KIND) {
            if (factorsIn.length >= EMISSIONS_MAX_FACTORS) { add('SBN-EMISSIONS-LIMIT', `More than ${EMISSIONS_MAX_FACTORS} factors: ${name} is not counted`, o.key, true); notCounted.push(`${name}, factor: more than ${EMISSIONS_MAX_FACTORS} factors, not counted`); } else factorsIn.push(o);
        } else if (kind === EMISSIONS_ACTIVITY_KIND) {
            if (activitiesIn.length >= EMISSIONS_MAX_ACTIVITIES) { add('SBN-EMISSIONS-LIMIT', `More than ${EMISSIONS_MAX_ACTIVITIES} activities: ${name} is not counted`, o.key, true); notCounted.push(`${name}, activity: more than ${EMISSIONS_MAX_ACTIVITIES} activities, not counted`); } else activitiesIn.push(o);
        } else { add('SBN-EMISSIONS-KIND', 'A kind must be activity or factor', o.key, true); notCounted.push(`${name}, kind ${kind}: not an activity or a factor, not counted`); }
    }
    // The factors.
    const titles = new Set<string>(), factorIndex = new Map(factorsIn.map((f, i) => [f.key, i] as const));
    const factorBase = factorsIn.map((f, i) => {
        const raw = clean(f.title), title = raw || `Factor ${i + 1}`;
        if (!raw) add('SBN-EMISSIONS-NAME', 'This factor has no title', f.key, false, true);
        else if (titles.has('f:' + same(raw))) add('SBN-EMISSIONS-DUPLICATE', `Two factors have the same title: ${raw}`, f.key); else titles.add('f:' + same(raw));
        let value: bigint | undefined, valueText: string;
        if (written(f.value) === '') { add('SBN-EMISSIONS-FACTOR', `${title} has no value`, f.key, false, true); valueText = 'not written'; }
        else if ((value = emissionsDecimal(f.value, EMISSIONS_FACTOR_DIGITS[0], EMISSIONS_FACTOR_DIGITS[1])) === undefined) { add('SBN-EMISSIONS-FACTOR', `The value of ${title} must be a number of at most ${EMISSIONS_FACTOR_DIGITS[0]} digits before the point and ${EMISSIONS_FACTOR_DIGITS[1]} after it, not ${written(f.value)}`, f.key, true); valueText = `not read: ${written(f.value)}`; }
        else valueText = emissionsFormat(value, EMISSIONS_FACTOR_DIGITS[1]);
        const per = clean(f.per), source = clean(f.source);
        if (!per) add('SBN-EMISSIONS-FACTOR', `${title} has no unit (per)`, f.key, false, true);
        if (!source) add('SBN-EMISSIONS-FACTOR', `${title} has no source`, f.key, false, true);
        let yearText: string;
        if (written(f.year) === '') { add('SBN-EMISSIONS-FACTOR', `${title} has no year`, f.key, false, true); yearText = 'not written'; }
        else if (!/^\d{4}$/.test(written(f.year))) { add('SBN-EMISSIONS-FACTOR', `The year of ${title} must be a whole number of 4 digits, not ${written(f.year)}`, f.key, true); yearText = `not read: ${written(f.year)}`; }
        else yearText = written(f.year);
        return { f, number: i + 1, title, per, source, value, valueText, yearText };
    });
    // The links: the kind, the ends, one factor for one activity.
    const activityIndex = new Map(activitiesIn.map((a, i) => [a.key, i] as const)), chosen = new Map<number, number>(), name = (i: number) => clean(activitiesIn[i]!.title) || `Activity ${i + 1}`;
    for (const u of usesIn) {
        const kind = clean(u.kind);
        if (kind && kind !== EMISSIONS_USE_KIND) { add('SBN-EMISSIONS-LINK', 'A link kind must be uses', u.key, true); notCounted.push(`Link of kind ${kind}: not a use link, not counted`); continue; }
        const a = activityIndex.get(u.from), f = factorIndex.get(u.to);
        if (a === undefined || f === undefined) { add('SBN-EMISSIONS-LINK', 'A use link must run from an activity to a factor: it is not counted', u.key, true); notCounted.push('Use link not counted: it does not run from an activity to a factor'); continue; }
        if (chosen.has(a)) { add('SBN-EMISSIONS-LINK', `${name(a)} uses more than one factor: only the first is used`, u.key, true); notCounted.push(`${name(a)} to ${factorBase[f]!.title}: the activity already uses ${factorBase[chosen.get(a)!]!.title}, not counted`); continue; }
        chosen.set(a, f);
    }
    // The activities: the numbers and the multiplication.
    const used = new Array<number>(factorBase.length).fill(0);
    const activities: EmissionsActivityRow[] = activitiesIn.map((o, i) => {
        const raw = clean(o.title), title = raw || `Activity ${i + 1}`;
        if (!raw) add('SBN-EMISSIONS-NAME', 'This activity has no title', o.key, false, true);
        else if (titles.has('a:' + same(raw))) add('SBN-EMISSIONS-DUPLICATE', `Two activities have the same title: ${raw}`, o.key); else titles.add('a:' + same(raw));
        let scope: 1 | 2 | 3 | undefined, scopeText: string;
        const sRaw = written(o.scope);
        if (sRaw === '') { add('SBN-EMISSIONS-SCOPE', `${title} has no scope`, o.key, false, true); scopeText = 'not written'; }
        else if (sRaw === '1' || sRaw === '2' || sRaw === '3') { scope = Number(sRaw) as 1 | 2 | 3; scopeText = sRaw; }
        else { add('SBN-EMISSIONS-SCOPE', `The scope of ${title} must be 1, 2 or 3, not ${sRaw}`, o.key, true); scopeText = `not read: ${sRaw}`; }
        let amount: bigint | undefined, amountText: string;
        if (written(o.amount) === '') { add('SBN-EMISSIONS-AMOUNT', `${title} has no amount`, o.key, false, true); amountText = 'not written'; }
        else if ((amount = emissionsDecimal(o.amount, EMISSIONS_AMOUNT_DIGITS[0], EMISSIONS_AMOUNT_DIGITS[1])) === undefined) { add('SBN-EMISSIONS-AMOUNT', `The amount of ${title} must be a number of at most ${EMISSIONS_AMOUNT_DIGITS[0]} digits before the point and ${EMISSIONS_AMOUNT_DIGITS[1]} after it, not ${written(o.amount)}`, o.key, true); amountText = `not read: ${written(o.amount)}`; }
        else amountText = emissionsFormat(amount, EMISSIONS_AMOUNT_DIGITS[1]);
        const unit = clean(o.unit), evidence = clean(o.evidence);
        if (!unit) add('SBN-EMISSIONS-UNIT', `${title} has no unit`, o.key, false, true);
        if (!evidence) add('SBN-EMISSIONS-EVIDENCE', `${title} has no evidence`, o.key, false, true);
        const f = chosen.get(i) ?? -1, fr = f >= 0 ? factorBase[f]! : undefined;
        let factorText = 'no factor', kgText = 'not computed', tText = 'not computed', computed = false, kg: bigint | undefined;
        if (fr) {
            used[f]!++;
            factorText = `F${fr.number}: ${fr.valueText} kg CO2e per ${fr.per || 'not written'}`;
            if (fr.per && unit && same(fr.per) !== same(unit)) { add('SBN-EMISSIONS-MISMATCH', `The unit of ${title} (${unit}) differs from the unit of ${fr.title} (${fr.per}): nothing is converted and it is not computed`, o.key, true); notComputed.push(`A${i + 1} ${title}: the unit ${unit} differs from the factor's ${fr.per}, no conversion`); }
            else if (amount === undefined || fr.value === undefined) notComputed.push(`A${i + 1} ${title}: ${amount === undefined ? 'the amount' : 'the factor value'} is not read`);
            else {
                computed = true; kg = amount * fr.value;
                kgText = emissionsFormat(kg, EMISSIONS_AMOUNT_DIGITS[1] + EMISSIONS_FACTOR_DIGITS[1]); tText = emissionsTonnes(kg);
            }
        } else { add('SBN-EMISSIONS-NOFACTOR', `${title} uses no factor: it has no emissions`, o.key); notComputed.push(`A${i + 1} ${title}: no factor`); }
        return { key: o.key, number: i + 1, title, unit, evidence, scopeText, scope, amountText, amount, factor: f, factorText, kgText, tText, computed, kg };
    });
    const factors: EmissionsFactorRow[] = factorBase.map((b, i) => ({ key: b.f.key, number: b.number, title: b.title, per: b.per, source: b.source, valueText: b.valueText, yearText: b.yearText, value: b.value, usedBy: used[i]! }));
    // The totals: sums of the unrounded values, rounded once.
    const totals: EmissionsTotalRow[] = [];
    const row = (label: string, list: readonly EmissionsActivityRow[], total: boolean) => {
        const done = list.filter(a => a.computed), sum = done.reduce((s, a) => s + a.kg!, 0n);
        totals.push({ label, activities: list.length, computed: done.length, kgText: emissionsFormat(sum, EMISSIONS_AMOUNT_DIGITS[1] + EMISSIONS_FACTOR_DIGITS[1]), tText: emissionsTonnes(sum), total });
    };
    for (const s of [1, 2, 3] as const) row(`Scope ${s}`, activities.filter(a => a.scope === s), false);
    const none = activities.filter(a => a.scope === undefined);
    if (none.some(a => a.computed)) row('No valid scope', none, false);
    row('Total', activities, true);
    if (!objectsIn.length) add('SBN-EMISSIONS-EMPTY', 'No activity or factor is written');
    return { organisation, period, approach, activities, factors, totals, notComputed, notCounted, issues };
}
