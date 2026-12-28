/**
 * wardley.map@1 (catalogue C021): the needs, the components, the dependencies, the movements and the checks of one Wardley map, shared by the verifier and the renderer.
 * Everything comes from what the author wrote: user needs and components (objects, x_wardley.kind need or component) with an evolution from 0 to 1 and, for a component, an optional visibility from 0 to 1;
 * dependencies (assoc connectors from the thing that needs to the thing needed) and movements (an assoc connector from a component to itself with the evolution it moves to). The only derived values are the
 * height of a component that has no written visibility (from the depth of the dependencies), the stage words are never derived and the caption. It never recommends anything and never says that a position proves maturity.
 * The rules, the order of the lists and the bounds are in standard/codex/WARDLEY-MAP-RULES.md.
 */
export interface WardleyObjectInput { readonly key: string; readonly title: string; readonly kind?: unknown; readonly evolution?: unknown; readonly visibility?: unknown; readonly note?: unknown; readonly members?: readonly string[] }
export interface WardleyLinkInput { readonly key: string; readonly from: string; readonly to: string; readonly kind?: unknown; readonly target?: unknown; readonly note?: unknown }
export type WardleyCode = 'DDN-WARDLEY-KIND' | 'DDN-WARDLEY-TITLE' | 'DDN-WARDLEY-VALUE' | 'DDN-WARDLEY-LINK' | 'DDN-WARDLEY-CYCLE' | 'DDN-WARDLEY-MOVEMENT' | 'DDN-WARDLEY-OUTSIDE' | 'DDN-WARDLEY-ALONE' | 'DDN-WARDLEY-SAME-PLACE' | 'DDN-WARDLEY-LIMIT' | 'DDN-WARDLEY-EMPTY';
/** `error` marks a wrong value; `incomplete` marks something only missing (a warning while drafting, an error in a review). An issue with neither is a warning; one with no key belongs to the whole view. */
export interface WardleyIssue { readonly code: WardleyCode; readonly message: string; readonly key?: string | undefined; readonly error?: boolean | undefined; readonly incomplete?: boolean | undefined }
export interface WardleyItem {
    readonly index: number; readonly key: string; readonly kind: 'need' | 'component'; readonly title: string; readonly note: string;
    /** The evolution in whole thousandths, undefined when it is not written or does not read. */
    readonly evolution: number | undefined; readonly evolutionText: string;
    /** The height in whole thousandths: 1000 for a need, the written visibility or the one worked out from the depth for a component. */
    readonly height: number; readonly heightText: string; readonly heightFrom: 'top' | 'written' | 'depth'; readonly level: number;
}
export interface WardleyDependency { readonly key: string; readonly from: number; readonly to: number; readonly cycle: boolean; readonly note: string }
export interface WardleyMovement { readonly key: string; readonly item: number; readonly target: number; readonly targetText: string; readonly note: string }
export interface WardleyResult {
    readonly needs: readonly WardleyItem[];
    readonly components: readonly WardleyItem[];
    /** Needs then components, indexed by `index` (dependencies and movements point into this list). */
    readonly items: readonly WardleyItem[];
    readonly dependencies: readonly WardleyDependency[];
    readonly movements: readonly WardleyMovement[];
    /** The deepest level of the components (0 when there is none). */
    readonly levels: number;
    readonly notes: readonly string[];
    readonly notDrawn: readonly string[];
    readonly issues: readonly WardleyIssue[];
}

export const WARDLEY_MAX_NEEDS = 12, WARDLEY_MAX_COMPONENTS = 60;
const text = (v: unknown): string => v === undefined || v === null ? '' : typeof v === 'string' ? v.trim() : String(v);
const fold = (t: string): string => t.trim().toLowerCase().replace(/\s+/g, ' ');
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** A number from 0 to 1 with at most three decimals, as whole thousandths; undefined when it does not read (a number or a text, no sign, no exponent). */
export function wardleyThousandths(v: unknown): number | undefined {
    const s = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
    const m = /^([01])(?:\.(\d{1,3}))?$/.exec(s);
    if (!m) return undefined;
    const t = Number(m[1]) * 1000 + Number((m[2] ?? '').padEnd(3, '0'));
    return t <= 1000 ? t : undefined;
}
/** Thousandths as drawn, with the trailing zeros left off: 1000 is 1, 500 is 0.5, 250 is 0.25, 0 is 0. */
export const wardleyNumber = (t: number): string => t >= 1000 ? '1' : t <= 0 ? '0' : '0.' + String(t).padStart(3, '0').replace(/0+$/, '');
/** The height of the component at level k of L levels (1 is the level under the needs): 1 - k / (L + 1) in thousandths, a half rounded up, by whole-number arithmetic. */
export const wardleyDepthHeight = (k: number, levels: number): number => Math.floor((2000 * (levels + 1 - k) + (levels + 1)) / (2 * (levels + 1)));
export const wardleyCaption = (needs: number, components: number, dependencies: number, movements: number): string =>
    `${plural(needs, 'need', 'needs')}, ${plural(components, 'component', 'components')}, ${plural(dependencies, 'dependency', 'dependencies')}, ${plural(movements, 'movement', 'movements')}`;

