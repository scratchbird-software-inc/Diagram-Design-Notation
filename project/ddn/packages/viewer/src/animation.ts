// Item 1.18 step 3: DDNA playback. A step is a pure function of the drawn scene: it never changes the
// model, and the canvas and exports both draw its result, so an export shows the current step.
//
// Semantics (standard/language/14-ddna-animation.md):
// - Step 0 is the DDN drawing unchanged.
// - show/hide persist from their step on. A target whose first show/hide is `show` is hidden before
//   that step (it builds up); every other target starts visible.
// - highlight, dim and flow apply only during their own step.
// - A connector is hidden while either of its ends is hidden.
// - The view's own `animation` trace (steps of element references) plays as one animation: each step
//   highlights its element, with flow along the connector from the previous element when there is one.
import type { Json, ModelSnapshot, Primitive, Ref, SceneItem } from '@ddn/types';

export type Effect = 'show' | 'hide' | 'highlight' | 'dim' | 'flow';
export interface PlanAction { readonly effect: Effect; readonly target: Ref; readonly color?: string }
export interface PlanStep { readonly caption?: string; readonly duration: number; readonly actions: readonly PlanAction[] }
export interface Plan { readonly name: string; readonly view: Ref; readonly steps: readonly PlanStep[]; /** Each connector's two ends (keys), so a connector hides with either end. */ readonly ends?: ReadonlyMap<string, readonly [string, string]> }

export const highlightColor = '#f59e0b';
const defaultDuration = 1000;
type Rec = Record<string, Json>;
const rec = (v: Json | undefined): Rec => v && typeof v === 'object' && !Array.isArray(v) ? v as Rec : {};
const list = (v: Json | undefined): Json[] => Array.isArray(v) ? v : [];
const str = (v: Json | undefined) => typeof v === 'string' ? v : '';
const key = (ref: Ref) => ref.file + '\0' + ref.id;
const refOf = (v: Json | undefined, file: string): Ref | undefined => { const r = rec(v); return typeof r.id === 'string' ? { file: str(r.file) || file, id: r.id } : undefined; };

/** Every animation in the workarea: DDNA animations, then each view's own trace. */
export function plansOf(snapshot: ModelSnapshot): Plan[] {
    const plans: Plan[] = [], files = list(rec(snapshot.normalized).files).map(rec);
    const relations = files.flatMap(file => list(rec(file.document).definitions).map(rec).filter(d => Array.isArray(d.endpoints)).map(d => ({ file: str(file.location), record: d })));
    const endsOf = (r: { file: string; record: Rec }) => list(r.record.endpoints).map(e => { const end = rec(e); return refOf(end.definition ?? end.target ?? e, r.file); });
    const ends = new Map<string, readonly [string, string]>();
    for (const r of relations) { const [a, b] = endsOf(r); if (a && b && typeof r.record.id === 'string') ends.set(key({ file: r.file, id: r.record.id }), [key(a), key(b)]); }
    for (const file of files) {
        const location = str(file.location), document = rec(file.document);
        for (const raw of list(document.animations)) {
            const animation = rec(raw), view = refOf(animation.view, location);
            if (!view) continue;
            const duration = typeof animation.duration === 'number' ? animation.duration : defaultDuration;
            plans.push({ name: str(animation.name), view, ends, steps: list(animation.steps).map(s => {
                const step = rec(s);
                const actions = list(step.actions).flatMap(a => { const action = rec(a), target = refOf(action.target, location); return target ? [{ effect: str(action.effect) as Effect, target }] : []; });
                return { ...(typeof step.caption === 'string' ? { caption: step.caption } : {}), duration: typeof step.duration === 'number' ? step.duration : duration, actions };
            }) });
        }
    }
    for (const file of files) {
        const location = str(file.location);
        for (const raw of list(rec(file.document).views)) {
            const view = rec(raw), trace = rec(view.animation), steps = list(trace.steps).map(s => refOf(s, location)).filter((r): r is Ref => !!r);
            if (!steps.length || typeof view.id !== 'string') continue;
            const color = str(trace.marker_color) || undefined;
            plans.push({ name: str(trace.label) || str(view.title) || str(view.name) || view.id, view: { file: location, id: view.id }, ends, steps: steps.map((target, i) => {
                const previous = steps[i - 1];
                const connector = previous && relations.find(r => { const [a, b] = endsOf(r); return !!a && !!b && key(a) === key(previous) && key(b) === key(target); });
                const actions: PlanAction[] = [{ effect: 'highlight', target }];
                if (connector && typeof connector.record.id === 'string') actions.push({ effect: 'flow', target: { file: connector.file, id: connector.record.id }, ...(color ? { color } : {}) });
                return { duration: defaultDuration, actions };
            }) });
        }
    }
    return plans;
}

