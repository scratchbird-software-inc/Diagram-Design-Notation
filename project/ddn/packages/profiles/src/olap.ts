import { attributionNumber } from './attribution.js';
/**
 * olap.cube@1 (catalogue C161): the member trees, the pivot and the checks of one OLAP cube, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: dimensions (containers), members (objects inside a dimension, with an optional parent), measures (objects outside every dimension, with one of the aggregation words),
 * facts (objects with `at` coordinates and `values`) and the view options rows, columns, measures, slice and show_totals. A cube states what was written and rolls up only what is safe to roll up: a cell is the
 * aggregation (sum, count, min or max; none for a measure that cannot be rolled up) over the facts whose coordinates fall in the member of its row (the member and its descendants), the member of its column
 * and the slice. It is no query engine, runs no MDX or DAX and never infers a measure. The rules are in standard/codex/OLAP-RULES.md.
 */
export const OLAP_AGGREGATIONS = ['sum', 'count', 'min', 'max', 'none'] as const;
export interface OlapDimensionInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly note?: unknown; readonly members: readonly string[] }
export interface OlapObjectInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly parent?: unknown; readonly aggregation?: unknown; readonly unit?: unknown; readonly note?: unknown; readonly at?: unknown; readonly values?: unknown; readonly members?: readonly string[] }
export interface OlapOptions { readonly rows?: unknown; readonly columns?: unknown; readonly measures?: unknown; readonly slice?: unknown; readonly totals?: unknown }
export type OlapCode = 'DDN-OLAP-DIMENSION' | 'DDN-OLAP-MEMBER' | 'DDN-OLAP-MEASURE' | 'DDN-OLAP-FACT' | 'DDN-OLAP-VIEW' | 'DDN-OLAP-OUTSIDE' | 'DDN-OLAP-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface OlapIssue { readonly code: OlapCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface OlapMember { readonly key: string; readonly name: string; readonly depth: number; readonly leaf: boolean; readonly note: string; readonly set: readonly number[] }
export interface OlapDimension { readonly key: string; readonly title: string; readonly note: string; readonly members: readonly OlapMember[] }
export interface OlapMeasure { readonly key: string; readonly name: string; readonly aggregation: string; readonly unit: string; readonly note: string }
/** One row or column of the pivot: a member (a subtotal when it has children) or the grand total. */
export interface OlapEntry { readonly name: string; readonly depth: number; readonly subtotal: boolean; readonly total: boolean }
export interface OlapResult {
    readonly dimensions: readonly OlapDimension[]; readonly measures: readonly OlapMeasure[]; readonly facts: number;
    /** The pivot, when rows and columns are both readable: the row entries, the column entries, the measures shown (indexes into measures) and the cell texts [row][column][shown measure] ('' blank, 'n/a', or the number). */
    readonly rowsTitle: string; readonly columnsTitle: string; readonly rows: readonly OlapEntry[]; readonly columns: readonly OlapEntry[]; readonly shown: readonly number[]; readonly cells: readonly (readonly (readonly string[])[])[];
    /** The slice as written, `Dimension = Member` for each readable part, and the dimensions that are in neither the rows, the columns nor the slice. */
    readonly slice: readonly string[]; readonly summed: readonly string[];
    /** Lines under the picture: notes of dimensions, members, measures and labelled facts, and everything written but not drawn. */
    readonly notes: readonly string[]; readonly notDrawn: readonly string[];
    readonly issues: readonly OlapIssue[];
}

const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const fold = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "3 dimensions, 2 measures, 20 facts" ("1 dimension", "1 measure", "1 fact"). */
export const olapCaption = (d: number, m: number, f: number): string => `${plural(d, 'dimension', 'dimensions')}, ${plural(m, 'measure', 'measures')}, ${plural(f, 'fact', 'facts')}`;
/** A number written as in a fact: an optional minus, digits and an optional decimal part. */
const read = (v: string): number | undefined => /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : undefined;
/** The parts of `A=B, C=D` as [left, right] pairs; a part that has no equals sign or an empty side gives undefined on that position and is returned in `bad`. */
const pairs = (v: unknown): { ok: [string, string][]; bad: string[] } => {
    const ok: [string, string][] = [], bad: string[] = [];
    for (const part of text(v).split(',').map(p => p.trim()).filter(Boolean)) { const i = part.indexOf('='), a = i < 0 ? '' : part.slice(0, i).trim(), b = i < 0 ? '' : part.slice(i + 1).trim(); if (a && b) ok.push([a, b]); else bad.push(part); }
    return { ok, bad };
};
/** The aggregation of the values of the facts that match a cell ('' when none match; for none: the value of exactly one fact, otherwise n/a). */
export function olapAggregate(aggregation: string, values: readonly number[]): string {
    if (!values.length) return '';
    if (aggregation === 'none') return values.length === 1 ? attributionNumber(values[0]!) : 'n/a';
    return attributionNumber(aggregation === 'count' ? values.length : aggregation === 'min' ? Math.min(...values) : aggregation === 'max' ? Math.max(...values) : values.reduce((a, b) => a + b, 0));
}

