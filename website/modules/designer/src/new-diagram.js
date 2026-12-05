import { getViewerHandle } from '../../viewer/src/native.js';
import { uiIcon } from '../../viewer/src/ui-icons.js';
import { quoteText, serializeProperties } from '../../language/src/index.js';
import { createStandardDialog } from './dialogs.js';
import { viewTypePicker, diagramHeader } from './view-picker.js';
import { openDataGrid } from './data-grid.js';
import { profileDisplayName } from './view-labels.js';
import { profileLoadingHost } from '../../runtime/src/profile-loading.js';
import { registrations } from '../../runtime/src/registry.js';
const wizardStyle = `
.ddn-document-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:14px 0 6px}
.ddn-ui-dialog .ddn-document-choice{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:9px;min-width:0;padding:18px 12px;border-radius:12px;white-space:normal;text-align:center}
.ddn-document-choice>.ddn-ui-icon{width:36px;height:36px;color:var(--ddn-ui-accent)}
.ddn-document-choice strong{font-size:13px;line-height:1.35;overflow-wrap:anywhere}
.ddn-document-choice small{font-size:11px;line-height:1.4;color:var(--ddn-ui-muted)}
.ddn-setup-section{margin:12px 0 0}.ddn-setup-section h4{margin:0 0 6px;font-size:12px;font-weight:650}
.ddn-setup-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0}.ddn-setup-row input[type=text]{flex:1 1 10em;min-width:8em}
.ddn-setup-row .ddn-setup-type{font-size:11px;color:var(--ddn-ui-muted)}.ddn-setup-members{display:flex;flex-wrap:wrap;gap:8px;width:100%;font-size:12px}
.ddn-setup-actions{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
@media(max-width:340px){.ddn-document-choices{grid-template-columns:1fr}.ddn-ui-dialog .ddn-document-choice{padding:12px}.ddn-document-choice>.ddn-ui-icon{width:28px;height:28px}}
`;
/** Document hosts own replacement and persistence; this wizard only chooses new source. */
export function newDiagramDialog(viewer, create) {
    const handle = getViewerHandle(viewer), document = handle.ownerDocument;
    const profiles = profileLoadingHost(handle.runtime)?.profiles ?? registrations(handle.runtime.registry).profiles ?? [];
    let workareaName = 'Untitled', viewName = 'NewView', mode = 'workarea';
    const field = (body, caption, value) => {
        const label = document.createElement('label'), input = document.createElement('input');
        input.type = 'text';
        input.value = value;
        input.autocomplete = 'off';
        label.append(document.createTextNode(caption), input);
        body.append(label);
        return input;
    };
    const style = (dialog) => {
        const sheet = document.createElement('style');
        sheet.textContent = wizardStyle;
        dialog.body.prepend(sheet);
        dialog.element.style.setProperty('--ddn-ui-dialog-width', '480px');
    };
    const readName = (input) => {
        if (!input.value.trim()) {
            input.focus();
            throw Error('Enter a workarea name.');
        }
        workareaName = input.value.trim();
    };
    const back = (dialog, label, next) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = label;
        button.addEventListener('click', () => { if (dialog.element.getAttribute('aria-busy') === 'true')
            return; dialog.close(); next(); });
        dialog.footer.prepend(button);
    };
    function chooseDocument() {
        const dialog = createStandardDialog(handle.overlays, { title: 'New document', cancelLabel: 'Cancel' });
        style(dialog);
        const name = field(dialog.body, 'Workarea name', workareaName);
        const choices = document.createElement('div');
        choices.className = 'ddn-document-choices';
        for (const [value, caption, icon, description] of [
            ['workarea', 'Create WorkArea', 'layers', 'Arrange multiple views and documents in one workarea.'],
            ['standalone', 'Create Standalone View', 'fit', 'Create a single view with a workarea that fits its size.'],
        ]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ddn-document-choice';
            button.setAttribute('aria-label', caption);
            const title = document.createElement('strong');
            title.textContent = caption;
            const detail = document.createElement('small');
            detail.textContent = description;
            button.append(uiIcon(document, icon), title, detail);
            button.addEventListener('click', () => {
                try {
                    readName(name);
                    mode = value;
                    dialog.close();
                    if (mode === 'workarea')
                        setupWorkarea();
                    else
                        chooseView();
                }
                catch (error) {
                    dialog.showError(error);
                }
            });
            choices.append(button);
        }
        dialog.body.append(choices);
    }
    const planned = [{ name: 'View 1' }];
    const plannedData = [];
    const slug = (name, used) => { let base = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'view'; if (/^[0-9]/.test(base))
        base = 'v_' + base; let id = base, n = 2; while (used.has(id))
        id = base + '_' + n++; used.add(id); return id; };
    function pickType(onPick) {
        let picker;
        const dialog = createStandardDialog(handle.overlays, { title: 'Choose diagram type', applyLabel: 'Choose', onApply() {
                if (!profiles.some(profile => profile.id === picker.value))
                    throw Error('Choose an available diagram type.');
                onPick(picker.value);
                dialog.close();
            } });
        picker = viewTypePicker(dialog.body, profiles, 'Diagram type');
        const update = () => { dialog.applyButton.disabled = !picker.value; };
        picker.onChange(update);
        update();
    }
    function workareaSource() {
        const used = new Set(), ids = planned.map(v => slug(v.name, used));
        let source = 'workarea ' + quoteText(workareaName) + '\n';
        planned.forEach((view, i) => {
            if (view.dashboard) {
                const members = [...view.dashboard].sort((x, y) => x - y), columns = Math.min(2, Math.max(1, members.length));
                const panels = members.map((m, k) => ({ target: { id: ids[m] }, kind: 'view', layout: { row: Math.floor(k / columns), column: k % columns }, title: planned[m].name }));
                source += diagramHeader(view.name, 'panels.composed@1') + '\n    with\n' + serializeProperties({ id: ids[i], projection: { options: { columns, panels } } }, '        ');
            }
            else
                source += diagramHeader(view.name, view.profile) + '\n    with\n        id ' + quoteText(ids[i]) + '\n';
        });
        for (const data of plannedData)
            source += 'data ' + quoteText(data.name) + '\n    with\n' + serializeProperties({ id: slug(data.name, used), columns: data.columns, rows: data.rows }, '        ');
        return { source, ids };
    }
    function setupWorkarea() {
        const dialog = createStandardDialog(handle.overlays, { title: 'Create WorkArea', applyLabel: 'Create', lockWhileApplying: true, async onApply() {
                readName(name);
                readRows();
                const names = new Set();
                for (const view of planned) {
                    if (!view.name.trim())
                        throw Error('Every view needs a name.');
                    if (view.name === workareaName)
                        throw Error('A view and the workarea must have different names.');
                    if (names.has(view.name))
                        throw Error('View names must be different: ' + view.name);
                    names.add(view.name);
                    if (view.dashboard ? !view.dashboard.size : !view.profile)
                        throw Error(view.dashboard ? `Choose the views shown in the dashboard ${view.name}.` : `Choose a diagram type for ${view.name}.`);
                }
                const { source, ids } = workareaSource(), open = Number(first.value) || 0;
                await create(source);
                const target = handle.scene()?.views.find(v => v.ref.id === ids[open]);
                if (target)
                    await viewer.navigate({ kind: 'fit-view', target: target.ref });
            } });
        style(dialog);
        dialog.element.style.setProperty('--ddn-ui-dialog-width', '560px');
        const name = field(dialog.body, 'Workarea name', workareaName);
        const viewsSection = document.createElement('section');
        viewsSection.className = 'ddn-setup-section';
        const viewsHeading = document.createElement('h4');
        viewsHeading.textContent = 'Views and dashboards';
        const list = document.createElement('div');
        list.setAttribute('role', 'list');
        list.setAttribute('aria-label', 'Views');
        const viewActions = document.createElement('div');
        viewActions.className = 'ddn-setup-actions';
        viewsSection.append(viewsHeading, list, viewActions);
        const dataSection = document.createElement('section');
        dataSection.className = 'ddn-setup-section';
        const dataHeading = document.createElement('h4');
        dataHeading.textContent = 'Data sources (optional)';
        const dataList = document.createElement('div');
        dataList.setAttribute('role', 'list');
        dataList.setAttribute('aria-label', 'Data sources');
        const dataActions = document.createElement('div');
        dataActions.className = 'ddn-setup-actions';
        dataSection.append(dataHeading, dataList, dataActions);
        const firstLabel = document.createElement('label'), first = document.createElement('select');
        first.setAttribute('aria-label', 'Open first');
        firstLabel.append(document.createTextNode('Open first'), first);
        dialog.body.append(viewsSection, dataSection, firstLabel);
        const inputs = [];
        const readRows = () => { inputs.forEach((input, i) => { if (planned[i])
            planned[i].name = input.value.trim(); }); };
        const button = (text, run, host, aria) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; if (aria)
            b.setAttribute('aria-label', aria); b.addEventListener('click', run); host.append(b); return b; };
        const render = () => {
            list.replaceChildren();
            inputs.length = 0;
            planned.forEach((view, i) => {
                const row = document.createElement('div');
                row.className = 'ddn-setup-row';
                row.setAttribute('role', 'listitem');
                const input = document.createElement('input');
                input.type = 'text';
                input.value = view.name;
                input.setAttribute('aria-label', `Name of ${view.dashboard ? 'dashboard' : 'view'} ${i + 1}`);
                inputs.push(input);
                row.append(input);
                if (view.dashboard) {
                    const kind = document.createElement('span');
                    kind.className = 'ddn-setup-type';
                    kind.textContent = 'Dashboard';
                    row.append(kind);
                    const members = document.createElement('div');
                    members.className = 'ddn-setup-members';
                    planned.forEach((other, j) => { if (j === i || other.dashboard)
                        return; const l = document.createElement('label'), box = document.createElement('input'); box.type = 'checkbox'; box.checked = view.dashboard.has(j); box.addEventListener('change', () => { if (box.checked)
                        view.dashboard.add(j);
                    else
                        view.dashboard.delete(j); }); l.append(box, document.createTextNode(other.name)); members.append(l); });
                    if (!members.childElementCount)
                        members.textContent = 'Add views first; a dashboard shows other views.';
                    row.append(members);
                }
                else {
                    const kind = document.createElement('span');
                    kind.className = 'ddn-setup-type';
                    kind.textContent = view.profile ? profileDisplayName(view.profile) : 'No type yet';
                    row.append(kind);
                    button(view.profile ? 'Change type…' : 'Choose type…', () => { readRows(); pickType(profile => { view.profile = profile; render(); }); }, row, `Choose the type of view ${i + 1}`);
                }
                if (planned.length > 1)
                    button('Remove', () => { readRows(); planned.splice(i, 1); for (const v of planned)
                        if (v.dashboard)
                            v.dashboard = new Set([...v.dashboard].filter(k => k !== i).map(k => k > i ? k - 1 : k)); render(); }, row, `Remove ${view.dashboard ? 'dashboard' : 'view'} ${i + 1}`);
                list.append(row);
            });
            const previous = first.value;
            first.replaceChildren(...planned.map((v, i) => new Option(v.name || 'View ' + (i + 1), String(i))));
            first.value = planned[Number(previous)] ? previous : '0';
            dataList.replaceChildren(...plannedData.map((data, i) => {
                const row = document.createElement('div');
                row.className = 'ddn-setup-row';
                row.setAttribute('role', 'listitem');
                const text = document.createElement('span');
                text.textContent = `${data.name} · ${data.columns.length} columns, ${data.rows.length} rows`;
                row.append(text);
                button('Edit…', () => { readRows(); openDataGrid(handle.overlays, { name: data.name, initial: data, done(next) { plannedData[i] = next; render(); } }); }, row, `Edit ${data.name}`);
                button('Remove', () => { readRows(); plannedData.splice(i, 1); render(); }, row, `Remove ${data.name}`);
                return row;
            }));
        };
        button('Add view', () => { readRows(); planned.push({ name: 'View ' + (planned.length + 1) }); render(); }, viewActions);
        button('Add dashboard', () => { readRows(); planned.push({ name: 'Dashboard ' + (planned.filter(v => v.dashboard).length + 1), dashboard: new Set() }); render(); }, viewActions);
        // Typed names are read before any action redraws the list.
        button('Add data source', () => { readRows(); openDataGrid(handle.overlays, { name: 'Data ' + (plannedData.length + 1), done(data) { plannedData.push(data); render(); } }); }, dataActions);
        render();
        back(dialog, 'Back', () => { workareaName = name.value; readRows(); chooseDocument(); });
    }
    function chooseView() {
        let type;
        const dialog = createStandardDialog(handle.overlays, { title: 'Choose diagram type', applyLabel: 'Create view', lockWhileApplying: true, async onApply() {
                viewName = name.value.trim();
                if (!viewName) {
                    name.focus();
                    throw Error('Enter a view name.');
                }
                if (viewName === workareaName) {
                    name.focus();
                    throw Error('The view and workarea must have different names.');
                }
                if (!profiles.some(profile => profile.id === type.value))
                    throw Error('Choose an available diagram type.');
                const header = 'workarea ' + quoteText(workareaName) + '\n' + (mode === 'standalone' ? '    with\n        mode standalone\n' : '');
                await create(header + diagramHeader(viewName, type.value) + '\n');
                const view = handle.scene()?.entries.find(entry => entry.definition.owner === 'view');
                if (view) {
                    handle.select(view.definition.ref, view.item.occurrence);
                    handle.container.dispatchEvent(new CustomEvent('ddn:action', { detail: { action: 'activate-view-tools' } }));
                }
            } });
        type = viewTypePicker(dialog.body, profiles, 'Diagram type');
        const settings = document.createElement('div');
        settings.className = 'ddn-view-type-settings';
        const name = field(settings, 'View name', viewName === workareaName ? viewName + ' View' : viewName);
        dialog.body.append(settings);
        const update = () => {
            settings.hidden = !type.value;
            dialog.applyButton.disabled = !type.value;
            if (type.value) {
                name.focus({ preventScroll: true });
                name.select();
            }
        };
        type.onChange(update);
        update();
        back(dialog, 'Back', () => { viewName = name.value; chooseDocument(); });
    }
    chooseDocument();
}
//# sourceMappingURL=new-diagram.js.map