// PlantUML Salt wireframe → DDN wireframe.ui@2. Widgets become controls inside one screen frame: text → label, "text" → input,
// [button], [X]/[ ] → checkbox, (X)/( ) → radio, ^a^b^ → dropdown, {/ a | b } → tabs. DDN lays controls out itself, so the grid
// positions of Salt are not carried (controls keep their reading order).
import { Names, q, Writer, type ConversionResult, type Line } from '../common.js';
import { plain, type Context } from './common.js';

type Role = 'ui.label' | 'ui.input' | 'ui.button' | 'ui.checkbox' | 'ui.radio' | 'ui.dropdown' | 'ui.tabs';
interface Control { role: Role; text: string; checked?: boolean; options?: string[]; line: number }

export function fromPlantUmlSalt(lines: Line[], context: Context): ConversionResult {
    const notes = context.notes, controls: Control[] = [];
    const stack: { mode: string; line: number }[] = [];
    let flattened = false, separators = false;
    if (context.header) notes.dropped(lines[0]?.n ?? 0, 'Header not carried');
    if (context.footer) notes.dropped(lines[0]?.n ?? 0, 'Footer not carried');
    const clean = (s: string): string => plain(s.replace(/<&[^>]*>/g, '').replace(/<img:[^>]*>|<\$[^>]*>/g, ''));

    const widgets = (cell: string, n: number): void => {
        let rest = cell.trim();
        while (rest) {
            let m: RegExpExecArray | null;
            if ((m = /^\[\s*([xX])?\s*\]\s*(.*)$/.exec(rest))) { const text = clean(m[2]!); controls.push({ role: 'ui.checkbox', text, ...(m[1] ? { checked: true } : {}), line: n }); return; }
            if ((m = /^\(\s*([xX])?\s*\)\s*(.*)$/.exec(rest))) { const text = clean(m[2]!); controls.push({ role: 'ui.radio', text, ...(m[1] ? { checked: true } : {}), line: n }); return; }
            if ((m = /^\[([^\]]*)\]\s*(.*)$/.exec(rest))) { controls.push({ role: 'ui.button', text: clean(m[1]!), line: n }); rest = m[2]!; continue; }
            if ((m = /^\^([^^]*(?:\^[^^]*)*)\^\s*(.*)$/.exec(rest))) { const options = m[1]!.split('^').map(clean).filter(Boolean); controls.push({ role: 'ui.dropdown', text: '', options, line: n }); rest = m[2]!; continue; }
            if ((m = /^"([^"]*)"\s*(.*)$/.exec(rest))) { controls.push({ role: 'ui.input', text: clean(m[1]!), line: n }); rest = m[2]!; continue; }
            // Plain text up to the next widget.
            const next = rest.search(/\s(?:\[|\(|\^|")/);
            const chunk = next > 0 ? rest.slice(0, next) : rest;
            const text = clean(chunk);
            if (text && !/^[.*=~-]+$/.test(text)) controls.push({ role: 'ui.label', text, line: n }); else if (/^[=~-]{2,}$|^\.\.$/.test(chunk.trim())) separators = true;
            rest = next > 0 ? rest.slice(next).trim() : '';
        }
    };
    const cells = (row: string): string[] => {
        const out: string[] = []; let current = '', bracket = 0, quote = false;
        for (const ch of row) {
            if (ch === '"') quote = !quote;
            if (!quote) { if (ch === '[') bracket++; else if (ch === ']') bracket = Math.max(0, bracket - 1); }
            if (ch === '|' && !quote && bracket === 0) { out.push(current); current = ''; } else current += ch;
        }
        out.push(current);
        return out;
    };
    for (const { n, text } of lines) {
        let t = text.trim(), m: RegExpExecArray | null;
        if (/^(@enduml|@startuml)$/i.test(t)) continue;
        // Opening braces: {, {+, {-, {#, {!, {*, {S, {SI, {/, {T, {^"title"
        const opened: string[] = [];
        while ((m = /^\{(\^?"[^"]*"|SI|S|[+\-#!*\/T])?\s*(.*)$/.exec(t)) && !/^\{\s*\}/.test(t) && (stack.length || opened.length || true) && t.startsWith('{')) {
            opened.push(m[1] ?? ''); t = m[2]!.trim();
            if (!/^\{/.test(t)) break;
        }
        let closes = 0;
        while (t.endsWith('}') && !/\{[^}]*$/.test(t.slice(0, -1)) !== false) { t = t.slice(0, -1).trim(); closes++; if (!t.endsWith('}')) break; }
        for (const mode of opened) {
            stack.push({ mode, line: n });
            if (mode === '#' || mode === '!' || mode === '-') { flattened = true; if (mode === '#') notes.approximated(n, 'A table ({#) is drawn as separate controls in reading order; DDN\'s grid has column names only, no cell contents'); }
            else if (mode === 'T') notes.unsupported(n, 'A tree ({T) is not carried');
            else if (mode === '*') notes.unsupported(n, 'A menu ({*) is not carried');
            else if (mode === 'S' || mode === 'SI') notes.dropped(n, 'Scroll bars not carried');
            else if (/^\^/.test(mode)) { const title = clean(mode.slice(1)); if (title) controls.push({ role: 'ui.label', text: title, line: n }); notes.approximated(n, `Group box "${title}" is drawn as a label; the box is not carried`); }
            else if (mode === '+') notes.approximated(n, 'A bordered group ({+) is not drawn as a box; its controls are placed in the screen');
        }
        const group = stack[stack.length - 1];
        if (t) {
            if (group && (group.mode === 'T' || group.mode === '*')) { /* not carried, reported at the opening */ }
            else if (/[{}]/.test(t.replace(/"[^"]*"/g, ''))) notes.unsupported(n, 'A group inside a row is not converted: ' + t);
            else if (group?.mode === '/') {
                const options = cells(t).map(clean).filter(Boolean);
                if (options.length) controls.push({ role: 'ui.tabs', text: '', options, line: n });
            } else for (const cell of cells(t)) { if (/^\s*(\.|\*)?\s*$/.test(cell)) continue; widgets(cell, n); }
        }
        for (let i = 0; i < closes; i++) { if (!stack.pop()) notes.unsupported(n, 'A closing brace with nothing open'); }
        if (!opened.length && !t && !closes) notes.unsupported(n, 'Line not understood: ' + text.trim());
    }
    if (stack.length) notes.unsupported(stack[stack.length - 1]!.line, 'A group is not closed with "}"');
    void flattened;
    if (separators) notes.dropped(lines[0]?.n ?? 0, 'Separator lines (==, .., ~~, --) not carried');
    if (!controls.length) return { ddn: '', diagram: 'salt', report: [...notes.list, { line: lines[0]?.n ?? 0, kind: 'unsupported', message: 'The Salt wireframe has no controls, so there is nothing to draw' }] };
    notes.approximated(controls[0]!.line, 'Controls are placed by DDN (top to bottom in reading order); the Salt grid layout (columns and rows) is not carried');

    const profile = 'wireframe.ui@2', names = new Names(), out = new Writer();
    const viewName = names.fresh(context.title ?? 'Wireframe'), frame = names.fresh('Screen');
    const ids: string[] = [];
    out.line(0, `view ${q(viewName)} as ${profile}`).line(1, 'with');
    const entries = controls.map(c => ({ c, id: names.fresh(c.text || (c.role === 'ui.tabs' ? 'Tabs' : c.role === 'ui.dropdown' ? 'Dropdown' : c.role.slice(3))) }));
    out.block(2, { regions: [{ id: 'screen-area', name: viewName, scope: { id: frame }, members: entries.map(e => ({ id: e.id })) }] });
    out.line(1, `element ${q(frame)} as ui.frame`).line(2, 'with').block(3, { id: frame });
    for (const { c, id } of entries) {
        ids.push(id);
        const x: Record<string, unknown> = {};
        if (c.checked) x.checked = true;
        if (c.options?.length) x.options = c.options;
        out.line(1, `element ${q(id)} as ${c.role}`).line(2, 'with');
        out.block(3, { id, ...(Object.keys(x).length ? { metadata: { x_ui: x } } : {}) });
    }
    return { ddn: out.toString(), diagram: 'salt', profile, report: notes.list };
}
