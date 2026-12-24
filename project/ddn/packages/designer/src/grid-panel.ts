import type { Json } from '@ddn/types';
import { t } from '../../viewer/src/i18n.js';
import './messages-grid-en.js';
import { addColumn, columns, dashPart, mergeCells, merges, moveColumn, paddingSide, removeColumn, setColumn, setDash, setPaddingSide, setPath, SIDES, unmergeCells, widthMode, type Grid } from './grid-edit.js';

/** The grid panel (rendering-grid.md): a form over the `grid` settings of a view. It loads on demand; the DDN text stays the source of truth. */
type Panel = (title: string, build: (body: HTMLElement) => () => Promise<void>) => HTMLElement;
export interface GridPanelInput {
    readonly document: Document;
    readonly panel: Panel;
    /** The profile id decides what the form offers: kinds and fields for the gantt chart, merges for tables and matrices. */
    readonly profile: string;
    readonly options: { [key: string]: Json };
    readonly commit: (options: { [key: string]: Json }) => Promise<void>;
    /** The groups opened and closed in the viewer this session, and a way to forget them after they are written to the file. */
    readonly session?: () => { readonly open: readonly string[]; readonly closed: readonly string[] };
    readonly forget?: () => void;
}
const isObject = (v: unknown): v is { [key: string]: Json } => !!v && typeof v === 'object' && !Array.isArray(v);
export const gridProfiles = (profile: string) => ({ gantt: profile === 'timeline.gantt@1', merging: /^(?:table|matrix)\./.test(profile) });

