// Reading level of English text: the Flesch-Kincaid grade (0.39 words per sentence + 11.8 syllables per word - 15.59).
// The teaching pages are written for a grade 7 reader (owner direction, 2026-12-15), and this is the check. It is a rough
// measure of word and sentence length, not of whether the text is clear: it cannot tell a good sentence from a short bad
// one, and it counts syllables by rule, so a single word can be off by one. Use it as a gate and a guide, not a judge.
//
//   node tooling/website/readability.mjs <file.html|file.txt|file.json> ...   score each file (HTML: the readable prose only)
//   import {grade, scoreHtml} from './readability.mjs'

/** Syllables of one English word, by the usual rules (vowel groups, silent final e, a few endings). */
export function syllables(word) {
    word = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!word) return 0;
    if (word.length <= 3) return 1;
    // A final silent e (make, table is handled by the l), a silent -es (makes, not boxes) and a silent -ed (used, not wanted).
    word = word.replace(/(?<![sxzcghl])es$/, '').replace(/(?<![td])ed$/, '').replace(/(?<![laeiouy])e$/, '').replace(/^y/, '');
    const groups = (word.match(/[aeiouy]+/g) ?? []).length;
    // Vowel pairs that are two sounds: diagram, radio, idea, area, duo, actual.
    const split = (word.match(/(?<![tcs])ia|io(?!n)|eo|ua|uo|(?<=..)ea$/g) ?? []).length;
    return Math.max(1, groups + split);
}

/** The words and sentences of a piece of plain text. A sentence ends at . ! ? or at the end of a list item or paragraph (a newline). */
export function split(text) {
    const sentences = text.replace(/\b(?:e\.g|i\.e|etc|vs|Mr|Mrs|Dr)\./gi, m => m.replaceAll('.', '')).split(/[.!?]+(?:\s|$)|\n+/).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s));
    const words = sentences.flatMap(s => s.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []);
    return {sentences: sentences.length, words: words.length, syllables: words.reduce((n, w) => n + syllables(w.replace(/[’'-]/g, '')), 0)};
}

/** Flesch-Kincaid grade of a plain text, or undefined when it has no sentence. */
export function grade(text) {
    const {sentences, words, syllables: count} = split(text);
    if (!sentences || !words) return undefined;
    return Math.round((0.39 * words / sentences + 11.8 * count / words - 15.59) * 10) / 10;
}

/** The prose of an HTML page: paragraphs and list items, not headings, code, tables, figures' captions or the page's chrome. */
export function proseOf(html) {
    html = html.replace(/<(script|style|svg|pre|code|table|nav|header|footer|figcaption|dt)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
    const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? html;
    const blocks = [...main.matchAll(/<(p|li|dd)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(m => m[2].replace(/<[^>]+>/g, ' '));
    return blocks.map(b => b.replace(/&nbsp;/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}

export const scoreHtml = html => grade(proseOf(html));

/** The sentences of a text, each with its grade, hardest first: where to look when a page reads too hard. */
export function hardest(text, count = 5) {
    return text.split(/[.!?]+(?:\s|$)|\n+/).map(s => s.trim()).filter(s => /[A-Za-z]/.test(s)).map(s => ({grade: grade(s), text: s})).sort((a, b) => b.grade - a.grade).slice(0, count);
}

if (import.meta.url === `file://${process.argv[1]}`) {
    const {readFileSync} = await import('node:fs');
    for (const file of process.argv.slice(2)) {
        const raw = readFileSync(file, 'utf8'), text = file.endsWith('.html') ? proseOf(raw) : raw;
        console.log(`${grade(text) ?? '-'}\t${file}`);
    }
}
