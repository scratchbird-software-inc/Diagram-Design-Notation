/**
 * Interface languages (part C). Every interface string is looked up by key in a message catalogue. English is the
 * source catalogue and reproduces the interface exactly. Other catalogues are registered at run time, so a page can
 * load only the language it needs.
 *
 * Templates use `{name}` placeholders; a parameter value `@key` is looked up in turn. A key may have plural forms as `key#one`, `key#other`, … (CLDR categories);
 * `t(key, {count})` picks the form with Intl.PluralRules. Lookup falls back from the locale (fr-CA) to its language
 * (fr), then to English, then to the key itself.
 *
 * Two pseudo-locales are generated from English, for testing only:
 * - `en-XA`: accented, about 35 % longer and bracketed, to prove every string is translatable and every layout
 *   survives longer text;
 * - `ar-XB`: the same text, right to left, to prove the interface mirrors.
 *
 * Only the interface is translated. Words drawn inside diagrams, exports and diagnostics codes are not.
 */
export type Messages = Readonly<Record<string, string>>;
type Params = Readonly<Record<string, string | number>>;

const catalogues = new Map<string, Messages>();
const listeners = new Set<(locale: string) => void>();
let current = 'en';

/** Locales whose script runs right to left (the interface mirrors; diagrams do not). */
const rightToLeft = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'yi', 'dv', 'ug', 'ckb']);
/** The pseudo-locales, generated from English. */
export const PSEUDO_LOCALES: readonly string[] = Object.freeze(['en-XA', 'ar-XB']);

/**
 * Translations are external resources (a classic script per language beside the tool, like the optional fonts), so
 * a page loads only the language it needs and the tool still works, in English, when the pack is absent. The pack's
 * loader script defines `DDN_LANGUAGES` (the index) and `DDN_LOAD_LANGUAGE(locale)`; either may arrive after this
 * module has started, so everything here reads them when it is used.
 */
export interface LanguageEntry { readonly locale: string; readonly name: string; readonly direction?: 'ltr' | 'rtl'; /** Machine-drafted and not yet reviewed by a person. */ readonly draft?: boolean }
interface LanguageHost { DDN_LANGUAGES?: readonly LanguageEntry[]; DDN_LOAD_LANGUAGE?: (locale: string) => Promise<Messages | undefined> }
const host = globalThis as unknown as LanguageHost;
const indexListeners = new Set<() => void>();
const loading = new Map<string, Promise<boolean>>();
/** The index of external languages, when the pack is present. */
export function languageIndex(): readonly LanguageEntry[] { return Array.isArray(host.DDN_LANGUAGES) ? host.DDN_LANGUAGES : []; }
/** What the index says about a language (its own name, draft status), if it is listed. */
export function languageInfo(locale: string): LanguageEntry | undefined { return languageIndex().find(entry => entry.locale === locale); }
/** Be told when the pack's index arrives after startup (the loader script ran late). */
export function onLanguageIndex(listener: () => void): () => void { indexListeners.add(listener); return () => indexListeners.delete(listener); }
if (typeof globalThis.addEventListener === 'function') globalThis.addEventListener('ddn-languages', () => { for (const listener of [...indexListeners]) listener(); });
/** Load an external language's catalogue (once). Resolves true when it is registered, false when it cannot be loaded. */
export function loadLocale(locale: string): Promise<boolean> {
    if (catalogues.has(locale) || PSEUDO_LOCALES.includes(locale) || locale === 'en') return Promise.resolve(true);
    const pending = loading.get(locale);
    if (pending) return pending;
    const load = host.DDN_LOAD_LANGUAGE;
    const task = (load ? Promise.resolve(load(locale)) : Promise.resolve(undefined)).then(messages => { if (messages) { registerCatalogue(locale, messages); return true; } return false; }, () => false).finally(() => loading.delete(locale));
    loading.set(locale, task);
    return task;
}

