// Interface languages (part C): catalogue lookup, plurals, fallback, pseudo-locales, locale choice and direction.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const build = process.env.DDN_BUILD_ROOT || path.resolve('.work/builds/ddn');
const i18n = await import(pathToFileURL(path.join(build, 'ddn/packages/viewer/src/i18n.js')));
const {t, registerCatalogue, setLocale, chooseLocale, directionOf, pseudo, availableLocales, hasMessage} = i18n;
registerCatalogue('en', {'test.hello': 'Hello {name}', 'test.items#one': '{count} item', 'test.items#other': '{count} items', 'test.outer': 'Open {what}', 'test.file': 'file'});
registerCatalogue('fr', {'test.hello': 'Bonjour {name}', 'test.items#one': '{count} élément', 'test.items#other': '{count} éléments', 'test.file': 'fichier'});

test('English reproduces the template; unknown keys return the key', () => {
    setLocale('en');
    assert.equal(t('test.hello', {name: 'Ada'}), 'Hello Ada');
    assert.equal(t('test.missing'), 'test.missing');
});

test('plural forms follow the locale and numbers are formatted for it', () => {
    setLocale('en');
    assert.equal(t('test.items', {count: 1}), '1 item');
    assert.equal(t('test.items', {count: 1200}), '1200 items', 'English keeps plain digits');
    setLocale('fr');
    assert.equal(t('test.items', {count: 0}), '0 élément', 'French treats 0 as singular');
    assert.equal(t('test.items', {count: 2}), '2 éléments');
    assert.equal(t('test.items', {count: 1200}), '1\u202f200 éléments', 'other languages follow their number format');
    setLocale('en');
});

test('a key missing in a language falls back to English; @key parameters are looked up', () => {
    setLocale('fr');
    assert.equal(t('test.outer', {what: '@test.file'}), 'Open fichier', 'missing key in fr falls back to English, nested key is French');
    setLocale('en');
    assert.equal(t('test.outer', {what: '@test.file'}), 'Open file');
});

test('the pseudo-locale accents and lengthens every string, keeping placeholders', () => {
    assert.match(pseudo('Open {name}'), /^⟦Óþéñ \{name\} ·+⟧$/);
    setLocale('en-XA');
    const text = t('test.hello', {name: 'Ada'});
    assert.ok(text.startsWith('⟦') && text.endsWith('⟧') && text.includes('Ada'), text);
    assert.ok(text.length > 'Hello Ada'.length * 1.2);
    setLocale('en');
});

test('the locale is chosen from the saved choice, then the request, then the computer, then English', () => {
    assert.equal(chooseLocale({saved: 'fr', requested: 'en', preferred: ['en-GB']}), 'fr');
    assert.equal(chooseLocale({saved: 'xx', requested: 'fr-CA', preferred: ['en-GB']}), 'fr', 'a regional request matches its language');
    assert.equal(chooseLocale({preferred: ['de-DE', 'fr-FR']}), 'fr', 'the first available preferred language');
    assert.equal(chooseLocale({preferred: ['de-DE']}), 'en');
    assert.equal(chooseLocale({requested: 'en-XA'}), 'en-XA', 'pseudo-locales only by explicit request');
    assert.equal(chooseLocale({preferred: ['en-XA']}), 'en-XA');
    assert.ok(availableLocales().includes('en-XA') && availableLocales().includes('ar-XB'));
});

test('direction follows the script; the RTL pseudo-locale is right to left', () => {
    assert.equal(directionOf('en'), 'ltr');
    assert.equal(directionOf('ar-XB'), 'rtl');
    assert.equal(directionOf('he-IL'), 'rtl');
    assert.equal(directionOf('fr'), 'ltr');
});

test('an unknown locale is refused', () => {
    assert.throws(() => setLocale('zz'));
    assert.ok(hasMessage('test.items'));
});

test('a diagnostic is shown from its template when there is one, with the English message as the fallback', async () => {
    const {diagnosticText} = i18n;
    registerCatalogue('en', {'diagnostic.TEST-CODE': 'English template'});
    registerCatalogue('fr', {'diagnostic.TEST-CODE': 'Modèle français'});
    setLocale('fr');
    assert.equal(diagnosticText({code: 'TEST-CODE', message: 'English message'}), 'Modèle français');
    assert.equal(diagnosticText({code: 'OTHER-CODE', message: 'English message'}), 'English message', 'no template: the message is shown as reported');
    setLocale('en');
    assert.equal(diagnosticText({code: 'TEST-CODE', message: 'English message'}), 'English template');
});

test('each starter diagnostic template equals the English message its code reports', async () => {
    const {readFileSync} = await import('node:fs');
    const catalogue = readFileSync('project/ddn/packages/standalone/src/messages-diagnostics-en.ts', 'utf8');
    const sources = ['verifier', 'defaults'].map(name => readFileSync(`project/ddn/packages/${name}/src/index.ts`, 'utf8')).join('\n');
    const entries = [...catalogue.matchAll(/'diagnostic\.([A-Z0-9-]+)': '([^']+)'/g)];
    assert.ok(entries.length >= 4);
    for (const [, code, message] of entries) assert.ok(sources.includes(`'${code}'`) && sources.includes(message), `${code}: the template matches the reported message`);
});

