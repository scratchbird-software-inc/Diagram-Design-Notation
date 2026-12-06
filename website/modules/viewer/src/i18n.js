const catalogues = new Map();
const listeners = new Set();
let current = 'en';
/** Locales whose script runs right to left (the interface mirrors; diagrams do not). */
const rightToLeft = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'yi', 'dv', 'ug', 'ckb']);
/** The pseudo-locales, generated from English. */
export const PSEUDO_LOCALES = Object.freeze(['en-XA', 'ar-XB']);
/** Add or extend a catalogue. English keys are the full set; other catalogues may be partial. */
export function registerCatalogue(locale, messages) {
    const existing = catalogues.get(locale);
    catalogues.set(locale, Object.freeze({ ...(existing ?? {}), ...messages }));
}
/** Locales that have a catalogue (English first), plus the pseudo-locales. */
export function availableLocales() {
    return ['en', ...[...catalogues.keys()].filter(locale => locale !== 'en').sort(), ...PSEUDO_LOCALES];
}
export function currentLocale() { return current; }
/** 'rtl' for right-to-left locales (including the pseudo-locale ar-XB), otherwise 'ltr'. */
export function directionOf(locale = current) {
    return rightToLeft.has(locale.toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}
const accents = { a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ĺ', n: 'ñ', o: 'ó', p: 'þ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', w: 'ŵ', y: 'ý', z: 'ž', A: 'Á', C: 'Ç', D: 'Ð', E: 'É', G: 'Ĝ', I: 'Í', L: 'Ĺ', N: 'Ñ', O: 'Ó', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Ú', Y: 'Ý', Z: 'Ž' };
/** Pseudo-translate a template: accent letters outside {placeholders}, pad by about 35 %, and bracket it. */
export function pseudo(template) {
    let out = '', depth = 0;
    for (const c of template) {
        if (c === '{')
            depth++;
        if (c === '}')
            depth = Math.max(0, depth - 1);
        out += depth ? c : accents[c] ?? c;
    }
    const letters = template.replace(/\{[^}]*\}/g, '').replace(/\s/g, '').length;
    return '⟦' + out + (letters ? ' ' + '·'.repeat(Math.max(1, Math.round(letters * .35))) : '') + '⟧';
}
function lookup(locale, key) {
    if (PSEUDO_LOCALES.includes(locale)) {
        const source = catalogues.get('en')?.[key];
        return source === undefined ? undefined : pseudo(source);
    }
    const language = locale.split('-')[0];
    return catalogues.get(locale)?.[key] ?? catalogues.get(language)?.[key] ?? catalogues.get('en')?.[key];
}
/** Does the English catalogue define this key (or its plural forms)? */
export function hasMessage(key) { const en = catalogues.get('en') ?? {}; return key in en || key + '#other' in en; }
/** The interface text for a key in the current locale, with {placeholders} filled in. Unknown keys return the key. */
export function t(key, params = {}) {
    let template;
    if (typeof params.count === 'number') {
        const category = new Intl.PluralRules(PSEUDO_LOCALES.includes(current) ? 'en' : current).select(params.count);
        template = lookup(current, key + '#' + category) ?? lookup(current, key + '#other');
    }
    template ??= lookup(current, key) ?? key;
    return template.replace(/\{(\w+)\}/g, (whole, name) => name in params ? formatValue(params[name]) : whole);
}
/** A parameter `@key` is itself looked up (so composed text relabels live); numbers are formatted for the locale. */
function formatValue(value) { return typeof value === 'number' ? (current === 'en' || PSEUDO_LOCALES.includes(current) ? String(value) : formatNumber(value)) : value.startsWith('@') && hasMessage(value.slice(1)) ? t(value.slice(1)) : value; }
/**
 * Diagnostics keep their stable `code` and their English `message` (what verifier reports, files and tests see). The
 * screen shows the catalogue's template for `diagnostic.<code>` when there is one, and the English message otherwise.
 * Diagnostics that carry values need a `params` field and a template with placeholders; those come with the translations.
 */
export function diagnosticText(diagnostic) {
    const key = 'diagnostic.' + (diagnostic.code ?? '');
    return diagnostic.code && hasMessage(key) ? t(key, diagnostic.params) : diagnostic.message;
}
/** A number in the interface's locale (for counts and sizes in the interface, not in diagrams). English keeps plain digits, exactly as the interface always showed them. */
export function formatNumber(value, options) {
    return new Intl.NumberFormat(PSEUDO_LOCALES.includes(current) ? 'en' : current, options).format(value);
}
/**
 * Choose the interface locale, in order: a saved choice, a requested one (such as ?lang=), the computer's preferred
 * languages, then English. Only locales with a catalogue (or pseudo-locales) are chosen.
 */
export function chooseLocale(options) {
    const available = availableLocales(), match = (locale) => {
        if (!locale)
            return undefined;
        const exact = available.find(a => a.toLowerCase() === locale.toLowerCase());
        if (exact)
            return exact;
        const language = locale.toLowerCase().split('-')[0];
        return available.find(a => !PSEUDO_LOCALES.includes(a) && a.toLowerCase() === language) ?? available.find(a => !PSEUDO_LOCALES.includes(a) && a.toLowerCase().split('-')[0] === language);
    };
    return match(options.saved) ?? match(options.requested) ?? options.preferred?.map(match).find(Boolean) ?? 'en';
}
/** Switch the interface language live; listeners re-label what they own. */
export function setLocale(locale) {
    if (!availableLocales().includes(locale))
        throw new Error('No DDN interface catalogue for ' + locale);
    if (locale === current)
        return;
    current = locale;
    for (const listener of [...listeners])
        listener(locale);
}
export function onLocaleChange(listener) { listeners.add(listener); return () => listeners.delete(listener); }
/** Attribute naming the key for an element's text, and the attributes that can carry keys for their own values. */
const textKey = 'data-ddn-i18n', attributeKeys = ['aria-label', 'title', 'placeholder', 'alt'];
/**
 * Label an element from the catalogue and remember the key, so `relabel` can update it live.
 * `what` is 'text' for the text content, or an attribute name.
 */
export function label(element, key, what = 'text', params) {
    const value = t(key, params);
    if (what === 'text') {
        element.textContent = value;
        element.setAttribute(textKey, key);
    }
    else {
        element.setAttribute(what, value);
        element.setAttribute(textKey + '-' + what, key);
    }
    if (params)
        element.setAttribute(textKey + '-params', JSON.stringify(params));
    return element;
}
/** Re-label every keyed element under `root` in the current locale. */
export function relabel(root) {
    const keyed = root.querySelectorAll(`[${textKey}],${attributeKeys.map(a => `[${textKey}-${a}]`).join(',')}`);
    for (const element of keyed) {
        let params;
        try {
            params = JSON.parse(element.getAttribute(textKey + '-params') ?? 'null') ?? undefined;
        }
        catch {
            params = undefined;
        }
        const key = element.getAttribute(textKey);
        if (key)
            element.textContent = t(key, params);
        for (const attribute of attributeKeys) {
            const k = element.getAttribute(textKey + '-' + attribute);
            if (k)
                element.setAttribute(attribute, t(k, params));
        }
    }
}
//# sourceMappingURL=i18n.js.map