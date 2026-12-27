/**
 * attribution.record@1 (catalogue C160): the shares, the credit table and the checks of one multi-touch attribution record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: journeys (containers with x_attribution value and note), touchpoints (objects written inside a journey with channel, day and note) and the view options
 * attribution_models, position_first, position_last, decay_half_life and value_unit. A record states what was written and does only the allocation arithmetic: per journey and listed model the share of each touch
 * (first, last, linear, position, decay), the credit of a touch (its share times the value of the journey), the credit of each channel (the sum over all journeys) with its percent of the column total and the caption
 * "j journeys, t touches, m models". Nothing says which model is right, claims that a channel caused a conversion or defines a tracking method. The rules are in standard/codex/ATTRIBUTION-RULES.md.
 */
export const ATTRIBUTION_MODELS = ['first', 'last', 'linear', 'position', 'decay'] as const;
export const ATTRIBUTION_JOURNEY_KIND = 'journey', ATTRIBUTION_TOUCH_KIND = 'touch';
export interface AttributionJourneyInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly value?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface AttributionTouchInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly channel?: unknown; readonly day?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export interface AttributionOptions { readonly models?: unknown; readonly first?: unknown; readonly last?: unknown; readonly halfLife?: unknown }
export type AttributionCode = 'DDN-ATTRIBUTION-MODELS' | 'DDN-ATTRIBUTION-WEIGHTS' | 'DDN-ATTRIBUTION-HALFLIFE' | 'DDN-ATTRIBUTION-DAY' | 'DDN-ATTRIBUTION-VALUE' | 'DDN-ATTRIBUTION-CHANNEL' | 'DDN-ATTRIBUTION-KIND' | 'DDN-ATTRIBUTION-OUTSIDE' | 'DDN-ATTRIBUTION-DUPLICATE' | 'DDN-ATTRIBUTION-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface AttributionIssue { readonly code: AttributionCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface AttributionTouch { readonly key: string; readonly channel: string; readonly day: number | undefined; readonly dayWritten: string; readonly note: string }
export interface AttributionJourney {
    readonly key: string; readonly title: string; readonly note: string;
    /** The kind as written when it is not journey ('' otherwise). */
    readonly badKind: string;
    /** The value (1 when not written); undefined when it is written but not read. */
    readonly value: number | undefined; readonly isDefault: boolean; readonly valueWritten: string;
    readonly touches: readonly AttributionTouch[];
}
export interface AttributionColumn {
    readonly model: string; readonly rule: string;
    /** The credit of each channel (same order as the channels of the result), the total and the number of journeys that gave credit. */
    readonly credit: readonly number[]; readonly total: number; readonly counted: number;
}
export interface AttributionResult {
    readonly journeys: readonly AttributionJourney[]; readonly touches: number; readonly models: readonly string[];
    /** Channels as written, in the order of first appearance ('' stands for a touch with no channel). */
    readonly channels: readonly string[]; readonly columns: readonly AttributionColumn[];
    /** What is not drawn: model words not read, a model left out and why, a journey left out of a column, and anything outside a journey, as text. */
    readonly notDrawn: readonly string[];
    readonly issues: readonly AttributionIssue[];
}

const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const same = (t: string): string => t.toLowerCase().replace(/\s+/g, ' ');
/** A number that is not negative from a number or a text of digits with an optional decimal part; undefined otherwise. */
const num = (v: unknown): number | undefined => typeof v === 'number' ? (Number.isFinite(v) && v >= 0 ? v : undefined) : typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()) ? Number(v.trim()) : undefined;
/** A number rounded to two decimals, a half rounded up, written without trailing zeros. */
export const attributionNumber = (n: number): string => String(Math.floor(n * 100 + .5 + 1e-9) / 100);
/** The percent of a column total rounded to the nearest whole percent, a half rounded up; undefined when the total is 0. */
export const attributionPercent = (credit: number, total: number): number | undefined => total > 0 ? Math.floor(100 * credit / total + .5 + 1e-9) : undefined;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "5 journeys, 12 touches, 3 models" ("1 journey", "1 touch", "1 model"). */
export const attributionCaption = (j: number, t: number, m: number): string => `${plural(j, 'journey', 'journeys')}, ${plural(t, 'touch', 'touches')}, ${plural(m, 'model', 'models')}`;
/** The shares of the touches of one journey under one model (they add up to 1); undefined when a decay weight cannot be worked out. */
export function attributionShares(model: string, touches: readonly { readonly day: number | undefined }[], first = 0, last = 0, halfLife = 1): number[] | undefined {
    const n = touches.length, at = (f: (i: number) => number) => touches.map((_, i) => f(i));
    if (model === 'first') return at(i => i === 0 ? 1 : 0);
    if (model === 'last') return at(i => i === n - 1 ? 1 : 0);
    if (model === 'linear') return at(() => 1 / n);
    if (model === 'position') return n === 1 ? [1] : n === 2 ? (first + last > 0 ? [first / (first + last), last / (first + last)] : [.5, .5]) : at(i => (i === 0 ? first : i === n - 1 ? last : (100 - first - last) / (n - 2)) / 100);
    if (touches.some(t => t.day === undefined)) return undefined;
    const w = touches.map(t => Math.pow(2, -t.day! / halfLife)), sum = w.reduce((a, b) => a + b, 0);
    return w.map(v => v / sum);
}

