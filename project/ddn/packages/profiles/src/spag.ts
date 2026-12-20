/**
 * spag.diagram@1 (catalogue C070): the alternatives, the lengths and the checks of one spaghetti diagram, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: places (objects), steps (assoc connects with x_spag path, order and note) and the view options spag_scale, spag_unit. The diagram records the paths the author
 * drew; nothing here measures real movement, optimises a route or names a best alternative. The only derived values are the steps, the distinct places and the length of each alternative (the sum of the
 * straight-line distances between the centres of the two places of each step, times spag_scale when it is written) and the caption "p places, a alternatives, s steps". Rules: standard/codex/SPAG-RULES.md.
 */
export const SPAG_PLACE_KIND = 'place', SPAG_STEP_KIND = 'step';
export type SpagCode = 'DDN-SPAG-SCALE' | 'DDN-SPAG-KIND' | 'DDN-SPAG-STEP' | 'DDN-SPAG-ORDER' | 'DDN-SPAG-DUPLICATE' | 'DDN-SPAG-EMPTY';
export interface SpagPlaceInput { readonly key: string; readonly title: string; readonly kind?: unknown; /** The centre of the place in drawing units, when the renderer knows it (the verifier does not). */ readonly centre?: readonly [number, number] | undefined }
export interface SpagStepInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown; readonly path?: unknown; readonly order?: unknown; readonly note?: unknown }
export interface SpagIssue { readonly code: SpagCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined }
export interface SpagStep { readonly key: string; readonly from: string; readonly to: string; readonly order: number | undefined; readonly note: string; /** The position in the order of its alternative, counted from 1. */ readonly n: number; /** The position of the step among all the steps written in the view, counted from 0. */ readonly written: number; /** The straight-line length in drawing units; undefined when a place has no centre. */ readonly length: number | undefined }
export interface SpagAlternative { readonly name: string; readonly steps: readonly SpagStep[]; readonly places: number; /** The sum of the lengths of the measured steps in drawing units, and how many steps were not measured. */ readonly units: number; readonly notMeasured: number }
export interface SpagScale { /** The scale as a number when it is written and valid, otherwise undefined. */ readonly value: number | undefined; readonly written: boolean; readonly unit: string }
export interface SpagResult {
    readonly scale: SpagScale;
    readonly places: readonly { readonly key: string; readonly title: string }[];
    /** Objects with a kind that is not place, and steps that are not read, as written. */
    readonly other: readonly { readonly title: string; readonly kind: string }[];
    readonly unread: readonly { readonly from: string; readonly to: string; readonly why: string }[];
    readonly alternatives: readonly SpagAlternative[];
    readonly issues: readonly SpagIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export const sameText = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
/** Reads spag_scale: a finite number above 0, written as a number or as text that reads as one. */
export function spagScale(value: unknown, unit: unknown): SpagScale {
    const text = clean(value), written = typeof value === 'number' || text !== '';
    const n = typeof value === 'number' ? value : NUMBER.test(text) ? Number(text) : NaN;
    return { value: Number.isFinite(n) && n > 0 ? n : undefined, written, unit: clean(unit) };
}
/** A number rounded to 2 decimals (half up) and written with the trailing zeros removed. */
export const spagNumber = (n: number): string => String(Math.round(n * 100) / 100);
/** The length of an alternative as the table writes it. */
export function spagLengthText(alt: SpagAlternative, scale: SpagScale): string {
    if (alt.notMeasured >= alt.steps.length) return 'not measured';
    const text = scale.value === undefined ? spagNumber(alt.units) + ' drawing units (uncalibrated)' : spagNumber(alt.units * scale.value) + (scale.unit ? ' ' + scale.unit : '');
    return alt.notMeasured ? `${text} (${alt.notMeasured} ${alt.notMeasured === 1 ? 'step' : 'steps'} not measured)` : text;
}
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "6 places, 2 alternatives, 11 steps" (singular forms for 1). */
export const spagCaption = (places: number, alternatives: number, steps: number): string => `${plural(places, 'place', 'places')}, ${plural(alternatives, 'alternative', 'alternatives')}, ${plural(steps, 'step', 'steps')}`;

export function computeSpag(placesIn: readonly SpagPlaceInput[], stepsIn: readonly SpagStepInput[], scaleIn?: unknown, unitIn?: unknown): SpagResult {
    const issues: SpagIssue[] = [], scale = spagScale(scaleIn, unitIn);
    const add = (code: SpagCode, message: string, key?: string, error?: boolean) => issues.push({ code, message, key, error });
    if (scale.written && scale.value === undefined) add('DDN-SPAG-SCALE', 'spag_scale must be a finite number above 0', undefined, true);
    else if (scale.value !== undefined && !scale.unit) add('DDN-SPAG-SCALE', 'spag_scale is written with no spag_unit');
    else if (!scale.written && scale.unit) add('DDN-SPAG-SCALE', 'spag_unit is written with no spag_scale');
    const other: { title: string; kind: string }[] = [], places: { key: string; title: string }[] = [], titles = new Set<string>();
    for (const p of placesIn) {
        const kind = clean(p.kind);
        if (kind && kind !== SPAG_PLACE_KIND) { add('DDN-SPAG-KIND', 'The kind of an object must be place', p.key, true); other.push({ title: clean(p.title), kind }); continue; }
        const title = clean(p.title), id = sameText(title);
        if (id) { if (titles.has(id)) add('DDN-SPAG-DUPLICATE', `Two places have the same title: ${title}`, p.key); else titles.add(id); }
        places.push({ key: p.key, title });
    }
    const centre = new Map(placesIn.map(p => [p.key, p.centre] as const)), known = new Set(places.map(p => p.key)), title = new Map(placesIn.map(p => [p.key, clean(p.title)] as const));
    const unread: { from: string; to: string; why: string }[] = [], kept: { step: SpagStepInput; order: number | undefined; name: string; id: string }[] = [];
    for (const s of stepsIn) {
        const kind = clean(s.kind), ends = { from: title.get(s.from) ?? '', to: title.get(s.to) ?? '' };
        if (kind && kind !== SPAG_STEP_KIND) { add('DDN-SPAG-KIND', 'The kind of a step must be step', s.key, true); unread.push({ ...ends, why: 'kind ' + kind }); continue; }
        if (!known.has(s.from) || !known.has(s.to)) { add('DDN-SPAG-STEP', 'A step must join two places', s.key, true); unread.push({ ...ends, why: 'an end is not a place' }); continue; }
        if (s.from === s.to) { add('DDN-SPAG-STEP', 'A step cannot start and end at the same place', s.key, true); unread.push({ ...ends, why: 'from a place to itself' }); continue; }
        let order: number | undefined;
        const raw = s.order, text = clean(raw);
        if (raw !== undefined && raw !== null && !(typeof raw === 'string' && text === '')) {
            if (typeof raw === 'number' ? Number.isInteger(raw) : /^[+-]?\d+$/.test(text)) order = typeof raw === 'number' ? raw : Number(text);
            else add('DDN-SPAG-STEP', 'The order of a step must be a whole number', s.key, true);
        }
        const name = clean(s.path);
        kept.push({ step: s, order, name, id: sameText(name) });
    }
    const groups = new Map<string, { name: string; items: typeof kept }>();
    for (const k of kept) { const g = groups.get(k.id) ?? { name: k.name, items: [] }; g.items.push(k); groups.set(k.id, g); }
    const alternatives: SpagAlternative[] = [...groups.values()].map(g => {
        const sorted = g.items.map((k, i) => ({ ...k, sort: k.order ?? i + 1, i })).sort((a, b) => a.sort - b.sort || a.i - b.i);
        const seen = new Set<number>();
        for (const k of sorted) if (k.order !== undefined) { if (seen.has(k.order)) add('DDN-SPAG-ORDER', 'Two steps of this path have the same order', k.step.key); seen.add(k.order); }
        const steps: SpagStep[] = sorted.map((k, i) => {
            const a = centre.get(k.step.from), b = centre.get(k.step.to);
            return { key: k.step.key, from: k.step.from, to: k.step.to, order: k.order, note: clean(k.step.note), n: i + 1, written: stepsIn.indexOf(k.step), length: a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : undefined };
        });
        for (let i = 0; i + 1 < sorted.length; i++) {
            const a = sorted[i]!, b = sorted[i + 1]!;
            if (a.step.to !== b.step.from) add('DDN-SPAG-ORDER', `The path is broken between steps ${i + 1} and ${i + 2}${g.name ? ' of ' + g.name : ''}`, b.step.key);
            if (a.step.from === b.step.from && a.step.to === b.step.to && a.order === b.order) add('DDN-SPAG-DUPLICATE', 'The same step is written twice', b.step.key);
        }
        const measured = steps.filter(s => s.length !== undefined);
        return { name: g.name, steps, places: new Set(steps.flatMap(s => [s.from, s.to])).size, units: measured.reduce((t, s) => t + s.length!, 0), notMeasured: steps.length - measured.length };
    });
    if (!places.length) add('DDN-SPAG-EMPTY', 'No place is written');
    else if (!alternatives.length) add('DDN-SPAG-EMPTY', 'No step is written');
    return { scale, places, other, unread, alternatives, issues };
}