/** Add or extend a catalogue. English keys are the full set; other catalogues may be partial. */
export function registerCatalogue(locale: string, messages: Messages): void {
    const existing = catalogues.get(locale);
    catalogues.set(locale, Object.freeze({ ...(existing ?? {}), ...messages }));
}
/** Locales that have a catalogue or are listed in the pack's index (English first), plus the pseudo-locales. */
export function availableLocales(): readonly string[] {
    return ['en', ...[...new Set([...catalogues.keys(), ...languageIndex().map(entry => entry.locale)])].filter(locale => locale !== 'en').sort(), ...PSEUDO_LOCALES];
}
export function currentLocale(): string { return current; }
/** The language actually on screen: the current one once its catalogue is loaded, English until then (or if it cannot load). */
export function displayedLocale(): string { return current === 'en' || PSEUDO_LOCALES.includes(current) || catalogues.has(current) ? current : 'en'; }
/** 'rtl' for right-to-left locales (including the pseudo-locale ar-XB), otherwise 'ltr'. */
export function directionOf(locale: string = current): 'ltr' | 'rtl' {
    return languageInfo(locale)?.direction ?? (rightToLeft.has(locale.toLowerCase().split('-')[0]!) ? 'rtl' : 'ltr');
}

const accents: Record<string, string> = { a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ĺ', n: 'ñ', o: 'ó', p: 'þ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ú', w: 'ŵ', y: 'ý', z: 'ž', A: 'Á', C: 'Ç', D: 'Ð', E: 'É', G: 'Ĝ', I: 'Í', L: 'Ĺ', N: 'Ñ', O: 'Ó', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Ú', Y: 'Ý', Z: 'Ž' };
/** Pseudo-translate a template: accent letters outside {placeholders}, pad by about 35 %, and bracket it. */
export function pseudo(template: string): string {
    let out = '', depth = 0;
    for (const c of template) { if (c === '{') depth++; if (c === '}') depth = Math.max(0, depth - 1); out += depth ? c : accents[c] ?? c; }
    const letters = template.replace(/\{[^}]*\}/g, '').replace(/\s/g, '').length;
    return '⟦' + out + (letters ? ' ' + '·'.repeat(Math.max(1, Math.round(letters * .35))) : '') + '⟧';
}

function lookup(locale: string, key: string): string | undefined {
    if (PSEUDO_LOCALES.includes(locale)) { const source = catalogues.get('en')?.[key]; return source === undefined ? undefined : pseudo(source); }
    const language = locale.split('-')[0]!;
    return catalogues.get(locale)?.[key] ?? catalogues.get(language)?.[key] ?? catalogues.get('en')?.[key];
}
/** Does the English catalogue define this key (or its plural forms)? */
export function hasMessage(key: string): boolean { const en = catalogues.get('en') ?? {}; return key in en || key + '#other' in en; }

/** The interface text for a key in the current locale, with {placeholders} filled in. Unknown keys return the key. */
export function t(key: string, params: Params = {}): string {
    let template: string | undefined;
    if (typeof params.count === 'number') {
        const category = new Intl.PluralRules(PSEUDO_LOCALES.includes(current) ? 'en' : current).select(params.count);
        template = lookup(current, key + '#' + category) ?? lookup(current, key + '#other');
    }
    template ??= lookup(current, key) ?? key;
    return template.replace(/\{(\w+)\}/g, (whole, name: string) => name in params ? formatValue(params[name]!) : whole);
}
/** A parameter `@key` is itself looked up (so composed text relabels live); numbers are formatted for the locale. */
function formatValue(value: string | number): string { return typeof value === 'number' ? (current === 'en' || PSEUDO_LOCALES.includes(current) ? String(value) : formatNumber(value)) : value.startsWith('@') && hasMessage(value.slice(1)) ? t(value.slice(1)) : value; }
/**
 * Diagnostics keep their stable `code` and their English `message` (what verifier reports, files and tests see). The
 * screen shows the catalogue's template for `diagnostic.<code>` when there is one, and the English message otherwise.
 * Diagnostics that carry values need a `params` field and a template with placeholders; those come with the translations.
 */
export function diagnosticText(diagnostic: { readonly code?: string; readonly message: string; readonly params?: Params }): string {
    const key = 'diagnostic.' + (diagnostic.code ?? '');
    return diagnostic.code && hasMessage(key) ? t(key, diagnostic.params) : diagnostic.message;
}
/** A number in the interface's locale (for counts and sizes in the interface, not in diagrams). English keeps plain digits, exactly as the interface always showed them. */
export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(PSEUDO_LOCALES.includes(current) ? 'en' : current, options).format(value);
}

