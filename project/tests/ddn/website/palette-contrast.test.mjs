// The website's colour tokens, read from the built stylesheet, keep their contrast minimums in every selectable theme:
// 4.5:1 for text, muted text, links, status colours and text on the brand and amber colours; 3:1 for the strong border and the
// focus ring. A future change to a colour cannot break reading without failing here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const css = readFileSync(join(root, 'website/assets/site.css'), 'utf8');
const themes = ['dark', 'light', 'midnight', 'warm', 'forest', 'graphite', 'contrast-light', 'contrast-dark'];
const names = ['bg', 'surface', 'input', 'text', 'muted', 'border', 'border-strong', 'brand', 'brand-hover', 'on-brand', 'link', 'selection', 'focus', 'accent2', 'on-accent2', 'accent2-text', 'success', 'warning', 'danger', 'info', 'logo-a', 'logo-b'];
function tokens(theme) {
    const block = new RegExp(String.raw`:root(?:,:root)?\[data-theme=${theme}\]\{([^}]*)\}`).exec(css);
    assert.ok(block, `the ${theme} theme has a token block`);
    const values = {};
    for (const [, name, value] of block[1].matchAll(/--([a-z0-9-]+):([^;]+)/g)) values[name] = value.trim();
    for (const name of names) assert.match(values[name] ?? '', /^#[0-9a-f]{6}$/i, `${theme}: --${name} is a plain six-digit hex colour`);
    return values;
}
const channel = value => { const c = parseInt(value, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = hex => .2126 * channel(hex.slice(1, 3)) + .7152 * channel(hex.slice(3, 5)) + .0722 * channel(hex.slice(5, 7));
const ratio = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
for (const theme of themes) test(`${theme}: colour tokens keep their contrast minimums`, () => {
    const t = tokens(theme), problems = [];
    const need = (label, a, b, minimum) => { const r = ratio(t[a], t[b]); if (r < minimum) problems.push(`${label}: --${a} on --${b} is ${r.toFixed(2)}:1, needs ${minimum}`); };
    for (const ground of ['bg', 'surface', 'input']) {
        for (const ink of ['text', 'muted', 'link', 'success', 'warning', 'danger', 'info', 'accent2-text']) need('text', ink, ground, 4.5);
        need('focus ring', 'focus', ground, 3);
        need('strong border', 'border-strong', ground, 3);
    }
    need('selected row', 'text', 'selection', 4.5);
    need('selected row', 'link', 'selection', 4.5);
    need('button', 'on-brand', 'brand', 4.5);
    need('button hover', 'on-brand', 'brand-hover', 4.5);
    need('amber', 'on-accent2', 'accent2', 4.5);
    need('logo upper tone', 'logo-a', 'bg', 3);
    need('logo lower tone', 'logo-b', 'bg', 3);
    need('brand outline', 'brand', 'bg', 3);
    assert.deepEqual(problems, []);
});
