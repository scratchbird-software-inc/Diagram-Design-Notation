import type { Diagnostic, Json, Ref } from '../../types/src/core.js';
/**
 * View selection rules (item 1.13). One evaluator serves the verifier and the
 * renderer so both see the same items. A rule picks items by role, by eq/in
 * conditions on their own properties and by bounded traversal of connectors; it
 * describes which items a view shows and is re-evaluated on every resolution.
 */
export const SELECTION_MAX_DEPTH = 8, SELECTION_MAX_ITEMS = 10000;
export interface SelectableRecord { readonly file: string; readonly owner: string; readonly record: Readonly<Record<string, unknown>>; readonly ref: Ref }
export type SelectionResolver<T> = (reference: Json | undefined, from: T) => T | undefined;
type Value = unknown;
const isObject = (v: unknown): v is Record<string, Value> => v !== null && typeof v === 'object' && !Array.isArray(v);
const list = (v: Value): Value[] => Array.isArray(v) ? v : [];
const strings = (v: Value): string[] => list(v).filter((x): x is string => typeof x === 'string');
const keyOf = (r: SelectableRecord) => r.file + '\0' + r.ref.id;
const RULE_FIELDS = ['roles', 'filters', 'from', 'via', 'depth', 'direction'];
function path(record: Readonly<Record<string, Value>>, key: string): Value {
    let value: Value = record;
    for (const part of key.split('.')) { if (!isObject(value) || !Object.prototype.hasOwnProperty.call(value, part)) return undefined; value = value[part]; }
    return value;
}
const same = (a: Value, b: Value): boolean => JSON.stringify(a) === JSON.stringify(b);
export interface SelectionOutcome<T> { ruled: boolean; items: T[]; diagnostics: Diagnostic[] }
/** The rule fields of a view: its own, or those of the named rule it uses. */
export function selectionSpec<T extends SelectableRecord>(view: T, resolve: SelectionResolver<T>, diagnostics: Diagnostic[]): Readonly<Record<string, Value>> | undefined {
    const selection = isObject(view.record.selection) ? view.record.selection : {};
    const issue = (message: string) => diagnostics.push({ code: 'DDN-SELECTION-RULE', severity: 'error', message, target: view.ref });
    if (selection.rule === undefined) return selection;
    const rule = resolve(selection.rule as Json, view);
    if (!rule || !['selection', 'selection_rule'].includes(rule.owner)) { issue('selection.rule does not name a selection rule'); return undefined; }
    if (RULE_FIELDS.some(field => selection[field] !== undefined)) issue('A view uses either a named selection rule or its own rule fields, not both');
    return rule.record;
}
/**
 * Items picked by the view's rule, in model order. `ruled` is false when the
 * view has no rule, so callers keep their explicit-only behaviour unchanged.
 */
export function ruleItems<T extends SelectableRecord>(view: T, records: readonly T[], resolve: SelectionResolver<T>, knownKey: (key: string) => boolean = () => true): SelectionOutcome<T> {
    const diagnostics: Diagnostic[] = [];
    const spec = selectionSpec(view, resolve, diagnostics);
    if (!spec) return { ruled: diagnostics.length > 0, items: [], diagnostics };
    const roles = strings(spec.roles), filters = list(spec.filters).filter(isObject), seeds = list(spec.from), via = strings(spec.via);
    if (!roles.length && !filters.length && !seeds.length && !via.length) {
        if (spec.depth !== undefined || spec.direction !== undefined) diagnostics.push({ code: 'DDN-SELECTION-RULE', severity: 'error', message: 'depth and direction apply only with from and via', target: view.ref });
        return { ruled: diagnostics.length > 0, items: [], diagnostics };
    }
    const issue = (code: string, message: string, severity: 'error' | 'warning' = 'error') => diagnostics.push({ code, severity, message, target: view.ref });
    if (seeds.length && !via.length) issue('DDN-SELECTION-RULE', 'from needs via: the connector types to follow');
    if (via.length && !seeds.length) issue('DDN-SELECTION-RULE', 'via needs from: the items to start from');
    if (!seeds.length && (spec.depth !== undefined || spec.direction !== undefined)) issue('DDN-SELECTION-RULE', 'depth and direction apply only with from and via');
    for (const filter of filters) if (typeof filter.key !== 'string' || !knownKey(filter.key)) issue('DDN-SELECTION-KEY', 'Unknown selection filter key: ' + String(filter.key));
    if (diagnostics.some(d => d.severity === 'error')) return { ruled: true, items: [], diagnostics };
    const definitions = records.filter(r => r.owner === 'definition');
    const order = new Map(definitions.map((r, i) => [keyOf(r), i]));
    let candidates: T[];
    if (seeds.length) {
        const depth = typeof spec.depth === 'number' ? Math.max(0, Math.min(SELECTION_MAX_DEPTH, Math.trunc(spec.depth))) : 1;
        const direction = spec.direction === 'out' || spec.direction === 'in' ? spec.direction : 'both';
        const visited = new Map<string, T>();
        let frontier: T[] = [];
        for (const seed of seeds) {
            const item = resolve(seed as Json, view);
            if (!item || item.owner !== 'definition' || item.record.category === 'relation') issue('DDN-SELECTION-SEED', 'Selection start item does not resolve to an element');
            else if (!visited.has(keyOf(item))) { visited.set(keyOf(item), item); frontier.push(item); }
        }
        const steps = new Map<string, T[]>();
        let skipped = false;
        for (const relation of definitions) {
            if (relation.record.category !== 'relation' || !via.includes(String(relation.record.role))) continue;
            const ends = list(relation.record.endpoints).filter(isObject);
            if (ends.length !== 2) { skipped = true; continue; }
            const a = resolve(ends[0]!.definition as Json, relation), b = resolve(ends[1]!.definition as Json, relation);
            if (!a || !b) continue;
            if (direction !== 'in') (steps.get(keyOf(a)) ?? steps.set(keyOf(a), []).get(keyOf(a))!).push(b);
            if (direction !== 'out') (steps.get(keyOf(b)) ?? steps.set(keyOf(b), []).get(keyOf(b))!).push(a);
        }
        if (skipped) issue('DDN-SELECTION-ENDS', 'Connectors with other than two ends are not followed', 'warning');
        for (let step = 0; step < depth && frontier.length; step++) {
            const next: T[] = [];
            for (const item of frontier) for (const neighbour of steps.get(keyOf(item)) ?? []) {
                if (visited.has(keyOf(neighbour))) continue;
                visited.set(keyOf(neighbour), neighbour); next.push(neighbour);
                if (visited.size > SELECTION_MAX_ITEMS) { issue('DDN-SELECTION-LIMIT', 'Selection rule visits more than ' + SELECTION_MAX_ITEMS + ' items'); return { ruled: true, items: [], diagnostics }; }
            }
            frontier = next;
        }
        candidates = [...visited.values()].sort((x, y) => (order.get(keyOf(x)) ?? 0) - (order.get(keyOf(y)) ?? 0));
    } else candidates = definitions.filter(r => r.record.category !== 'relation');
    const items = candidates.filter(item => (!roles.length || roles.includes(String(item.record.role))) && filters.every(filter => {
        const value = path(item.record, String(filter.key));
        if (value === undefined) return false;
        return filter.op === 'in' ? list(filter.value).some(v => same(v, value)) : same(filter.value, value);
    }));
    if (items.length > SELECTION_MAX_ITEMS) { issue('DDN-SELECTION-LIMIT', 'Selection rule selects more than ' + SELECTION_MAX_ITEMS + ' items'); return { ruled: true, items: [], diagnostics }; }
    if (!items.length) issue('DDN-SELECTION-EMPTY', 'Selection rule selects no items', 'warning');
    return { ruled: true, items, diagnostics };
}
/**
 * Connectors shown under selection.relations between_selected (the default):
 * those not already selected, not excluded, whose ends are all shown and
 * whose type the view's profile admits. A binds connector is shown only when a
 * view places it (item 1.1).
 */
