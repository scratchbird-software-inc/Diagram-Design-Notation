import test from 'node:test';
import assert from 'node:assert/strict';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';

// The month names of the weekly scale are a table of the standard (rendering-grid.md, 14.6): fixed words, not the system's locale.
const build = process.env.DDN_BUILD ?? resolve('.work/builds/ddn');
const {monthLabel} = await import(pathToFileURL(join(build, 'ddn/packages/presentation/src/month-names.js')));

test('the labels of the months, by language', () => {
    assert.deepEqual([monthLabel('en', 4, 2026), monthLabel('de', 2, 2026), monthLabel('fr', 7, 2026), monthLabel('es', 0, 2026), monthLabel('ru', 2, 2026)], ['May 2026', 'Mär 2026', 'août 2026', 'ene 2026', 'март 2026']);
    assert.deepEqual([monthLabel('ja', 9, 2026), monthLabel('zh-Hans', 0, 2026), monthLabel('zh-Hant', 11, 2026), monthLabel('ko', 0, 2026)], ['2026年10月', '2026年1月', '2026年12月', '2026년 1월']);
    assert.deepEqual([monthLabel('hi', 4, 2026), monthLabel('hi', 2, 2026), monthLabel('pa', 0, 2026), monthLabel('pa', 11, 2026)], ['मई 2026', 'मार्च 2026', 'ਜਨ 2026', 'ਦਸੰ 2026'], 'Hindi and Punjabi keep the digits 0 to 9');
    assert.equal(monthLabel('xx', 4, 2026), 'May 2026', 'an unknown language is English');
});
test('every language has twelve distinct names', async () => {
    for (const language of ['en', 'cs', 'de', 'es', 'fr', 'hi', 'id', 'it', 'pa', 'pl', 'pt-BR', 'ru', 'sv', 'ja', 'ko', 'zh-Hans', 'zh-Hant']) {
        const names = Array.from({length: 12}, (_, month) => monthLabel(language, month, 2026));
        assert.equal(new Set(names).size, 12, language);
    }
});