/** Which targets are hidden at `step` (1-based; 0 hides nothing). */
export function hiddenAt(plan: Plan, step: number): Set<string> {
    const hidden = new Set<string>();
    if (step <= 0) return hidden;
    const first = new Map<string, Effect>();
    for (const s of plan.steps) for (const a of s.actions) if ((a.effect === 'show' || a.effect === 'hide') && !first.has(key(a.target))) first.set(key(a.target), a.effect);
    for (const [target, effect] of first) if (effect === 'show') hidden.add(target);
    for (const s of plan.steps.slice(0, step))
        for (const a of s.actions) {
            if (a.effect === 'show') hidden.delete(key(a.target));
            if (a.effect === 'hide') hidden.add(key(a.target));
        }
    return hidden;
}

const fade = (primitives: readonly Primitive[], factor: number): Primitive[] => primitives.map(p => p.kind === 'text'
    ? { ...p, runs: p.runs.map(run => ({ ...run, style: { ...run.style, opacity: (typeof run.style.opacity === 'number' ? run.style.opacity : 1) * factor } })) }
    : 'paint' in p ? { ...p, paint: { ...p.paint, opacity: (typeof p.paint.opacity === 'number' ? p.paint.opacity : 1) * factor } } : p);

function flowing(primitives: readonly Primitive[], color: string): Primitive[] {
    const route = primitives.findIndex(p => p.kind === 'path' && (p.paint.fill === 'none' || p.paint.fill === undefined));
    return primitives.map((p, i) => i === route && p.kind === 'path' ? { ...p, paint: { ...p.paint, 'ddn-motion': { kind: 'flow', marker: 'circle', size: 10, rate: 3, speed: 120, color, pulse: color } } } : p);
}

/** The scene drawn at `step` of `plan`. Items of other views are unchanged. */
export function applyStep(items: readonly SceneItem[], plan: Plan, step: number): SceneItem[] {
    if (step <= 0 || step > plan.steps.length) return [...items];
    const view = key(plan.view), hidden = hiddenAt(plan, step), current = plan.steps[step - 1]!;
    const of = (effect: Effect) => new Map(current.actions.filter(a => a.effect === effect).map(a => [key(a.target), a]));
    const highlight = of('highlight'), dim = of('dim'), flow = of('flow');
    const out: SceneItem[] = [];
    for (const item of items) {
        const target = key(item.target), mine = !!item.view && key(item.view) === view && target !== view;
        if (!mine) { out.push(item); continue; }
        const [a, b] = plan.ends?.get(target) ?? [];
        if (hidden.has(target) || a !== undefined && hidden.has(a) || b !== undefined && hidden.has(b)) continue;
        let primitives = item.primitives;
        if (dim.has(target)) primitives = fade(primitives, 0.25);
        if (flow.has(target)) primitives = flowing(primitives, flow.get(target)!.color ?? highlightColor);
        out.push(primitives === item.primitives ? item : { ...item, primitives });
        if (highlight.has(target)) {
            const b = item.bounds, pad = 6, bounds = { x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2 };
            out.push({ occurrence: 'ddna-highlight:' + item.occurrence, target: item.target, view: item.view, layer: 'overlay', bounds, transform: [1, 0, 0, 1, 0, 0],
                primitives: [{ kind: 'rect', bounds, paint: { fill: 'none', stroke: highlightColor, 'stroke-width': 4, rx: 10, ry: 10, 'ddn-decoration': 'attachment' } }],
                hitTargets: [], accessible: { role: 'presentation', label: 'Highlighted: ' + item.accessible.label }, evidence: item.evidence });
        }
    }
    return out;
}
