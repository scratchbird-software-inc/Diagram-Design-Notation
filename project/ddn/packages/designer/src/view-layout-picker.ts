import {VIEW_SURFACE_PRESETS, getViewSurfacePreset} from '../../profiles/src/view-surfaces.js';
import {createStandardDialog, type StandardDialog} from './dialogs.js';

type LayoutKind = 'dynamic' | 'monitor';
interface LayoutChoice {id: string; label: string; detail: string; hint: string; kind: LayoutKind; width?: number; height?: number}
const style = `
.ddn-ui-dialog.ddn-layout-dialog{max-height:min(780px,calc(100vh - 24px));max-height:min(780px,calc(100dvh - 24px))}
.ddn-layout-intro{margin:0 0 8px;font-size:12px;line-height:1.45;color:var(--ddn-ui-muted)}
.ddn-layout-group{margin-top:12px}.ddn-layout-group h4{margin:0 0 7px;font-size:12px;line-height:1.4;font-weight:650}.ddn-layout-group h4 small{font-weight:400;color:var(--ddn-ui-muted);margin-left:8px}
.ddn-layout-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:8px}
.ddn-ui-dialog .ddn-layout-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;min-width:0;min-height:100px;padding:8px 6px;border:1px solid var(--ddn-ui-border);border-radius:10px;background:var(--ddn-ui-input);color:var(--ddn-ui-text);text-align:center;white-space:normal}
.ddn-layout-card svg{display:block;width:100%;height:46px;color:var(--ddn-ui-accent);pointer-events:none}.ddn-layout-card strong{font-size:12px;line-height:1.3}.ddn-layout-card small{font-size:10px;line-height:1.3;color:var(--ddn-ui-muted);margin-top:auto}
.ddn-ui-dialog .ddn-layout-card:hover,.ddn-ui-dialog .ddn-layout-card:focus-visible{border-color:var(--ddn-ui-accent)}
.ddn-ui-dialog .ddn-layout-card:focus-visible{outline:2px solid var(--ddn-ui-accent);outline-offset:2px}
.ddn-ui-dialog .ddn-layout-card[aria-pressed=true]{border-color:var(--ddn-ui-accent);box-shadow:inset 0 0 0 1px var(--ddn-ui-accent);background:color-mix(in srgb,var(--ddn-ui-accent) 12%,var(--ddn-ui-input))}
.ddn-layout-card[aria-pressed=true]::after{content:'✓';position:absolute;right:5px;top:3px;color:var(--ddn-ui-accent);font-size:13px;font-weight:700}
.ddn-layout-hint{position:sticky;top:0;z-index:2;margin:10px 0 0;min-height:42px;padding:8px 10px;border:1px solid var(--ddn-ui-border);border-radius:8px;background:var(--ddn-ui-input);font-size:11px;line-height:1.45;color:var(--ddn-ui-muted)}
.ddn-layout-card{scroll-margin-top:140px;scroll-margin-bottom:8px}
@media(max-width:380px){.ddn-layout-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.ddn-ui-dialog .ddn-layout-card{min-height:94px;padding:6px}.ddn-layout-card svg{height:40px}}
@media(max-width:260px){.ddn-layout-grid{grid-template-columns:minmax(0,1fr)}}
`;
let nextHint = 0;

function preview(document: Document, choice: LayoutChoice): SVGSVGElement {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 96 54'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    const el = (name: keyof SVGElementTagNameMap, attrs: Record<string, string | number>) => {
        const node = document.createElementNS(NS, name);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
        svg.append(node); return node;
    };
    const paint = {fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'};
    if (choice.kind === 'dynamic') {
        el('rect', {x: 15, y: 5, width: 66, height: 44, rx: 3, ...paint, 'stroke-dasharray': '4 3'});
        el('rect', {x: 23, y: 14, width: 22, height: 13, rx: 2, ...paint});
        el('rect', {x: 52, y: 30, width: 22, height: 12, rx: 2, ...paint});
        el('path', {d: 'M45 21H63V30 M11 5H5V11 M85 43V49H91', ...paint});
    } else {
        const ratio = (choice.width ?? 16) / (choice.height ?? 9), h = 35, w = Math.min(75, h * ratio), x = (96 - w) / 2;
        el('rect', {x, y: 3, width: w, height: h, rx: 3, ...paint});
        el('path', {d: 'M48 39V46 M34 49H62', ...paint});
        el('path', {d: `M${x + 8} 11H${x + w - 8} M${x + 8} 17H${x + w / 2}`, ...paint, opacity: .65});
        el('rect', {x: x + 8, y: 22, width: Math.max(9, w * .25), height: 9, rx: 1, ...paint, opacity: .55});
        el('path', {d: `M${x + w * .56} 31V25H${x + w * .7}V20H${x + w - 8}`, ...paint});
    }
    return svg;
}