export function computeOlap(dimsIn: readonly OlapDimensionInput[], objectsIn: readonly OlapObjectInput[], options: OlapOptions = {}): OlapResult {
    const issues: OlapIssue[] = [], add = (code: OlapCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [], factNotes: string[] = [], missing = (v: unknown) => text(v) === '';
    const dimKeys = new Set(dimsIn.map(d => d.key)), objKeys = new Set(objectsIn.map(o => o.key)), byKey = new Map(objectsIn.map(o => [o.key, o] as const));
    for (const d of dimsIn) { const kind = text(d.kind); if (kind && kind !== 'dimension') add('DDN-OLAP-DIMENSION', 'A dimension kind must be dimension', d.key, true); }
    // The nesting: a dimension inside a dimension, an object inside an object (errors, flagged once). The first dimension that lists an object holds it.
    const flagged = new Set<string>(), flag = (k: string, message: string) => { if (!flagged.has(k)) { flagged.add(k); add('DDN-OLAP-OUTSIDE', message, k, true); } };
    for (const d of dimsIn) for (const m of d.members) if (dimKeys.has(m)) flag(m, 'No dimension inside a dimension');
    for (const o of objectsIn) for (const m of o.members ?? []) if (dimKeys.has(m) || objKeys.has(m)) flag(m, 'No object inside an object');
    const holder = new Map<string, string>();
    for (const d of dimsIn) for (const m of d.members) if (objKeys.has(m) && !holder.has(m)) holder.set(m, d.key);
    // What each object is: a member (inside a dimension), a measure or a fact (outside every dimension).
    const kinds = new Map<string, string>();
    objectsIn.forEach(o => {
        const kind = text(o.kind), name = text(o.title) || 'Untitled';
        if (holder.has(o.key)) {
            if (kind === '' || kind === 'member') kinds.set(o.key, 'member');
            else if (kind === 'fact' || kind === 'measure') { flag(o.key, `A ${kind} must not stand inside a dimension`); notDrawn.push(`Inside a dimension, not read as a ${kind}: ${name}`); }
            else { add('DDN-OLAP-MEMBER', 'A member kind must be member', o.key, true); notDrawn.push(`${name} (kind written: ${kind})`); }
        } else if (kind === 'member') { add('DDN-OLAP-MEMBER', 'A member must stand inside a dimension', o.key, true); flag(o.key, 'A member must stand inside a dimension'); notDrawn.push(`Outside every dimension: ${name}`); }
        else if (kind === 'measure' || kind === 'fact') kinds.set(o.key, kind);
        else if (kind === '') { add('DDN-OLAP-MEASURE', 'This element needs a kind (member, measure or fact)', o.key, false, true); notDrawn.push(`No kind written: ${name}`); }
        else { add('DDN-OLAP-MEASURE', 'An element kind must be member, measure or fact', o.key, true); notDrawn.push(`${name} (kind written: ${kind})`); }
    });
    // The dimensions and their member trees.
    const dimNames = new Map<string, number>(), dimensions: OlapDimension[] = [];
    for (const d of dimsIn) {
        const title = text(d.title);
        if (!title) { add('DDN-OLAP-DIMENSION', 'This dimension has no title', d.key, false, true); notDrawn.push('A dimension with no title'); continue; }
        if (dimNames.has(fold(title))) { add('DDN-OLAP-DIMENSION', `Two dimensions have the same title: ${title}`, d.key); notDrawn.push(`Dimension left out (same title as another): ${title}`); continue; }
        // The members in the order written; a later member of the same name (ignoring capital letters) is an error and is left out.
        const raw: { key: string; name: string; parent: string; note: string }[] = [], seen = new Set<string>();
        for (const m of d.members) {
            const o = byKey.get(m);
            if (!o || kinds.get(m) !== 'member' || holder.get(m) !== d.key) continue;
            const name = text(o.title);
            if (!name) { add('DDN-OLAP-MEMBER', 'This member has no title', m, false, true); notDrawn.push(`A member of ${title} with no title`); continue; }
            if (seen.has(fold(name))) { add('DDN-OLAP-MEMBER', `Two members of ${title} have the same title: ${name}`, m, true); notDrawn.push(`Member left out (same title in ${title}): ${name}`); continue; }
            seen.add(fold(name)); raw.push({ key: m, name, parent: text(o.parent), note: text(o.note) });
        }
        const index = new Map(raw.map((r, i) => [fold(r.name), i] as const));
        const parent = raw.map((r, i) => { if (!r.parent) return -1; const p = index.get(fold(r.parent)); if (p === undefined) { add('DDN-OLAP-MEMBER', `The parent of ${r.name} is not a member of ${title}: ${r.parent}`, r.key, true); notDrawn.push(`Parent not read: ${r.parent} (parent of ${r.name} in ${title}); it is drawn as a top member`); return -1; } return p; });
        // A parent cycle: every member on a cycle is an error and is drawn as a top member.
        const onCycle = raw.map((_, i) => { let k = parent[i]!, n = 0; while (k >= 0 && k !== i && n++ <= raw.length) k = parent[k]!; return k === i; });
        raw.forEach((r, i) => { if (onCycle[i]) { add('DDN-OLAP-MEMBER', `${r.name} is its own ancestor (a parent cycle) in ${title}`, r.key, true); } });
        const eff = parent.map((p, i) => onCycle[i] ? -1 : p), kids = raw.map((_, i) => raw.map((__, j) => j).filter(j => eff[j] === i));
        const order: number[] = [], depthOf: number[] = raw.map(() => 0), walk = (i: number, depth: number) => { order.push(i); depthOf[i] = depth; kids[i]!.forEach(c => walk(c, depth + 1)); };
        raw.forEach((_, i) => { if (eff[i] === -1) walk(i, 0); });
        const sets = (i: number): number[] => [i, ...kids[i]!.flatMap(sets)], pos = new Map(order.map((o, k) => [o, k] as const));
        const members = order.map(i => ({ key: raw[i]!.key, name: raw[i]!.name, depth: depthOf[i]!, leaf: !kids[i]!.length, note: raw[i]!.note, set: sets(i).map(j => pos.get(j)!) }));
        if (!members.length) add('DDN-OLAP-DIMENSION', `The dimension ${title} has no member`, d.key);
        dimNames.set(fold(title), dimensions.length); dimensions.push({ key: d.key, title, note: text(d.note), members });
    }
    if (!dimsIn.length) add('DDN-OLAP-EMPTY', 'No dimension is written');
    // The measures.
    const measures: OlapMeasure[] = [], measureNames = new Map<string, number>(), factsIn: OlapObjectInput[] = [];
    for (const o of objectsIn) {
        if (kinds.get(o.key) === 'fact') factsIn.push(o);
        if (kinds.get(o.key) !== 'measure') continue;
        const name = text(o.title), aggregation = text(o.aggregation);
        if (!name) { add('DDN-OLAP-MEASURE', 'This measure has no title', o.key, false, true); notDrawn.push('A measure with no title'); continue; }
        if (measureNames.has(fold(name))) { add('DDN-OLAP-MEASURE', `Two measures have the same title: ${name}`, o.key); notDrawn.push(`Measure left out (same title as another): ${name}`); continue; }
        if (!aggregation) add('DDN-OLAP-MEASURE', `The measure ${name} needs an aggregation (sum, count, min, max or none)`, o.key, false, true);
        else if (!(OLAP_AGGREGATIONS as readonly string[]).includes(aggregation)) add('DDN-OLAP-MEASURE', `Unknown aggregation word: ${aggregation}`, o.key, true);
        const usable = (OLAP_AGGREGATIONS as readonly string[]).includes(aggregation);
        if (!usable) notDrawn.push(`Measure not drawn: ${name} (aggregation ${aggregation ? 'not read: ' + aggregation : 'not written'})`);
        measureNames.set(fold(name), measures.length); measures.push({ key: o.key, name, aggregation: usable ? aggregation : '', unit: text(o.unit), note: text(o.note) });
    }
    if (!measures.length) add('DDN-OLAP-MEASURE', 'No measure is written');
    if (!factsIn.length) add('DDN-OLAP-EMPTY', 'No fact is written');
    // The view: rows, columns, measures, slice, totals.
    const axis = (v: unknown, name: string): number | undefined => {
        if (missing(v)) { add('DDN-OLAP-VIEW', `${name} needs a dimension`, undefined, false, true); return undefined; }
        const i = dimNames.get(fold(text(v))); if (i === undefined) add('DDN-OLAP-VIEW', `${name} is not a dimension: ${text(v)}`, undefined, true); return i;
    };
    const rowDim = axis(options.rows, 'rows');
    let colDim = axis(options.columns, 'columns');
    if (rowDim !== undefined && rowDim === colDim) { add('DDN-OLAP-VIEW', 'rows and columns must be two different dimensions', undefined, true); colDim = undefined; }
    const sliceAt = new Map<number, number>(), sliceText: string[] = [];
    {
        const { ok, bad } = pairs(options.slice);
        for (const part of bad) { add('DDN-OLAP-VIEW', `slice does not read: ${part}`, undefined, true); notDrawn.push(`Slice part not read: ${part}`); }
        for (const [dn, mn] of ok) {
            const di = dimNames.get(fold(dn)), mi = di === undefined ? undefined : dimensions[di]!.members.findIndex(m => fold(m.name) === fold(mn));
            if (di === undefined) { add('DDN-OLAP-VIEW', `slice names an unknown dimension: ${dn}`, undefined, true); notDrawn.push(`Slice part not read: ${dn} = ${mn}`); }
            else if (mi === undefined || mi < 0) { add('DDN-OLAP-VIEW', `slice names an unknown member of ${dimensions[di]!.title}: ${mn}`, undefined, true); notDrawn.push(`Slice part not read: ${dn} = ${mn}`); }
            else if (di === rowDim || di === colDim || sliceAt.has(di)) { add('DDN-OLAP-VIEW', `slice names ${dimensions[di]!.title}, which is already in the rows, the columns or the slice`, undefined, true); notDrawn.push(`Slice part not read: ${dn} = ${mn}`); }
            else { sliceAt.set(di, mi); sliceText.push(`${dimensions[di]!.title} = ${dimensions[di]!.members[mi]!.name}`); }
        }
    }
    let totals = true;
    if (!missing(options.totals)) { const t = fold(text(options.totals)); if (t === 'true') totals = true; else if (t === 'false') totals = false; else add('DDN-OLAP-VIEW', `show_totals must be true or false, not ${text(options.totals)}`, undefined, true); }
    let shown: number[] = measures.map((m, i) => m.aggregation ? i : -1).filter(i => i >= 0);
    if (!missing(options.measures)) {
        shown = [];
        for (const name of text(options.measures).split(',').map(p => p.trim()).filter(Boolean)) {
            const i = measureNames.get(fold(name));
            if (i === undefined) { add('DDN-OLAP-VIEW', `measures names an unknown measure: ${name}`, undefined, true); notDrawn.push(`Measure not read in measures: ${name}`); }
            else if (shown.includes(i)) { add('DDN-OLAP-VIEW', `measures lists ${name} twice`, undefined, true); notDrawn.push(`Measure listed twice in measures: ${name}`); }
            else if (!measures[i]!.aggregation) continue;
            else shown.push(i);
        }
    }
    // The facts: coordinates and values; a fact with an error is left out and written.
    interface Fact { at: Map<number, number>; values: Map<number, number> }
    const facts: Fact[] = [], taken = new Map<string, Set<number>>(), needed = new Set<number>([...(rowDim === undefined ? [] : [rowDim]), ...(colDim === undefined ? [] : [colDim]), ...sliceAt.keys()]);
    factsIn.forEach((f, n) => {
        const label = text(f.title) || `Fact ${n + 1}`, left = (why: string) => notDrawn.push(`Fact left out: ${label} (${why})`);
        if (text(f.title) || text(f.note)) factNotes.push(label + (text(f.note) ? ': ' + text(f.note) : ''));
        if (missing(f.at) || missing(f.values)) { add('DDN-OLAP-FACT', `${label} needs ${missing(f.at) ? 'at' : 'values'}`, f.key, false, true); left(missing(f.at) ? 'at is not written' : 'values is not written'); return; }
        const a = pairs(f.at), v = pairs(f.values); let bad = false;
        const fail = (message: string, why: string) => { add('DDN-OLAP-FACT', message, f.key, true); if (!bad) left(why); bad = true; };
        for (const part of a.bad) fail(`${label}: at does not read: ${part}`, 'at does not read');
        for (const part of v.bad) fail(`${label}: values does not read: ${part}`, 'values does not read');
        const at = new Map<number, number>(), values = new Map<number, number>();
        for (const [dn, mn] of a.ok) {
            const di = dimNames.get(fold(dn)); const mi = di === undefined ? -1 : dimensions[di]!.members.findIndex(m => fold(m.name) === fold(mn));
            if (di === undefined) fail(`${label}: unknown dimension in at: ${dn}`, 'unknown dimension');
            else if (mi < 0) fail(`${label}: unknown member of ${dimensions[di]!.title} in at: ${mn}`, 'unknown member');
            else if (at.has(di)) fail(`${label}: at names ${dimensions[di]!.title} twice`, 'a dimension twice in at');
            else { at.set(di, mi); if (!dimensions[di]!.members[mi]!.leaf) add('DDN-OLAP-FACT', `${label} names ${dimensions[di]!.members[mi]!.name}, which has children in ${dimensions[di]!.title}; name leaf members`, f.key); }
        }
        for (const [mn, vn] of v.ok) {
            const mi = measureNames.get(fold(mn)), x = read(vn);
            if (mi === undefined) fail(`${label}: unknown measure in values: ${mn}`, 'unknown measure');
            else if (values.has(mi)) fail(`${label}: values names ${measures[mi]!.name} twice`, 'a measure twice in values');
            else if (x === undefined) fail(`${label}: the value of ${measures[mi]!.name} is not a number: ${vn}`, 'a value is not a number');
            else values.set(mi, x);
        }
        if (bad) return;
        const sig = [...at].sort((p, q) => p[0] - q[0]).map(([d, m]) => d + ':' + m).join('|'), used = taken.get(sig) ?? new Set<number>();
        for (const mi of values.keys()) if (used.has(mi)) fail(`${label}: another fact at the same coordinates already writes ${measures[mi]!.name}`, 'the same coordinates and measure as an earlier fact');
        if (bad) return;
        for (const mi of values.keys()) used.add(mi); taken.set(sig, used);
        const lacking = [...needed].filter(d => !at.has(d)).map(d => dimensions[d]!.title);
        if (lacking.length) { add('DDN-OLAP-FACT', `${label} does not name ${lacking.join(', ')}, so it is left out of the pivot`, f.key); left(`it does not name ${lacking.join(', ')}`); return; }
        facts.push({ at, values });
    });
    const noteLines = [...dimensions.flatMap(d => [...(d.note ? [`${d.title}: ${d.note}`] : []), ...d.members.filter(m => m.note).map(m => `${d.title}, ${m.name}: ${m.note}`)]), ...measures.filter(m => m.note).map(m => `${m.name}: ${m.note}`), ...factNotes];
    // The pivot: one aggregation path. A cell is the aggregate of the values of the facts whose row member, column member and slice members fall in the member sets (a member and its descendants).
    const entries = (di: number): OlapEntry[] => [...dimensions[di]!.members.map(m => ({ name: m.name, depth: m.depth, subtotal: !m.leaf, total: false })), ...(totals ? [{ name: 'Total', depth: 0, subtotal: false, total: true }] : [])];
    const rows = rowDim === undefined || colDim === undefined || !shown.length ? [] : entries(rowDim), columns = rowDim === undefined || colDim === undefined || !shown.length ? [] : entries(colDim);
    if (rowDim !== undefined && colDim !== undefined && !shown.length) notDrawn.push('No measure to show: the pivot is not drawn');
    const inSet = (f: Fact, di: number, set: readonly number[] | undefined) => !set || set.includes(f.at.get(di)!);
    const slices = [...sliceAt].map(([d, m]) => [d, dimensions[d]!.members[m]!.set] as const);
    const cells = rows.map((r, ri) => columns.map((c, ci) => shown.map(mi => {
        const rs = r.total ? undefined : dimensions[rowDim!]!.members[ri]!.set, cs = c.total ? undefined : dimensions[colDim!]!.members[ci]!.set, values: number[] = [];
        for (const f of facts) if (f.values.has(mi) && inSet(f, rowDim!, rs) && inSet(f, colDim!, cs) && slices.every(([d, s]) => inSet(f, d, s))) values.push(f.values.get(mi)!);
        return olapAggregate(measures[mi]!.aggregation, values);
    })));
    const summed = dimensions.filter((_, i) => i !== rowDim && i !== colDim && !sliceAt.has(i)).map(d => d.title);
    return { dimensions, measures, facts: factsIn.length, rowsTitle: rows.length ? dimensions[rowDim!]!.title : '', columnsTitle: columns.length ? dimensions[colDim!]!.title : '', rows, columns, shown, cells, slice: sliceText, summed, notes: noteLines, notDrawn, issues };
}