/**
 * Choose the interface locale, in order: a saved choice, a requested one (such as ?lang=), the computer's preferred
 * languages, then English. Only locales with a catalogue (or pseudo-locales) are chosen.
 */
export function chooseLocale(options: { saved?: string | null; requested?: string | null; preferred?: readonly string[] }): string {
    const available = availableLocales().filter(locale => !PSEUDO_LOCALES.includes(locale) || options.requested === locale || options.saved === locale || options.preferred?.includes(locale));
    const parts = (locale: string): { language: string; script: string } | undefined => {
        try { const maximal = new Intl.Locale(locale).maximize(); return { language: maximal.language, script: maximal.script ?? '' }; } catch { return undefined; }
    };
    const match = (locale?: string | null): string | undefined => {
        if (!locale) return undefined;
        const exact = available.find(a => a.toLowerCase() === locale.toLowerCase());
        if (exact) return exact;
        // Same language; where scripts differ (Chinese; Punjabi, where pa-PK is Shahmukhi and not shipped), the script decides: zh-TW and zh-HK go to the Traditional
        // catalogue and zh-CN to the Simplified one, never the other way round.
        const wanted = parts(locale);
        if (!wanted) return undefined;
        const sameLanguage = available.filter(a => !PSEUDO_LOCALES.includes(a) && parts(a)?.language === wanted.language);
        return sameLanguage.find(a => parts(a)?.script === wanted.script) ?? (wanted.language === 'zh' || wanted.language === 'pa' ? undefined : sameLanguage[0]);
    };
    return match(options.saved) ?? match(options.requested) ?? options.preferred?.map(match).find(Boolean) ?? 'en';
}
/**
 * Switch the interface language live; listeners re-label what they own. An external language is loaded first. Until it
 * arrives the interface shows English, and it is re-labelled when the catalogue registers. If it cannot be loaded the
 * interface stays in English (the language is still recorded, so a saved choice is retried next time).
 */
export function setLocale(locale: string): void {
    if (!availableLocales().includes(locale)) throw new Error('No DDN interface catalogue for ' + locale);
    if (locale === current) return;
    current = locale;
    for (const listener of [...listeners]) listener(locale);
    if (!catalogues.has(locale) && !PSEUDO_LOCALES.includes(locale)) void loadLocale(locale).then(loaded => { if (loaded && current === locale) for (const listener of [...listeners]) listener(locale); });
}
export function onLocaleChange(listener: (locale: string) => void): () => void { listeners.add(listener); return () => listeners.delete(listener); }

/** Attribute naming the key for an element's text, and the attributes that can carry keys for their own values. */
const textKey = 'data-ddn-i18n', attributeKeys = ['aria-label', 'title', 'placeholder', 'alt'] as const;
/**
 * Label an element from the catalogue and remember the key, so `relabel` can update it live.
 * `what` is 'text' for the text content, or an attribute name.
 */
export function label<T extends Element>(element: T, key: string, what: 'text' | typeof attributeKeys[number] = 'text', params?: Params): T {
    const value = t(key, params);
    if (what === 'text') { element.textContent = value; element.setAttribute(textKey, key); }
    else { element.setAttribute(what, value); element.setAttribute(textKey + '-' + what, key); }
    if (params) element.setAttribute(textKey + '-params', JSON.stringify(params));
    return element;
}
/** Re-label every keyed element under `root` in the current locale. */
export function relabel(root: ParentNode): void {
    const keyed = root.querySelectorAll(`[${textKey}],${attributeKeys.map(a => `[${textKey}-${a}]`).join(',')}`);
    for (const element of keyed) {
        let params: Params | undefined;
        try { params = JSON.parse(element.getAttribute(textKey + '-params') ?? 'null') ?? undefined; } catch { params = undefined; }
        const key = element.getAttribute(textKey);
        if (key) element.textContent = t(key, params);
        for (const attribute of attributeKeys) { const k = element.getAttribute(textKey + '-' + attribute); if (k) element.setAttribute(attribute, t(k, params)); }
    }
}
