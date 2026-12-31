import type { Json } from '@sbn/types';
import type { SceneItem } from '@sbn/types';
import { t } from './i18n.js';
import './messages-toggle-en.js';

/**
 * Opening and closing the groups of a gantt chart in a viewer (rendering-grid.md, 14.10). It loads the first time a group is drawn, not with the viewer's startup.
 * The state is the viewer's own and is never written to the file: for each view, the groups a person opened and the groups a person closed.
 */
export type GroupState = Record<string, Record<string, Json>>;
const installed = new WeakSet<Element>();

/** Flip the group a control stands for: an open group is closed, a closed one opened. */
function flip(state: GroupState, control: Element): void {
    const view = control.getAttribute('data-view') ?? '', group = decodeURIComponent(control.getAttribute('data-sbn-toggle') ?? '');
    const entry = (state[view] ??= { 'projection.options.session': { open: [], closed: [] } })['projection.options.session'] as { open: string[]; closed: string[] };
    const without = (list: string[]) => list.filter(id => id !== group);
    if (control.getAttribute('aria-expanded') === 'true') { entry.open = without(entry.open); entry.closed = [...without(entry.closed), group]; }
    else { entry.closed = without(entry.closed); entry.open = [...without(entry.open), group]; }
}

/** Put the controls of one drawn item (the marker of each group row) into its element, and listen once on the drawing for a click or Enter or Space on one. */
export function controls(svg: SVGSVGElement, item: Element, scene: SceneItem, state: GroupState, redraw: () => void): void {
    const document = svg.ownerDocument;
    // The first call waits for this file to load, so several drawings of the same item can be waiting at once, and each
    // then arrives here for the same element. Each drawing's controls replace the last's rather than add to them.
    for (const old of Array.from(item.querySelectorAll('[data-sbn-toggle]'))) old.remove();
    for (const hit of scene.hitTargets) {
        const found = /:toggle:(open|closed):(.*)$/.exec(hit.id);
        if (!found) continue;
        const control = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        for (const [name, value] of Object.entries({ x: hit.bounds.x, y: hit.bounds.y, width: hit.bounds.width, height: hit.bounds.height, fill: 'transparent', 'pointer-events': 'all', style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-expanded': found[1] === 'open', 'data-sbn-toggle': found[2]!, 'data-view': JSON.stringify([scene.view.file, scene.view.id]) })) control.setAttribute(name, String(value));
        control.setAttribute('aria-label', t(found[1] === 'open' ? 'viewer.group.collapse' : 'viewer.group.expand', { title: scene.accessible.label }));
        item.append(control);
    }
    if (installed.has(svg)) return;
    installed.add(svg);
    const act = (event: Event, control: Element | null) => { if (!control) return; event.preventDefault(); event.stopPropagation(); flip(state, control); redraw(); };
    svg.addEventListener('click', event => act(event, (event.target as Element).closest('[data-sbn-toggle]')), true);
    svg.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') act(event, (event.target as Element).closest('[data-sbn-toggle]')); }, true);
}
