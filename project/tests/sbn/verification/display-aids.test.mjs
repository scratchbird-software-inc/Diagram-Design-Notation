// Display aids: theme contrast is measured, and "follow the computer" resolves as documented.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const {contrastRatio, uiThemeColours, resolveUIPreferences, UI_THEME_NAMES, UI_PRESENTATION_NAMES} = await import(pathToFileURL(path.join(build, 'ddn/packages/viewer/src/ui-theme.js')));

test('contrast ratio matches the WCAG formula', () => {
    assert.equal(Math.round(contrastRatio('#000000', '#ffffff') * 100) / 100, 21);
    assert.equal(contrastRatio('#777777', '#777777'), 1);
});

test('high-contrast themes reach 7:1 for text, borders, accents and warnings', () => {
    for (const name of ['contrast-light', 'contrast-dark']) {
        const c = uiThemeColours(name);
        for (const surface of [c.bg, c.surface, c.input])
            for (const ink of [c.text, c.muted, c.border, c.accent, c.danger])
                assert.ok(contrastRatio(ink, surface) >= 7, `${name}: ${ink} on ${surface}`);
        assert.ok(contrastRatio(c['accent-text'], c.accent) >= 7, name + ' accent text');
    }
});

test('every theme keeps body text at 4.5:1 or more', () => {
    for (const name of UI_THEME_NAMES) {
        const c = uiThemeColours(name);
        for (const surface of [c.bg, c.surface, c.input]) assert.ok(contrastRatio(c.text, surface) >= 4.5, name);
        assert.ok(contrastRatio(c['accent-text'], c.accent) >= 4.5, name + ' accent text');
    }
});

test('"follow the computer" resolves light, dark, more contrast, forced colours and motion', () => {
    const media = on => query => on.includes(query);
    const dark = '(prefers-color-scheme: dark)', more = '(prefers-contrast: more)', forced = '(forced-colors: active)', still = '(prefers-reduced-motion: reduce)';
    assert.deepEqual(resolveUIPreferences({}, media([])), {theme: 'light', presentation: 'standard', reduceMotion: false});
    assert.deepEqual(resolveUIPreferences({}, media([dark])), {theme: 'dark', presentation: 'standard', reduceMotion: false});
    assert.deepEqual(resolveUIPreferences({}, media([dark, more])), {theme: 'contrast-dark', presentation: 'contrast-dark', reduceMotion: false});
    assert.deepEqual(resolveUIPreferences({}, media([forced])), {theme: 'contrast-light', presentation: 'contrast-light', reduceMotion: false});
    assert.equal(resolveUIPreferences({}, media([still])).reduceMotion, true);
    assert.equal(resolveUIPreferences({theme: 'warm'}, media([dark])).theme, 'warm', 'a chosen theme wins');
    assert.equal(resolveUIPreferences({theme: 'warm', presentation: 'contrast-dark'}, media([])).theme, 'contrast-dark', 'high-contrast profiles choose their colours');
    assert.equal(resolveUIPreferences({presentation: 'low-vision'}, media([])).reduceMotion, true);
    assert.equal(UI_PRESENTATION_NAMES.length, 9);
});
