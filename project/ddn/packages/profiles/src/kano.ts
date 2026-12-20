/**
 * kano.model@1 (catalogue C068): the table, the categories, the counts and the checks of one Kano model record, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: the view option kano_table (the author's classification table, "functional/dysfunctional=category" parts separated by commas), features (containers) and
 * responses (objects with x_kano functional, dysfunctional, who, note). A record states what was written: a response is classified only by looking its pair up in the author's table; nothing infers a preference
 * from one answer, recommends what to build or applies a threshold or a coefficient. The only derived values are the category of each response, the six counts of each feature, its number of responses,
 * the most common category (only when exactly one category has the highest count) and the caption "f features, r responses". The rules are in standard/codex/KANO-RULES.md.
 */
export const KANO_ANSWERS = ['like', 'expect', 'neutral', 'tolerate', 'dislike'] as const;
export const KANO_CATEGORIES = ['attractive', 'one-dimensional', 'must-be', 'indifferent', 'reverse', 'questionable'] as const;
export const KANO_FEATURE_KIND = 'feature', KANO_RESPONSE_KIND = 'response';

export interface KanoFeatureInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface KanoResponseInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly functional?: unknown; readonly dysfunctional?: unknown; readonly who?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export type KanoCode = 'DDN-KANO-TABLE' | 'DDN-KANO-ANSWER' | 'DDN-KANO-CELL' | 'DDN-KANO-KIND' | 'DDN-KANO-OUTSIDE' | 'DDN-KANO-DUPLICATE' | 'DDN-KANO-EMPTY';
/** `incomplete` marks something only missing (the table): a warning while the file is a draft, an error in a review. `error` marks a wrong value. An issue with no key belongs to the whole view. */
export interface KanoIssue { readonly code: KanoCode; readonly message: string; readonly key?: string | undefined; readonly incomplete?: boolean | undefined; readonly error?: boolean | undefined }
export interface KanoTable {
    /** The category of each cell written, by "functional/dysfunctional" (the first one written when a cell is written twice). */
    readonly cells: ReadonlyMap<string, string>;
    /** The parts that do not read or hold a word that is not a fixed word, as written. */
    readonly bad: readonly string[];
    /** The parts that write a cell again with a different category, as written (the first one is kept). */
    readonly repeated: readonly string[];
    readonly written: boolean;
}
export interface KanoResponse { readonly key: string; readonly title: string; readonly who: string; readonly note: string; readonly functional: string; readonly dysfunctional: string; readonly category: string | undefined }
export interface KanoFeature {
    readonly key: string; readonly title: string; readonly note: string;
    /** The kind as written when it is not feature ('' otherwise): drawn as written. */
    readonly badKind: string;
    readonly responses: readonly KanoResponse[];
    /** The responses in each of the six categories, in the order of KANO_CATEGORIES. */
    readonly counts: readonly number[];
    /** "most common: category", "most common: tie", "most common: none" or "no responses". */
    readonly mostCommon: string;
}
export interface KanoResult {
    readonly table: KanoTable; readonly features: readonly KanoFeature[];
    /** Responses written outside every feature (not counted). */
    readonly outside: readonly KanoResponse[];
    /** Objects with a kind that is not response (not counted): title and kind as written. */
    readonly other: readonly { readonly title: string; readonly kind: string }[];
    readonly issues: readonly KanoIssue[];
}

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
export const same = (text: string): string => text.trim().toLowerCase().replace(/\s+/g, ' ');
const isAnswer = (w: string) => (KANO_ANSWERS as readonly string[]).includes(w), isCategory = (w: string) => (KANO_CATEGORIES as readonly string[]).includes(w);
/** Parses a kano_table text: parts separated by commas, each split at its last equals sign into a pair and a category, the pair split at the slash. Each word must be exactly one of the fixed words once its end spaces are removed. */
export function kanoParseTable(value: unknown): KanoTable {
    const text = clean(value), cells = new Map<string, string>(), bad: string[] = [], repeated: string[] = [];
    for (const raw of text.split(',')) {
        const part = raw.trim();
        if (!part) continue;
        const eq = part.lastIndexOf('='), pair = part.slice(0, eq).split('/').map(w => w.trim()), category = part.slice(eq + 1).trim();
        if (eq <= 0 || pair.length !== 2 || !isAnswer(pair[0]!) || !isAnswer(pair[1]!) || !isCategory(category)) { bad.push(part); continue; }
        const at = pair.join('/'), had = cells.get(at);
        if (had === undefined) cells.set(at, category); else if (had !== category) repeated.push(part);
    }
    return { cells, bad, repeated, written: text !== '' };
}