test('Chinese is matched by script; a region matches its language; an unlisted language gives English', () => {
    globalThis.DDN_LANGUAGES = [{locale: 'zh-Hans', name: '简体中文', draft: true}, {locale: 'zh-Hant', name: '繁體中文', draft: true}, {locale: 'pt-BR', name: 'Português (Brasil)', draft: true}, {locale: 'fr', name: 'Français', draft: true}];
    try {
        assert.equal(chooseLocale({preferred: ['zh-TW']}), 'zh-Hant');
        assert.equal(chooseLocale({preferred: ['zh-HK']}), 'zh-Hant');
        assert.equal(chooseLocale({preferred: ['zh-CN']}), 'zh-Hans');
        assert.equal(chooseLocale({preferred: ['zh']}), 'zh-Hans', 'bare zh is Simplified');
        assert.equal(chooseLocale({preferred: ['zh-Hant-TW']}), 'zh-Hant');
        assert.equal(chooseLocale({preferred: ['pt-PT']}), 'pt-BR', 'another Portuguese is better than English');
        assert.equal(chooseLocale({preferred: ['fr-CA']}), 'fr');
        assert.equal(chooseLocale({preferred: ['ja']}), 'en');
        assert.ok(availableLocales().includes('zh-Hant'), 'indexed languages are available before they are loaded');
        assert.equal(i18n.languageInfo('fr').draft, true);
    } finally { delete globalThis.DDN_LANGUAGES; }
});

test('an indexed language that cannot be loaded leaves English, and the choice is still recorded', async () => {
    globalThis.DDN_LANGUAGES = [{locale: 'sv', name: 'Svenska', draft: true}];
    globalThis.DDN_LOAD_LANGUAGE = async () => undefined;
    try {
        setLocale('sv');
        assert.equal(await i18n.loadLocale('sv'), false);
        assert.equal(t('test.hello', {name: 'Ada'}), 'Hello Ada', 'English text, no error');
        assert.equal(i18n.currentLocale(), 'sv');
        globalThis.DDN_LOAD_LANGUAGE = async () => ({'test.hello': 'Hej {name}'});
        assert.equal(await i18n.loadLocale('sv'), true);
        assert.equal(t('test.hello', {name: 'Ada'}), 'Hej Ada');
    } finally { setLocale('en'); delete globalThis.DDN_LANGUAGES; delete globalThis.DDN_LOAD_LANGUAGE; }
});

test('Hindi matches by language; Punjabi only in the Gurmukhi script (pa-PK is Shahmukhi and gets English); both are drafts named in their own script', () => {
    globalThis.DDN_LANGUAGES = [{locale: 'hi', name: 'हिन्दी', draft: true}, {locale: 'pa', name: 'ਪੰਜਾਬੀ', draft: true}, {locale: 'fr', name: 'Français', draft: true}];
    try {
        assert.equal(chooseLocale({preferred: ['hi-IN']}), 'hi');
        assert.equal(chooseLocale({preferred: ['hi']}), 'hi');
        assert.equal(chooseLocale({preferred: ['pa']}), 'pa');
        assert.equal(chooseLocale({preferred: ['pa-IN']}), 'pa');
        assert.equal(chooseLocale({preferred: ['pa-Guru-IN']}), 'pa');
        assert.equal(chooseLocale({preferred: ['pa-PK']}), 'en', 'Shahmukhi is not shipped');
        assert.equal(chooseLocale({preferred: ['pa-Arab']}), 'en');
        assert.equal(chooseLocale({preferred: ['pa-PK', 'hi-IN']}), 'hi', 'the next preferred language is tried');
        assert.equal(directionOf('hi'), 'ltr');
        assert.equal(directionOf('pa'), 'ltr');
        assert.equal(i18n.languageInfo('hi').draft, true);
        assert.equal(i18n.languageInfo('pa').name, 'ਪੰਜਾਬੀ');
    } finally { delete globalThis.DDN_LANGUAGES; }
});

test('Hindi and Punjabi count with the digits 0 to 9 and have the two plural forms of English', () => {
    registerCatalogue('hi', {'test.items#one': '{count} तत्व', 'test.items#other': '{count} तत्व'});
    registerCatalogue('pa', {'test.items#one': '{count} ਤੱਤ', 'test.items#other': '{count} ਤੱਤ'});
    try {
        for (const locale of ['hi', 'pa']) assert.deepEqual(new Intl.PluralRules(locale).resolvedOptions().pluralCategories, ['one', 'other']);
        setLocale('hi');
        assert.equal(t('test.items', {count: 0}), '0 तत्व');
        assert.equal(t('test.items', {count: 1200}), '1,200 तत्व', 'Western digits');
        assert.equal(t('test.items', {count: 1234567}), '12,34,567 तत्व', 'Indian digit grouping, still 0-9');
        setLocale('pa');
        assert.equal(t('test.items', {count: 2}), '2 ਤੱਤ');
    } finally { setLocale('en'); }
});
