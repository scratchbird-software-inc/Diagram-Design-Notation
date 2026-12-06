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
/** The pseudo-locales, generated from English. */
export declare const PSEUDO_LOCALES: readonly string[];
/** Add or extend a catalogue. English keys are the full set; other catalogues may be partial. */
export declare function registerCatalogue(locale: string, messages: Messages): void;
/** Locales that have a catalogue (English first), plus the pseudo-locales. */
export declare function availableLocales(): readonly string[];
export declare function currentLocale(): string;
/** 'rtl' for right-to-left locales (including the pseudo-locale ar-XB), otherwise 'ltr'. */
export declare function directionOf(locale?: string): 'ltr' | 'rtl';
/** Pseudo-translate a template: accent letters outside {placeholders}, pad by about 35 %, and bracket it. */
export declare function pseudo(template: string): string;
/** Does the English catalogue define this key (or its plural forms)? */
export declare function hasMessage(key: string): boolean;
/** The interface text for a key in the current locale, with {placeholders} filled in. Unknown keys return the key. */
export declare function t(key: string, params?: Params): string;
/**
 * Diagnostics keep their stable `code` and their English `message` (what verifier reports, files and tests see). The
 * screen shows the catalogue's template for `diagnostic.<code>` when there is one, and the English message otherwise.
 * Diagnostics that carry values need a `params` field and a template with placeholders; those come with the translations.
 */
export declare function diagnosticText(diagnostic: {
    readonly code?: string;
    readonly message: string;
    readonly params?: Params;
}): string;
/** A number in the interface's locale (for counts and sizes in the interface, not in diagrams). English keeps plain digits, exactly as the interface always showed them. */
export declare function formatNumber(value: number, options?: Intl.NumberFormatOptions): string;
/**
 * Choose the interface locale, in order: a saved choice, a requested one (such as ?lang=), the computer's preferred
 * languages, then English. Only locales with a catalogue (or pseudo-locales) are chosen.
 */
export declare function chooseLocale(options: {
    saved?: string | null;
    requested?: string | null;
    preferred?: readonly string[];
}): string;
/** Switch the interface language live; listeners re-label what they own. */
export declare function setLocale(locale: string): void;
export declare function onLocaleChange(listener: (locale: string) => void): () => void;
/** Attribute naming the key for an element's text, and the attributes that can carry keys for their own values. */
declare const attributeKeys: readonly ["aria-label", "title", "placeholder", "alt"];
/**
 * Label an element from the catalogue and remember the key, so `relabel` can update it live.
 * `what` is 'text' for the text content, or an attribute name.
 */
export declare function label<T extends Element>(element: T, key: string, what?: 'text' | typeof attributeKeys[number], params?: Params): T;
/** Re-label every keyed element under `root` in the current locale. */
export declare function relabel(root: ParentNode): void;
export {};