export interface ViewLayoutDialogOptions {
    readonly selected?: string;
    readonly onContinue: (preset: string) => void;
    readonly onBack?: (preset: string) => void;
}

/** Surface choice is independent of the later diagram method and profile. */
export function viewLayoutDialog(host: HTMLElement, options: ViewLayoutDialogOptions): StandardDialog {
    const document = host.ownerDocument;
    let selected = getViewSurfacePreset(options.selected)?.id ?? 'dynamic';
    const dialog = createStandardDialog(host, {title: 'Choose view layout', applyLabel: 'Continue', onApply() {
        if (!getViewSurfacePreset(selected)) throw Error('Choose an available view layout.');
        dialog.close(); options.onContinue(selected);
    }});
    dialog.element.classList.add('ddn-layout-dialog'); dialog.element.style.setProperty('--ddn-ui-dialog-width', '760px');
    const css = document.createElement('style'); css.textContent = style;
    const intro = document.createElement('p'); intro.className = 'ddn-layout-intro';
    intro.textContent = 'Choose the size of the view. Next, choose the diagram or graph it displays.';
    const hint = document.createElement('p'); hint.className = 'ddn-layout-hint'; hint.id = 'ddn-layout-hint-' + (++nextHint); hint.setAttribute('role', 'tooltip'); hint.setAttribute('aria-live', 'polite');
    dialog.body.append(css, intro, hint);
    const available: LayoutChoice[] = VIEW_SURFACE_PRESETS.map(preset => ({
        id: preset.id, label: preset.label, kind: preset.id === 'dynamic' ? 'dynamic' : 'monitor',
        detail: preset.width && preset.height ? `${preset.width} × ${preset.height} px` : 'Fits its contents',
        hint: preset.description + (preset.id === 'dynamic' ? ' Uses the diagram type’s normal appearance defaults.' : ' Fixed size; content fits within the surface. Sans-serif text scales to the display, with dark text on a neutral white background. Customise colours, fonts and branding later.'),
        ...(preset.width && preset.height ? {width: preset.width, height: preset.height} : {}),
    }));
    const choicesById = new Map(available.map(choice => [choice.id, choice]));
    const defaultHint = () => {
        const focused = document.activeElement as HTMLElement | null;
        return (focused && dialog.body.contains(focused) ? choicesById.get(focused.dataset.layout ?? '') : undefined)?.hint
            ?? choicesById.get(selected)!.hint;
    };
    hint.textContent = defaultHint();
    for (const [title, choices] of [['Dynamic and TV dashboards', available]] as const) {
        const section = document.createElement('section'); section.className = 'ddn-layout-group';
        const heading = document.createElement('h4'); heading.textContent = title;
        const grid = document.createElement('div'); grid.className = 'ddn-layout-grid'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', title);
        for (const choice of choices) {
            const tile = document.createElement('button'); tile.type = 'button'; tile.className = 'ddn-layout-card'; tile.dataset.layout = choice.id;
            tile.dataset.surfacePreset = choice.id;
            tile.setAttribute('aria-label', choice.label); tile.title = choice.hint; tile.setAttribute('aria-describedby', hint.id);
            tile.setAttribute('aria-pressed', String(selected === choice.id));
            const label = document.createElement('strong'); label.textContent = choice.label;
            const detail = document.createElement('small'); detail.textContent = choice.detail;
            tile.append(preview(document, choice), label, detail);
            tile.addEventListener('click', () => {
                selected = choice.id;
                for (const button of dialog.body.querySelectorAll<HTMLButtonElement>('.ddn-layout-card[aria-pressed]')) button.setAttribute('aria-pressed', String(button.dataset.layout === selected));
                hint.textContent = choice.hint;
            });
            tile.addEventListener('mouseenter', () => {hint.textContent = choice.hint;});
            tile.addEventListener('focus', () => {hint.textContent = choice.hint;});
            tile.addEventListener('mouseleave', () => {if (document.activeElement !== tile) hint.textContent = defaultHint();});
            tile.addEventListener('blur', () => {if (!tile.matches(':hover')) hint.textContent = defaultHint();});
            grid.append(tile);
        }
        section.append(heading, grid); dialog.body.append(section);
    }
    if (options.onBack) {
        const back = document.createElement('button'); back.type = 'button'; back.textContent = 'Back';
        back.addEventListener('click', () => {dialog.close(); options.onBack!(selected);}); dialog.footer.prepend(back);
    }
    return dialog;
}

export {viewLayoutSource} from './layout-source.js';