export function computeAttribution(journeysIn: readonly AttributionJourneyInput[], touchesIn: readonly AttributionTouchInput[], options: AttributionOptions = {}): AttributionResult {
    const issues: AttributionIssue[] = [], add = (code: AttributionCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [], missing = (v: unknown) => text(v) === '';
    const journeyKeys = new Set(journeysIn.map(j => j.key)), touchKeys = new Set(touchesIn.map(o => o.key)), byKey = new Map(touchesIn.map(o => [o.key, o] as const));
    for (const j of journeysIn) { const kind = text(j.kind); if (kind && kind !== ATTRIBUTION_JOURNEY_KIND) add('DDN-ATTRIBUTION-KIND', 'A journey kind must be journey', j.key, true); }
    const notTouch = new Set<string>();
    for (const o of touchesIn) { const kind = text(o.kind); if (kind && kind !== ATTRIBUTION_TOUCH_KIND) { add('DDN-ATTRIBUTION-KIND', 'A touch kind must be touch', o.key, true); notTouch.add(o.key); notDrawn.push(`${text(o.title) || 'Untitled'} (kind written: ${kind})`); } }
    // The nesting: a journey inside a journey, an object inside an object (errors, flagged once). The first journey that lists an object holds it.
    const flagged = new Set<string>(), flag = (k: string, message: string) => { if (!flagged.has(k)) { flagged.add(k); add('DDN-ATTRIBUTION-OUTSIDE', message, k, true); } };
    for (const j of journeysIn) for (const m of j.members) if (journeyKeys.has(m)) flag(m, 'No journey inside a journey');
    for (const o of touchesIn) for (const m of o.members ?? []) if (journeyKeys.has(m) || touchKeys.has(m)) flag(m, 'No object inside a touch');
    const holder = new Map<string, string>();
    for (const j of journeysIn) for (const m of j.members) if (touchKeys.has(m) && !holder.has(m)) holder.set(m, j.key);
    // The options.
    const words = text(options.models).split(',').map(w => w.trim()).filter(Boolean), models: string[] = [];
    if (!words.length) add('DDN-ATTRIBUTION-MODELS', 'No attribution model is written', undefined, false, true);
    for (const w of words) {
        if (!(ATTRIBUTION_MODELS as readonly string[]).includes(w)) { add('DDN-ATTRIBUTION-MODELS', `Unknown model word: ${w}`, undefined, true); notDrawn.push(`Model not read: ${w}`); }
        else if (models.includes(w)) { add('DDN-ATTRIBUTION-MODELS', `The model ${w} is listed twice`, undefined, true); notDrawn.push(`Model listed twice: ${w}`); }
        else models.push(w);
    }
    // A written value that is not read is an error; a missing one is only incomplete when the model needs it.
    const read = (v: unknown, ok: (n: number) => boolean, code: AttributionCode, message: string): number | undefined => { if (missing(v)) return undefined; const n = num(v); if (n === undefined || !ok(n)) { add(code, message + `, not ${text(v)}`, undefined, true); return undefined; } return n; };
    const f = read(options.first, n => n <= 100, 'DDN-ATTRIBUTION-WEIGHTS', 'position_first must be a number from 0 to 100'), l = read(options.last, n => n <= 100, 'DDN-ATTRIBUTION-WEIGHTS', 'position_last must be a number from 0 to 100');
    const weights = f !== undefined && l !== undefined && f + l <= 100;
    if (f !== undefined && l !== undefined && f + l > 100) add('DDN-ATTRIBUTION-WEIGHTS', 'position_first and position_last together must be at most 100', undefined, true);
    if (models.includes('position') && (missing(options.first) || missing(options.last))) add('DDN-ATTRIBUTION-WEIGHTS', 'position needs position_first and position_last', undefined, false, true);
    const h = read(options.halfLife, n => n > 0, 'DDN-ATTRIBUTION-HALFLIFE', 'decay_half_life must be a number above 0');
    if (models.includes('decay') && missing(options.halfLife)) add('DDN-ATTRIBUTION-HALFLIFE', 'decay needs decay_half_life', undefined, false, true);
    // The journeys and their touches in the order written.
    const titles = new Set<string>(), channels: string[] = [], firstTouch = new Map<string, string>();
    const journeys: AttributionJourney[] = journeysIn.map(j => {
        const title = text(j.title), id = same(title);
        if (id) { if (titles.has(id)) add('DDN-ATTRIBUTION-DUPLICATE', `Two journeys have the same title: ${title}`, j.key); else titles.add(id); }
        const value = missing(j.value) ? 1 : num(j.value);
        if (value === undefined) add('DDN-ATTRIBUTION-VALUE', `The value must be a number that is not negative, not ${text(j.value)}`, j.key, true);
        const touches: AttributionTouch[] = [];
        for (const m of j.members) {
            const o = byKey.get(m);
            if (!o || notTouch.has(m) || holder.get(m) !== j.key) continue;
            const channel = text(o.channel), day = missing(o.day) ? undefined : num(o.day);
            if (!channel) add('DDN-ATTRIBUTION-CHANNEL', 'This touch has no channel', o.key, false, true);
            if (!missing(o.day) && day === undefined) add('DDN-ATTRIBUTION-DAY', `The day must be a number that is not negative, not ${text(o.day)}`, o.key, true);
            else if (missing(o.day) && models.includes('decay')) add('DDN-ATTRIBUTION-DAY', 'decay needs a day on every touch', o.key, false, true);
            if (!channels.includes(channel)) { channels.push(channel); firstTouch.set(channel, o.key); }
            touches.push({ key: o.key, channel, day, dayWritten: missing(o.day) ? '' : text(o.day), note: text(o.note) });
        }
        if (!touches.length) add('DDN-ATTRIBUTION-EMPTY', 'No touch in this journey', j.key);
        return { key: j.key, title, note: text(j.note), badKind: text(j.kind) !== '' && text(j.kind) !== ATTRIBUTION_JOURNEY_KIND ? text(j.kind) : '', value, isDefault: missing(j.value), valueWritten: value === undefined ? text(j.value) : '', touches };
    });
    for (const o of touchesIn) if (!holder.has(o.key) && !notTouch.has(o.key)) { flag(o.key, 'A touch must be inside a journey'); notDrawn.push(`Outside every journey: ${[text(o.title), 'channel ' + text(o.channel)].filter(Boolean).join(', ')}`); }
    if (!journeysIn.length) add('DDN-ATTRIBUTION-EMPTY', 'No journey is written');
    // Channels that differ only by capital letters.
    const folded = new Map<string, string[]>();
    for (const c of channels) if (c) folded.set(c.toLowerCase(), [...(folded.get(c.toLowerCase()) ?? []), c]);
    for (const list of folded.values()) if (list.length > 1) add('DDN-ATTRIBUTION-CHANNEL', `Channel names differ only by capital letters: ${list.join(', ')}`, firstTouch.get(list[1]!));
    if (!models.length) notDrawn.push('No attribution model is written: no credit is drawn');
    // The columns, one for each listed model that can be worked out; a journey that cannot be worked out is left out of that column and written under the table.
    const columns: AttributionColumn[] = [], rules: Record<string, string> = { first: 'first: all credit to the first touch', last: 'last: all credit to the last touch', linear: 'linear: equal shares', position: `position: first ${f}%, last ${l}%, the rest shared equally`, decay: `decay: credit halves for every ${h} days before the conversion` };
    for (const model of models) {
        if (model === 'position' && !weights) { notDrawn.push('Model left out: position (its weights are missing or not read)'); continue; }
        if (model === 'decay' && h === undefined) { notDrawn.push('Model left out: decay (its half-life is missing or not read)'); continue; }
        const credit = channels.map(() => 0); let total = 0, counted = 0;
        for (const j of journeys) {
            if (j.value === undefined || !j.touches.length) continue;
            const s = attributionShares(model, j.touches, f, l, h);
            if (!s) { notDrawn.push(`Left out of ${model}: ${j.title || 'Untitled'} (a day is missing or not read)`); continue; }
            s.forEach((v, i) => { credit[channels.indexOf(j.touches[i]!.channel)]! += v * j.value!; }); total += j.value; counted++;
        }
        columns.push({ model, rule: rules[model]!, credit, total, counted });
    }
    return { journeys, touches: journeys.reduce((a, j) => a + j.touches.length, 0), models, channels, columns, notDrawn, issues };
}
