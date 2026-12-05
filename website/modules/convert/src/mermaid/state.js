// Mermaid stateDiagram / stateDiagram-v2 → DDN state machine (state.flat@1, or state.composite@1 when states nest).
import { label, Names, Notes, q, Writer } from '../common.js';
export function stateDiagram(lines, title, notes) {
    const states = new Map(), transitions = [], comments = [], scopes = [];
    let direction, inNote;
    const scope = () => scopes[scopes.length - 1];
    const state = (raw, line, end) => {
        const id = raw.trim();
        if (id === '[*]') {
            const owner = scope(), key = `${owner ?? ''}[*]${end === 'source' ? 'start' : 'end'}`;
            if (!states.has(key))
                states.set(key, { id: key, kind: end === 'source' ? 'initial' : 'final', ...(owner ? { parent: owner } : {}), line });
            return key;
        }
        if (!states.has(id))
            states.set(id, { id, kind: 'state', ...(scope() ? { parent: scope() } : {}), line });
        return id;
    };
    for (const { n, text } of lines.slice(1)) {
        const t = text.trim();
        let m;
        if (inNote) {
            if (/^end\s+note$/i.test(t)) {
                comments.push(inNote.join(' '));
                inNote = undefined;
            }
            else
                inNote.push(t);
            continue;
        }
        if ((m = /^note\s+(left of|right of)\s+(\S+)\s*:\s*(.*)$/i.exec(t))) {
            comments.push(`Note ${m[1]} ${m[2]}: ${m[3]}`);
            notes.approximated(n, 'Note kept as a comment in the DDN text');
            continue;
        }
        if ((m = /^note\s+(left of|right of)\s+(\S+)\s*$/i.exec(t))) {
            inNote = [`Note ${m[1]} ${m[2]}:`];
            notes.approximated(n, 'Note kept as a comment in the DDN text');
            continue;
        }
        if ((m = /^direction\s+(TB|TD|BT|LR|RL)$/i.exec(t))) {
            if (scopes.length)
                notes.dropped(n, 'Direction inside a composite state not carried');
            else
                direction = m[1].toUpperCase();
            continue;
        }
        if ((m = /^state\s+"([^"]*)"\s+as\s+(\S+?)\s*(\{)?$/.exec(t))) {
            const id = state(m[2], n, 'source');
            states.get(id).title = m[1];
            if (m[3])
                scopes.push(id);
            continue;
        }
        if ((m = /^state\s+(\S+?)\s*(?:<<\s*(\w+)\s*>>)?\s*(\{)?$/.exec(t))) {
            const id = state(m[1], n, 'source');
            if (m[2])
                notes.approximated(n, `${id}: «${m[2]}» pseudostate drawn as a state`);
            if (m[3])
                scopes.push(id);
            continue;
        }
        if (t === '}') {
            if (!scopes.pop())
                notes.unsupported(n, '"}" with no open composite state');
            continue;
        }
        if (t === '--') {
            notes.approximated(n, 'Concurrent regions (--) are drawn as one region');
            continue;
        }
        if (/^(classDef|class|style|hide|accTitle|accDescr)\b/.test(t) || /:::/.test(t) && !/-->/.test(t)) {
            notes.dropped(n, `"${t.split(/\s/)[0]}" not carried`);
            continue;
        }
        if ((m = /^(\S+)\s*-->\s*(\S+)\s*(?::\s*(.*))?$/.exec(t))) {
            const from = state(m[1].replace(/:::\w+$/, ''), n, 'source'), to = state(m[2].replace(/:::\w+$/, ''), n, 'target');
            transitions.push({ from, to, line: n, ...(m[3]?.trim() ? { text: label(m[3]) } : {}) });
            continue;
        }
        if ((m = /^(\S+)\s*:\s*(.+)$/.exec(t))) {
            const s = states.get(state(m[1], n, 'source'));
            s.title = s.title ? s.title + ' — ' + m[2].trim() : m[2].trim();
            continue;
        }
        if (/^\S+$/.test(t)) {
            state(t, n, 'source');
            continue;
        }
        notes.unsupported(n, 'Statement not understood: ' + t);
    }
    if (scopes.length)
        notes.unsupported(0, 'A composite state is not closed with "}"');
    const composite = [...states.values()].some(s => s.parent);
    const profile = composite ? 'state.composite@1' : 'state.flat@1';
    const names = new Names(), out = new Writer();
    const viewName = names.fresh(title ?? 'States');
    const ids = new Map();
    for (const s of states.values())
        ids.set(s.id, names.name(s.kind === 'state' ? s.id : `${s.parent ? s.parent + ' ' : ''}${s.kind === 'initial' ? 'start' : 'end'}`));
    out.line(0, `view ${q(viewName)} as ${profile}`);
    const layout = direction ? { TB: 'down', TD: 'down', BT: 'up', LR: 'right', RL: 'left' }[direction] : undefined;
    const descendants = (id) => [...states.values()].filter(s => s.parent === id).flatMap(s => [s.id, ...descendants(s.id)]);
    const owners = [...new Set([...states.values()].map(s => s.parent).filter(Boolean))];
    const regionMembers = new Set();
    if (layout || owners.length) {
        out.line(1, 'with');
        if (layout)
            out.block(2, { layout: { direction: layout } });
        if (owners.length)
            out.block(2, { regions: owners.map(owner => {
                    const members = [owner, ...descendants(owner)];
                    members.forEach(m => regionMembers.add(m));
                    return { id: names.fresh(owner + ' region'), name: states.get(owner)?.title ?? owner, scope: { id: ids.get(owner) }, members: members.map(m => ({ id: ids.get(m) })) };
                }) });
    }
    for (const s of states.values()) {
        const name = ids.get(s.id), role = s.kind === 'initial' ? 'state.initial' : s.kind === 'final' ? 'state.final' : 'state.state';
        const shown = s.kind === 'state' ? s.title ?? s.id : undefined;
        out.line(1, `element ${q(name)} as ${role}` + (shown && shown !== name ? ' : ' + q(shown) : ''));
        if (regionMembers.has(s.id))
            out.line(2, 'with').block(3, { id: name });
    }
    for (const c of comments)
        out.comment(1, c);
    for (const tr of transitions) {
        const from = states.get(tr.from), to = states.get(tr.to);
        if (from.kind === 'final' || to.kind === 'initial') {
            notes.unsupported(tr.line, 'A transition into a start or out of an end cannot be drawn');
            continue;
        }
        out.line(1, `connect ${q(ids.get(tr.from))} to ${q(ids.get(tr.to))} as state.transition` + (tr.text ? ' : ' + q(tr.text) : ''));
    }
    return { ddn: out.toString(), diagram: 'stateDiagram', profile, report: notes.list };
}
//# sourceMappingURL=state.js.map