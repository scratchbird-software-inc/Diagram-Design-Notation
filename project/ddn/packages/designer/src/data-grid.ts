// Designer plan D4: a manual data-source editor. A grid whose first row is the column names and whose
// other rows are the data; it produces an ordinary DDN dataset (columns with types, rows of values).
import {createStandardDialog} from './dialogs.js';

export interface GridData {
    readonly name: string;
    readonly columns: readonly {readonly id: string; readonly type: 'text' | 'number'}[];
    readonly rows: readonly (readonly (string | number | null)[])[];
}

const gridStyle = `.ddn-data-grid-wrap{overflow:auto;max-height:min(50vh,420px);border:1px solid var(--ddn-ui-border);border-radius:6px}
.ddn-data-grid{border-collapse:collapse;font-size:12px}.ddn-data-grid td{padding:0;border:1px solid var(--ddn-ui-border)}
.ddn-data-grid input{box-sizing:border-box;width:9em;border:0;padding:4px 6px;background:transparent;color:var(--ddn-ui-text);font:inherit}
.ddn-data-grid tr:first-child input{font-weight:650;background:color-mix(in srgb,var(--ddn-ui-accent) 10%,transparent)}
.ddn-data-grid-actions{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.ddn-data-grid-note{font-size:12px;color:var(--ddn-ui-muted);margin:4px 0}`;

/** A column is a number column when every non-empty cell in it is a number. */
export function gridToData(name: string, cells: readonly (readonly string[])[]): GridData {
    const [header = [], ...body] = cells;
    const ids = header.map((h, i) => h.trim() || 'column' + (i + 1));
    if (new Set(ids).size !== ids.length) throw Error('Column names must be different.');
    const rows = body.filter(row => row.some(cell => cell.trim()));
    const numeric = ids.map((_, c) => rows.some(row => (row[c] ?? '').trim()) && rows.every(row => { const v = (row[c] ?? '').trim(); return !v || Number.isFinite(Number(v)); }));
    return {
        name, columns: ids.map((id, c) => ({id, type: numeric[c] ? 'number' : 'text'})),
        rows: rows.map(row => ids.map((_, c) => { const v = (row[c] ?? '').trim(); return !v ? null : numeric[c] ? Number(v) : v; })),
    };
}
export function dataToGrid(data: Pick<GridData, 'columns' | 'rows'>): string[][] {
    return [data.columns.map(c => c.id), ...data.rows.map(row => row.map(v => v === null || v === undefined ? '' : String(v)))];
}

/** Opens the grid editor; `done` receives the dataset when the user applies. */
export function openDataGrid(host: HTMLElement, options: {readonly title?: string; readonly name?: string; readonly initial?: Pick<GridData, 'columns' | 'rows'>; readonly done: (data: GridData) => void | Promise<void>}): void {
    const document = host.ownerDocument;
    let cells: string[][] = options.initial ? dataToGrid(options.initial) : [['label', 'value'], ['', ''], ['', '']];
    const dialog = createStandardDialog(host, {title: options.title ?? 'Data source', applyLabel: 'Apply', async onApply() {
        const name = nameInput.value.trim();
        if (!name) { nameInput.focus(); throw Error('Enter a data source name.'); }
        read();
        await options.done(gridToData(name, cells));
        dialog.close();
    }});
    const sheet = document.createElement('style'); sheet.textContent = gridStyle; dialog.body.append(sheet);
    const label = document.createElement('label'), nameInput = document.createElement('input');
    nameInput.type = 'text'; nameInput.value = options.name ?? 'Data'; label.append(document.createTextNode('Data source name'), nameInput); dialog.body.append(label);
    const note = document.createElement('p'); note.className = 'ddn-data-grid-note'; note.textContent = 'The first row holds the column names; the other rows are the data. A column whose values are all numbers becomes a number column.';
    const wrap = document.createElement('div'); wrap.className = 'ddn-data-grid-wrap';
    const table = document.createElement('table'); table.className = 'ddn-data-grid'; table.setAttribute('aria-label', 'Data grid'); wrap.append(table);
    const actions = document.createElement('div'); actions.className = 'ddn-data-grid-actions';
    dialog.body.append(note, wrap, actions);
    const read = () => { cells = [...table.rows].map(row => [...row.cells].map(cell => cell.querySelector('input')!.value)); };
    const render = () => {
        table.replaceChildren();
        const width = Math.max(1, ...cells.map(r => r.length));
        cells.forEach((row, r) => {
            const tr = table.insertRow();
            for (let c = 0; c < width; c++) {
                const input = document.createElement('input'); input.value = row[c] ?? '';
                input.setAttribute('aria-label', r === 0 ? `Column ${c + 1} name` : `Row ${r} column ${c + 1}`);
                tr.insertCell().append(input);
            }
        });
    };
    const action = (text: string, run: () => void) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.addEventListener('click', () => { read(); run(); render(); }); actions.append(b); };
    action('Add row', () => { cells.push(cells[0]!.map(() => '')); });
    action('Add column', () => { cells = cells.map((row, r) => [...row, r === 0 ? 'column' + (row.length + 1) : '']); });
    action('Remove last row', () => { if (cells.length > 1) cells.pop(); });
    action('Remove last column', () => { if (cells[0]!.length > 1) cells = cells.map(row => row.slice(0, -1)); });
    // Pasting tab-separated text (for example from a spreadsheet) fills the grid from the first cell.
    table.addEventListener('paste', event => {
        const text = event.clipboardData?.getData('text/plain') ?? '';
        if (!text.includes('\t') && !text.includes('\n')) return;
        event.preventDefault();
        const pasted = text.replace(/\r/g, '').split('\n').filter((line, i, all) => line || i < all.length - 1).map(line => line.split('\t'));
        cells = pasted; render();
    });
    render();
}
