// The website's own strings (website.json) must exist in every language, keep the same {placeholders} as the English text,
// and be translated: a value that equals the English text is allowed only for names and codes on the list below.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../ddn/assets/languages/', import.meta.url));
const read = locale => JSON.parse(readFileSync(join(root, locale, 'website.json'), 'utf8'));
const english = read('en');
// Hindi and Punjabi start as English seeds that translators replace; their keys on the untranslated list are excused here (indic-languages.test.mjs holds that list to account).
const {seededKeys} = await import(pathToFileURL(join(root, '../../tooling/language-fill.mjs')).href);
const locales = readdirSync(root).filter(name => name !== 'en' && existsSync(join(root, name, 'website.json'))).sort();
// Product names, licence names and words that are the same in some languages (kept short and reviewed by hand).
const SAME_ALLOWED = new Set(['web.project.notation', 'web.theme.system', 'web.theme.light', 'web.theme.dark', 'web.footer.contact', 'web.footer.faq', 'web.nav.tools', 'web.nav.standard', 'web.nav.download', 'web.nav.gallery', 'web.nav.features', 'web.nav.icons', 'web.nav.guide', 'web.nav.reference', 'web.nav.docs', 'web.nav.home', 'web.suite.weaver', 'web.home.viewer.title', 'web.home.designer.title', 'web.home.verifier.title', 'web.theme.midnight', 'web.theme.warm', 'web.theme.graphite', 'web.menu', 'web.nav.guide', 'web.nav.reference', 'web.footer.copyright']);
const slots = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort().join(',');
test('there are 16 other languages with a website catalogue', () => assert.equal(locales.length, 16, locales.join(' ')));
for (const locale of locales) {
    const own = read(locale);
    test(`${locale}: every website key is present and none is extra`, () => {
        const categories = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
        assert.deepEqual(Object.keys(english).filter(key => !(key in own) && !(/#(\w+)$/.test(key) && !categories.includes(key.split('#')[1]))), [], 'missing keys (a plural form the language does not have is not needed)');
        assert.deepEqual(Object.keys(own).filter(key => !(key in english) && !/#(zero|one|two|few|many|other)$/.test(key)), [], 'extra keys (plural forms of a language are allowed)');
    });
    test(`${locale}: placeholders match the English`, () => {
        for (const [key, text] of Object.entries(english)) if (key in own) assert.equal(slots(own[key]), slots(text), key);
    });
    test(`${locale}: strings are translated`, () => {
        const seeded = seededKeys(locale);
        const same = Object.entries(english).filter(([key, text]) => own[key] === text && !SAME_ALLOWED.has(key) && !seeded.has('website.json:' + key) && !/^[\w.#-]*$/.test(text)).map(([key]) => key);
        assert.deepEqual(same, [], 'these values equal the English text and are not on the allow-list');
    });
}