export function openGridPanel(input: GridPanelInput): void {
    const { document, profile } = input, kinds = gridProfiles(profile);
    let grid: Grid = isObject(input.options.grid) ? input.options.grid : {};
    let today = typeof input.options.today === 'string' ? input.options.today : '', language = typeof input.options.language === 'string' ? input.options.language : '', usedSession = false;
    input.panel(t('designer.grid.title'), body => {
        const root = document.createElement('div'); body.append(root);
        const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', parent?: HTMLElement) => { const e = document.createElement(tag); if (text) e.textContent = text; parent?.append(e); return e; };
        const labelled = (parent: HTMLElement, label: string, control: HTMLElement) => { const row = make('label', '', parent); row.className = 'ddn-grid-field'; make('span', label, row); row.append(control); control.setAttribute('aria-label', label); return control; };
        // A text edit only records the value: drawing the form again would remove the button a user is about to click. Changes of structure draw it again.
        const update = (next: Grid) => { grid = next; };
        const change = (next: Grid) => { grid = next; render(); };
        const text = (value: Json | undefined, set: (v: string | undefined) => void) => { const e = make('input'); e.type = 'text'; e.value = typeof value === 'string' ? value : ''; e.addEventListener('change', () => set(e.value.trim() === '' ? undefined : e.value.trim())); return e; };
        const num = (value: Json | undefined, set: (v: number | undefined) => void) => { const e = make('input'); e.type = 'number'; e.min = '0'; e.value = typeof value === 'number' ? String(value) : ''; e.addEventListener('change', () => { const n = Number(e.value); set(e.value === '' || !Number.isFinite(n) ? undefined : n); }); return e; };
        const choice = (value: Json | undefined, options: readonly string[], set: (v: string | undefined) => void) => { const e = make('select'); for (const o of ['', ...options]) { const opt = make('option', o === '' ? t('designer.grid.default') : o, e); opt.value = o; } e.value = typeof value === 'string' ? value : ''; e.addEventListener('change', () => set(e.value === '' ? undefined : e.value)); return e; };
        const flag = (value: Json | undefined, set: (v: boolean | undefined) => void) => { const e = make('select'); for (const [v, label] of [['', t('designer.grid.default')], ['yes', t('designer.grid.yes')], ['no', t('designer.grid.no')]]) { const opt = make('option', label, e); opt.value = v!; } e.value = value === true ? 'yes' : value === false ? 'no' : ''; e.addEventListener('change', () => set(e.value === '' ? undefined : e.value === 'yes')); return e; };
        const section = (title: string) => { const fieldset = make('fieldset', '', root), legend = make('legend', title, fieldset); legend.className = 'ddn-grid-legend'; return fieldset; };
        const at = (...path: string[]) => path.reduce<Json | undefined>((v, k) => isObject(v) ? v[k] : undefined, grid);
        const setAt = (path: string[]) => (v: Json | undefined) => update(setPath(grid, path, v));
        const align = ['left', 'center', 'right', 'justify'], valign = ['top', 'middle', 'bottom'], styles = ['solid', 'dashed', 'dotted', 'none'];

        function render(): void {
            root.replaceChildren();
            const header = section(t('designer.grid.header'));
            labelled(header, t('designer.grid.visible'), flag(at('header', 'visible'), setAt(['header', 'visible'])));
            labelled(header, t('designer.grid.background'), text(at('header', 'background'), setAt(['header', 'background'])));
            labelled(header, t('designer.grid.fontSize'), num(at('header', 'font', 'size'), setAt(['header', 'font', 'size'])));
            labelled(header, t('designer.grid.fontColor'), text(at('header', 'font', 'color'), setAt(['header', 'font', 'color'])));
            labelled(header, t('designer.grid.align'), choice(at('header', 'align'), align, setAt(['header', 'align'])));
            labelled(header, t('designer.grid.valign'), choice(at('header', 'valign'), valign, setAt(['header', 'valign'])));

            const rows = section(t('designer.grid.rows'));
            labelled(rows, t('designer.grid.odd'), text(at('stripes', 'odd'), setAt(['stripes', 'odd'])));
            labelled(rows, t('designer.grid.even'), text(at('stripes', 'even'), setAt(['stripes', 'even'])));
            labelled(rows, t('designer.grid.align'), choice(at('align'), align, setAt(['align'])));
            labelled(rows, t('designer.grid.valign'), choice(at('valign'), valign, setAt(['valign'])));
            labelled(rows, t('designer.grid.wrap'), flag(at('wrap'), setAt(['wrap'])));
            labelled(rows, t('designer.grid.fontSize'), num(at('font', 'size'), setAt(['font', 'size'])));

            const lines = section(t('designer.grid.lines'));
            labelled(lines, t('designer.grid.borderStyle'), choice(at('borders', 'style'), styles, setAt(['borders', 'style'])));
            labelled(lines, t('designer.grid.borderColor'), text(at('borders', 'color'), setAt(['borders', 'color'])));
            labelled(lines, t('designer.grid.borderWidth'), num(at('borders', 'width'), setAt(['borders', 'width'])));
            labelled(lines, t('designer.grid.dashDrawn'), num(dashPart(grid, ['borders', 'dash'], 0), v => update(setDash(grid, ['borders', 'dash'], 0, v))));
            labelled(lines, t('designer.grid.dashLeft'), num(dashPart(grid, ['borders', 'dash'], 1), v => update(setDash(grid, ['borders', 'dash'], 1, v))));
            labelled(lines, t('designer.grid.ruleStyle'), choice(at('header', 'border', 'style'), styles, setAt(['header', 'border', 'style'])));
            labelled(lines, t('designer.grid.ruleDashDrawn'), num(dashPart(grid, ['header', 'border', 'dash'], 0), v => update(setDash(grid, ['header', 'border', 'dash'], 0, v))));
            labelled(lines, t('designer.grid.ruleDashLeft'), num(dashPart(grid, ['header', 'border', 'dash'], 1), v => update(setDash(grid, ['header', 'border', 'dash'], 1, v))));
            for (const side of SIDES) labelled(lines, t('designer.grid.padding.' + side), num(paddingSide(grid, side), v => update(setPaddingSide(grid, side, v))));

            const cols = section(t('designer.grid.columns'));
            columns(grid).forEach((column, i) => {
                const row = make('div', '', cols); row.className = 'ddn-grid-column'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', t('designer.grid.columnN', { n: i + 1 }));
                make('strong', t('designer.grid.columnN', { n: i + 1 }), row);
                const edit = (key: string) => (v: Json | undefined) => update(setColumn(grid, i, key, v));
                labelled(row, t('designer.grid.titleField'), text(column.title, edit('title')));
                if (kinds.gantt) {
                    // A gantt chart shows its columns in the order of this list, each bound to a field.
                    labelled(row, t('designer.grid.field'), text(column.field, v => edit('field')(v ?? `column${i + 1}`)));
                    labelled(row, t('designer.grid.kind'), choice(column.kind, ['text', 'hierarchy', 'progress_ring', 'percent'], edit('kind')));
                } else labelled(row, t('designer.grid.index'), num(column.index, v => edit('index')(v ?? i)));
                const mode = widthMode(column.width), width = make('select');
                for (const m of ['auto', 'fill', 'fixed', ...mode === 'custom' ? ['custom'] : []]) { const opt = make('option', m === 'custom' ? t('designer.grid.custom') : m, width); opt.value = m; }
                width.value = mode; labelled(row, t('designer.grid.width'), width);
                width.addEventListener('change', () => change(setColumn(grid, i, 'width', width.value === 'auto' ? undefined : width.value === 'fill' ? 'fill' : width.value === 'fixed' ? 120 : column.width)));
                if (mode === 'fixed') labelled(row, t('designer.grid.widthValue'), num(column.width, edit('width')));
                labelled(row, t('designer.grid.align'), choice(column.align, align, edit('align')));
                labelled(row, t('designer.grid.valign'), choice(column.valign, valign, edit('valign')));
                labelled(row, t('designer.grid.background'), text(column.background, edit('background')));
                const actions = make('div', '', row);
                for (const [label, run] of [...kinds.gantt ? [[t('designer.grid.up'), () => change(moveColumn(grid, i, -1))], [t('designer.grid.down'), () => change(moveColumn(grid, i, 1))]] as const : [], [t('designer.grid.remove'), () => change(removeColumn(grid, i))] as const]) { const b = make('button', label, actions); b.type = 'button'; b.addEventListener('click', run); }
            });
            const add = make('button', t('designer.grid.addColumn'), cols); add.type = 'button'; add.addEventListener('click', () => change(addColumn(grid, kinds.gantt ? { field: `column${columns(grid).length + 1}` } : { index: columns(grid).reduce((n, c) => typeof c.index === 'number' ? Math.max(n, c.index + 1) : n, 0) })));

            if (kinds.gantt) {
                const groups = section(t('designer.grid.groups')), status = make('p', '', groups); status.setAttribute('role', 'status');
                const use = make('button', t('designer.grid.useSession'), groups); use.type = 'button';
                use.addEventListener('click', () => {
                    const session = input.session?.() ?? { open: [], closed: [] };
                    if (!session.open.length && !session.closed.length) { status.textContent = t('designer.grid.sessionNone'); return; }
                    const declared = at('hierarchy', 'collapsed'), file = Array.isArray(declared) ? declared.map(String) : [];
                    const next = [...new Set([...file, ...session.closed])].filter(id => !session.open.includes(id));
                    grid = setPath(grid, ['hierarchy', 'collapsed'], next.length ? next : undefined); usedSession = true;
                    status.textContent = t('designer.grid.sessionUsed', { count: next.length });
                });
                const when = section(t('designer.grid.axis'));
                const todayField = text(today, v => { today = v ?? ''; }), now = make('button', t('designer.grid.todayNow'));
                now.type = 'button'; now.addEventListener('click', () => { const d = new Date(); today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; (todayField as HTMLInputElement).value = today; });
                labelled(when, t('designer.grid.today'), todayField); when.append(now);
                labelled(when, t('designer.grid.language'), choice(language, ['en', 'cs', 'de', 'es', 'fr', 'hi', 'id', 'it', 'ja', 'ko', 'pa', 'pl', 'pt-BR', 'ru', 'sv', 'zh-Hans', 'zh-Hant'], v => { language = v ?? ''; }));
            }
            if (kinds.merging) {
                const cells = section(t('designer.grid.merges')), status = make('p', '', cells); status.setAttribute('role', 'status');
                for (const m of merges(grid)) {
                    const row = make('div', t('designer.grid.mergeLine', { row: m.row, column: m.column, rows: m.rowspan, columns: m.colspan }), cells), b = make('button', t('designer.grid.unmerge'), row);
                    b.type = 'button'; b.addEventListener('click', () => { const next = unmergeCells(grid, m.row, m.column); if ('error' in next) status.textContent = t('designer.grid.' + next.error); else change(next); });
                }
                const form = make('div', '', cells), fields = ['row', 'column', 'rowspan', 'colspan'].map(k => { const e = make('input'); e.type = 'number'; e.min = k.endsWith('span') ? '1' : '0'; e.value = k.endsWith('span') ? '2' : '0'; labelled(form, t('designer.grid.' + k), e); return e as HTMLInputElement; });
                const go = make('button', t('designer.grid.merge'), form); go.type = 'button';
                go.addEventListener('click', () => { const [r, c, rs, cs] = fields.map(f => Number(f.value)) as [number, number, number, number], next = mergeCells(grid, r, c, rs, cs); if ('error' in next) status.textContent = t('designer.grid.' + next.error); else change(next); });
            }
        }
        render();
        return async () => {
            const options = { ...input.options }; if (Object.keys(grid).length) options.grid = grid; else delete options.grid;
            if (kinds.gantt) { if (today) options.today = today; else delete options.today; if (language) options.language = language; else delete options.language; }
            await input.commit(options); if (usedSession) input.forget?.();
        };
    });
}