export function connectorsBetween<T extends SelectableRecord>(view: T, records: readonly T[], selected: ReadonlySet<string>, excluded: ReadonlySet<string>, resolve: SelectionResolver<T>, admits: (role: string) => boolean): T[] {
    const selection = isObject(view.record.selection) ? view.record.selection : {};
    if ((selection.relations ?? 'between_selected') !== 'between_selected') return [];
    const result: T[] = [];
    for (const relation of records) {
        if (relation.owner !== 'definition' || relation.record.category !== 'relation') continue;
        const k = keyOf(relation), role = String(relation.record.role);
        if (selected.has(k) || excluded.has(k) || role === 'binds' || !admits(role)) continue;
        const ends = list(relation.record.endpoints).filter(isObject);
        if (ends.length < 2) continue;
        if (ends.every(end => { const item = resolve((end.definition ?? end.target ?? end.ref) as Json, relation); return !!item && selected.has(keyOf(item)); })) result.push(relation);
    }
    return result;
}
/** selection.relations none: drop every connector from the view. */
export const showsNoConnectors = (view: SelectableRecord): boolean => isObject(view.record.selection) && view.record.selection.relations === 'none';
export const selectionKey = keyOf;
/** A connector with exactly one end shown in a view (item 1.14). */
export interface Continuation<T> { relation: T; shown: T; far: T; shownEnd: 0 | 1 }
/**
 * Connectors drawn as continuation markers under selection.continuations show:
 * two-ended (placed or not), not excluded, not binds, type admitted by the view's
 * profile, with exactly one end shown. Model order.
 */
export function continuationConnectors<T extends SelectableRecord>(view: T, records: readonly T[], selected: ReadonlySet<string>, excluded: ReadonlySet<string>, resolve: SelectionResolver<T>, admits: (role: string) => boolean): Continuation<T>[] {
    const selection = isObject(view.record.selection) ? view.record.selection : {};
    if (selection.continuations !== 'show') return [];
    const result: Continuation<T>[] = [];
    for (const relation of records) {
        if (relation.owner !== 'definition' || relation.record.category !== 'relation') continue;
        const k = keyOf(relation), role = String(relation.record.role);
        // A placed connector (already selected) continues too; only both-ends-shown ones are ordinary.
        if (excluded.has(k) || role === 'binds' || !admits(role)) continue;
        const ends = list(relation.record.endpoints).filter(isObject);
        if (ends.length !== 2) continue;
        const a = resolve((ends[0]!.definition ?? ends[0]!.target ?? ends[0]!.ref) as Json, relation), b = resolve((ends[1]!.definition ?? ends[1]!.target ?? ends[1]!.ref) as Json, relation);
        if (!a || !b) continue;
        const inA = selected.has(keyOf(a)), inB = selected.has(keyOf(b));
        if (inA !== inB) result.push(inA ? { relation, shown: a, far: b, shownEnd: 0 } : { relation, shown: b, far: a, shownEnd: 1 });
    }
    return result;
}