export function computeKano(featuresIn: readonly KanoFeatureInput[], objectsIn: readonly KanoResponseInput[], tableIn?: unknown): KanoResult {
    const issues: KanoIssue[] = [], table = kanoParseTable(tableIn);
    const add = (code: KanoCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    if (!table.written) add('DDN-KANO-TABLE', 'No kano_table is written', undefined, false, true);
    if (table.bad.length) add('DDN-KANO-TABLE', 'A kano_table part must read functional/dysfunctional=category with the fixed answer and category words', undefined, true);
    if (table.repeated.length) add('DDN-KANO-TABLE', 'A kano_table cell is written twice with different categories', undefined, true);
    const featureKeys = new Set(featuresIn.map(f => f.key)), objectKeys = new Set(objectsIn.map(o => o.key)), byKey = new Map(objectsIn.map(o => [o.key, o] as const));
    for (const f of featuresIn) { const kind = clean(f.kind); if (kind && kind !== KANO_FEATURE_KIND) add('DDN-KANO-KIND', 'The kind of a feature must be feature', f.key, true); }
    const other: { title: string; kind: string }[] = [], notResponse = new Set<string>();
    for (const o of objectsIn) { const kind = clean(o.kind); if (kind && kind !== KANO_RESPONSE_KIND) { add('DDN-KANO-KIND', 'The kind of an object must be response', o.key, true); other.push({ title: clean(o.title), kind }); notResponse.add(o.key); } }
    // The nesting: a feature inside a feature, an object inside an object (errors, flagged once). The first feature that lists an object holds it.
    const flagged = new Set<string>(), flag = (k: string, message: string) => { if (!flagged.has(k)) { flagged.add(k); add('DDN-KANO-OUTSIDE', message, k, true); } };
    for (const f of featuresIn) for (const m of f.members) if (featureKeys.has(m)) flag(m, 'A feature cannot be inside a feature');
    for (const o of objectsIn) for (const m of o.members ?? []) if (featureKeys.has(m) || objectKeys.has(m)) flag(m, 'Nothing can be inside a response');
    const holder = new Map<string, string>();
    for (const f of featuresIn) for (const m of f.members) if (objectKeys.has(m) && !holder.has(m)) holder.set(m, f.key);
    const response = (o: KanoResponseInput): KanoResponse => {
        const f = clean(o.functional), d = clean(o.dysfunctional), okF = isAnswer(f), okD = isAnswer(d);
        if (!okF || !okD) add('DDN-KANO-ANSWER', `A response needs a functional and a dysfunctional answer, each one of ${KANO_ANSWERS.join(', ')}`, o.key, true);
        const category = okF && okD ? table.cells.get(f + '/' + d) : undefined;
        if (okF && okD && table.written && category === undefined) add('DDN-KANO-CELL', `The pair ${f}/${d} is not in the kano_table`, o.key, true);
        return { key: o.key, title: clean(o.title), who: clean(o.who), note: clean(o.note), functional: f, dysfunctional: d, category };
    };
    const titles = new Set<string>();
    const features: KanoFeature[] = featuresIn.map(f => {
        const title = clean(f.title), id = same(title);
        if (id) { if (titles.has(id)) add('DDN-KANO-DUPLICATE', `Two features have the same title: ${title}`, f.key); else titles.add(id); }
        const responses = f.members.filter(m => objectKeys.has(m) && !notResponse.has(m) && holder.get(m) === f.key).map(m => response(byKey.get(m)!));
        const counts = KANO_CATEGORIES.map(c => responses.filter(r => r.category === c).length), top = Math.max(...counts), winners = counts.filter(c => c === top).length;
        if (!responses.length) add('DDN-KANO-EMPTY', 'This feature has no response', f.key);
        const mostCommon = !responses.length ? 'no responses' : top === 0 ? 'most common: none' : winners === 1 ? 'most common: ' + KANO_CATEGORIES[counts.indexOf(top)] : 'most common: tie';
        return { key: f.key, title, note: clean(f.note), badKind: clean(f.kind) !== '' && clean(f.kind) !== KANO_FEATURE_KIND ? clean(f.kind) : '', responses, counts, mostCommon };
    });
    const outside = objectsIn.filter(o => !holder.has(o.key) && !notResponse.has(o.key)).map(o => { flag(o.key, 'A response must stand inside a feature'); return response(o); });
    if (!features.length) add('DDN-KANO-EMPTY', 'No feature is written');
    return { table, features, outside, other, issues };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "4 features, 62 responses" ("1 feature", "1 response" when the number is 1). r counts the responses written inside features. */
export const kanoCaption = (features: number, responses: number): string => `${plural(features, 'feature', 'features')}, ${plural(responses, 'response', 'responses')}`;