export function computeWardley(objectsIn: readonly WardleyObjectInput[], linksIn: readonly WardleyLinkInput[]): WardleyResult {
    const issues: WardleyIssue[] = [], add = (code: WardleyCode, message: string, key?: string, error?: boolean, incomplete?: boolean) => issues.push({ code, message, key, error, incomplete });
    const notDrawn: string[] = [], keys = new Set(objectsIn.map(o => o.key));
    const name = (t: string) => t || '(no title)';
    // Objects: the kind, the nesting, the title, the evolution and the visibility, the limits.
    interface Draft { key: string; kind: 'need' | 'component'; title: string; note: string; evolution: number | undefined; evolutionText: string; written: number | undefined; }
    const drafts: Draft[] = [], dropped = new Set<string>(), flagged = new Set<string>(), titleOf = new Map<string, string>();
    let nNeeds = 0, nComps = 0, limitSaid = { need: false, component: false };
    for (const o of objectsIn) {
        const kind = text(o.kind);
        titleOf.set(o.key, name(o.title));
        for (const m of o.members ?? []) if (keys.has(m) && !flagged.has(m)) { flagged.add(m); add('DDN-WARDLEY-OUTSIDE', 'No object inside an object', m, true); }
        if (!kind) { add('DDN-WARDLEY-KIND', 'An object needs a kind, need or component: it is not read', o.key, false, true); notDrawn.push(`${name(o.title)}: no kind written, so it is not read`); continue; }
        if (kind !== 'need' && kind !== 'component') { add('DDN-WARDLEY-KIND', `The kind ${kind} is not need or component: the object is not read`, o.key, true); notDrawn.push(`${name(o.title)}: kind ${kind} is not read`); continue; }
        if (kind === 'need' ? nNeeds >= WARDLEY_MAX_NEEDS : nComps >= WARDLEY_MAX_COMPONENTS) {
            dropped.add(o.key);
            if (!limitSaid[kind]) { limitSaid = { ...limitSaid, [kind]: true }; add('DDN-WARDLEY-LIMIT', kind === 'need' ? `More than ${WARDLEY_MAX_NEEDS} needs: the others are not drawn` : `More than ${WARDLEY_MAX_COMPONENTS} components: the others are not drawn`, o.key); }
            notDrawn.push(`${name(o.title)}: over the limit of ${kind === 'need' ? WARDLEY_MAX_NEEDS + ' needs' : WARDLEY_MAX_COMPONENTS + ' components'}, so it is not read`);
            continue;
        }
        if (kind === 'need') nNeeds++; else nComps++;
        if (!o.title) add('DDN-WARDLEY-TITLE', 'A need or component has no title', o.key, false, true);
        const raw = text(o.evolution);
        let evolution: number | undefined, evolutionText = 'not written';
        if (raw) {
            evolution = wardleyThousandths(o.evolution);
            if (evolution === undefined) { evolutionText = `not read: ${raw}`; add('DDN-WARDLEY-VALUE', `The evolution ${raw} is not a number from 0 to 1 with at most three decimals: it has no place on the map`, o.key, true); notDrawn.push(`${name(o.title)}: evolution ${raw} is not read, so it has no place on the map`); }
            else evolutionText = wardleyNumber(evolution);
        } else { add('DDN-WARDLEY-VALUE', 'No evolution is written: it has no place on the map', o.key, false, true); notDrawn.push(`${name(o.title)}: no evolution written, so it has no place on the map`); }
        const vraw = text(o.visibility);
        let written: number | undefined;
        if (vraw) {
            if (kind === 'need') add('DDN-WARDLEY-VALUE', 'A need stands at the top: its visibility is not used', o.key);
            else { written = wardleyThousandths(o.visibility); if (written === undefined) { add('DDN-WARDLEY-VALUE', `The visibility ${vraw} is not a number from 0 to 1 with at most three decimals: the height is worked out from the dependencies`, o.key, true); notDrawn.push(`${name(o.title)}: visibility ${vraw} is not read, so its height comes from the dependencies`); } }
        }
        drafts.push({ key: o.key, kind, title: o.title, note: text(o.note), evolution, evolutionText, written });
    }
    const seenTitle = new Map<string, number>();
    drafts.forEach(d => { const f = fold(d.title); if (!f) return; if (seenTitle.has(f)) add('DDN-WARDLEY-TITLE', `Two elements are called ${d.title}: a line of the lists cannot tell them apart`, d.key); else seenTitle.set(f, 1); });
    const needsD = drafts.filter(d => d.kind === 'need'), compsD = drafts.filter(d => d.kind === 'component'), order = [...needsD, ...compsD], index = new Map(order.map((d, i) => [d.key, i] as const));
    // Links: the kind, the ends, repeats, cycles, the target.
    interface DepD { key: string; from: number; to: number; cycle: boolean; note: string }
    const deps: DepD[] = [], moves: { key: string; item: number; target: number; note: string }[] = [], used = new Map<number, number[]>(), seenDep = new Set<string>(), movedOnce = new Set<number>();
    const reaches = (a: number, b: number): boolean => { const seen = new Set<number>([a]), stack = [a]; while (stack.length) { const u = stack.pop()!; if (u === b) return true; for (const w of used.get(u) ?? []) if (!seen.has(w)) { seen.add(w); stack.push(w); } } return false; };
    const touched = new Set<number>(), notes: { label: string; note: string }[] = [];
    const nm = (k: string) => titleOf.get(k) ?? '(not read)';
    for (const l of linksIn) {
        const kind = text(l.kind), a = index.get(l.from), b = index.get(l.to), label = `${nm(l.from)} to ${nm(l.to)}`;
        if (!kind) { add('DDN-WARDLEY-KIND', 'A link needs a kind, dependency or movement: it is not read', l.key, false, true); notDrawn.push(`Link ${label}: no kind written, so it is not read`); continue; }
        if (kind !== 'dependency' && kind !== 'movement') { add('DDN-WARDLEY-KIND', `The kind ${kind} is not dependency or movement: the link is not read`, l.key, true); notDrawn.push(`Link ${label}: kind ${kind} is not read`); continue; }
        if (dropped.has(l.from) || dropped.has(l.to)) { notDrawn.push(`${kind === 'dependency' ? 'Dependency' : 'Movement'} ${label}: an end is over the limit, so it is not read`); continue; }
        if (kind === 'dependency') {
            if (text(l.target)) add('DDN-WARDLEY-VALUE', 'A dependency has no target: it is not used', l.key);
            if (a === undefined || b === undefined) { add('DDN-WARDLEY-LINK', 'Both ends of a dependency must be a need or a component, and the second end a component: the dependency is not drawn', l.key, true); notDrawn.push(`Dependency ${label}: an end is not a need or a component, so it is not drawn`); continue; }
            if (order[b]!.kind === 'need') { add('DDN-WARDLEY-LINK', 'A dependency cannot end at a need: it is not drawn', l.key, true); notDrawn.push(`Dependency ${label}: it ends at a need, so it is not drawn`); continue; }
            if (a === b) { add('DDN-WARDLEY-LINK', 'A component cannot depend on itself: the dependency is not drawn', l.key, true); notDrawn.push(`Dependency ${label}: a component cannot depend on itself, so it is not drawn`); continue; }
            const id = a + '/' + b;
            if (seenDep.has(id)) { add('DDN-WARDLEY-LINK', 'The same dependency is written twice; the first one written is drawn and used', l.key); notDrawn.push(`Dependency ${label}: written twice, the first is drawn`); continue; }
            seenDep.add(id); touched.add(a); touched.add(b);
            const cycle = reaches(b, a);
            if (cycle) add('DDN-WARDLEY-CYCLE', 'This dependency closes a loop with the dependencies written before it: it is drawn and not used for the heights', l.key, true);
            else used.set(a, [...(used.get(a) ?? []), b]);
            deps.push({ key: l.key, from: a, to: b, cycle, note: text(l.note) });
            if (text(l.note)) notes.push({ label: `Dependency ${label}`, note: text(l.note) });
        } else {
            if (a === undefined || b === undefined || a !== b || order[a]!.kind !== 'component') { add('DDN-WARDLEY-LINK', 'A movement is written from a component to the same component: it is not drawn', l.key, true); notDrawn.push(`Movement ${label}: it is not from a component to itself, so it is not drawn`); continue; }
            const raw = text(l.target);
            if (!raw) { add('DDN-WARDLEY-VALUE', 'A movement needs a target evolution: it is not drawn', l.key, false, true); notDrawn.push(`Movement of ${label.split(' to ')[0]}: no target written, so it is not drawn`); continue; }
            const t = wardleyThousandths(l.target);
            if (t === undefined) { add('DDN-WARDLEY-VALUE', `The target ${raw} is not a number from 0 to 1 with at most three decimals: the movement is not drawn`, l.key, true); notDrawn.push(`Movement of ${nm(l.from)}: target ${raw} is not read, so it is not drawn`); continue; }
            if (movedOnce.has(a)) { add('DDN-WARDLEY-MOVEMENT', 'A component has one movement: the second one written is not drawn', l.key); notDrawn.push(`Movement of ${nm(l.from)} to ${wardleyNumber(t)}: written twice, the first is drawn`); continue; }
            movedOnce.add(a);
            if (order[a]!.evolution === t) add('DDN-WARDLEY-MOVEMENT', 'The target is the evolution the component already has: no arrow is drawn', l.key);
            moves.push({ key: l.key, item: a, target: t, note: text(l.note) });
            if (text(l.note)) notes.push({ label: `Movement of ${nm(l.from)}`, note: text(l.note) });
        }
    }
    // The levels: a need is level 0; a component is one level under the deepest thing that needs it (level 1 when nothing needs it).
    const into = new Map<number, number[]>(); for (const [s, list] of used) for (const t of list) into.set(t, [...(into.get(t) ?? []), s]);
    const levelMemo = new Map<number, number>();
    const levelOf = (i: number): number => { const known = levelMemo.get(i); if (known !== undefined) return known; const v = order[i]!.kind === 'need' ? 0 : Math.max(1, ...(into.get(i) ?? []).map(s => levelOf(s) + 1)); levelMemo.set(i, v); return v; };
    const levels = Math.max(0, ...compsD.map(d => levelOf(index.get(d.key)!)));
    const items: WardleyItem[] = order.map((d, i) => {
        const level = levelOf(i);
        if (d.kind === 'need') return { index: i, key: d.key, kind: d.kind, title: name(d.title), note: d.note, evolution: d.evolution, evolutionText: d.evolutionText, height: 1000, heightText: 'top', heightFrom: 'top' as const, level };
        const height = d.written ?? wardleyDepthHeight(level, levels);
        return { index: i, key: d.key, kind: d.kind, title: name(d.title), note: d.note, evolution: d.evolution, evolutionText: d.evolutionText, height, heightText: wardleyNumber(height), heightFrom: d.written === undefined ? 'depth' as const : 'written' as const, level };
    });
    // Checks over the drawn items.
    for (const it of items) if (!touched.has(it.index)) add('DDN-WARDLEY-ALONE', 'No dependency joins this element', it.key);
    const place = new Map<string, number>();
    for (const it of items) { if (it.evolution === undefined) continue; const id = it.kind === 'need' ? `n${it.evolution}` : `c${it.evolution}/${it.height}`; if (place.has(id)) add('DDN-WARDLEY-SAME-PLACE', `This element stands at the same place as ${items[place.get(id)!]!.title}: the two are drawn on top of each other`, it.key); else place.set(id, it.index); }
    if (!items.length) add('DDN-WARDLEY-EMPTY', 'A Wardley map needs at least one need or component');
    const noteLines = [...items.filter(i => i.kind === 'need' && i.note).map(i => `Need ${i.title}: ${i.note}`), ...items.filter(i => i.kind === 'component' && i.note).map(i => `Component ${i.title}: ${i.note}`), ...notes.map(n => `${n.label}: ${n.note}`)];
    const dependencies = deps.map(d => ({ key: d.key, from: d.from, to: d.to, cycle: d.cycle, note: d.note })), movements = moves.map(m => ({ key: m.key, item: m.item, target: m.target, targetText: wardleyNumber(m.target), note: m.note }));
    return { needs: items.filter(i => i.kind === 'need'), components: items.filter(i => i.kind === 'component'), items, dependencies, movements, levels, notes: noteLines, notDrawn, issues };
}
