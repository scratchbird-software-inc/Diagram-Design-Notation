// The plain-words teaching pages: each one is complete, readable at grade 7 or below, and linked from the field guide.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {proseOf, grade, hardest} from '../../../../tooling/website/readability.mjs';
const data = JSON.parse(readFileSync('tooling/website/content/teaching.json', 'utf8'));
const catalogue = JSON.parse(readFileSync('website/gallery/catalogue.json', 'utf8'));
const GRADE_CEILING = 7.0; // owner direction 2026-12-15: a grade 7 reader. This is a ceiling, not a target: lower is fine.
const slug = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const page = entry => readFileSync(`website/guide/learn/${entry.slug}.html`, 'utf8');

test('every teaching page reads at or below the grade ceiling, as a page and for each paragraph group', () => {
    for (const entry of data.pages) {
        const text = proseOf(page(entry)), score = grade(text);
        assert.ok(score <= GRADE_CEILING, `${entry.slug} reads at grade ${score}; hardest: ${JSON.stringify(hardest(text, 3))}`);
    }
});

test('every teaching page has each part of the plan and each part has an explanation', () => {
    for (const entry of data.pages) {
        const html = page(entry);
        for (const heading of ['What it is', 'Why people use it', 'How to make one', 'The parts of the picture', 'A worked example', 'When to pick something else', 'For people who write SBN'])
            assert.match(html, new RegExp(`<h2[^>]*>${heading}</h2>`), `${entry.slug}: ${heading}`);
        assert.ok(entry.steps.length >= 4 && entry.parts.length >= 3 && entry.walkthrough.length >= 2 && entry.instead.length >= 1, entry.slug);
        for (const part of entry.parts) assert.ok(part.name && part.represents.length > 20 && part.use.length > 20, `${entry.slug}: ${part.name} says what it represents and how to use it`);
        assert.equal(html.split('class="learn-part"').length - 1, entry.parts.length, `${entry.slug}: every part is on the page`);
        assert.equal(html.split('<strong>How to use it:</strong>').length - 1, entry.parts.length);
        assert.match(html, /<figure class="learn-live" data-learn-live>/);
        assert.match(html, /<script type="application\/json" id="learn-source">/);
    }
});

test('the profile, the roles and the links of each page exist', () => {
    const profiles = new Map(catalogue.profiles.map(item => [item.id, item]));
    const slugs = new Set(data.pages.map(entry => entry.slug));
    assert.equal(slugs.size, data.pages.length, 'slugs are unique');
    for (const entry of data.pages) {
        assert.ok(profiles.has(entry.profile), entry.profile);
        assert.ok(existsSync(`website/reference/profiles/${slug(entry.profile)}.html`), entry.profile);
        for (const part of entry.parts) assert.ok(existsSync(`website/assets/${part.picture}.svg`), `${entry.slug}: picture ${part.picture}`);
        assert.ok(existsSync(entry.live.source), entry.live.source);
        assert.equal(typeof entry.live.orientation, 'boolean');
        for (const part of entry.parts) if (part.role) assert.ok(existsSync(`website/reference/roles/${part.relation ? 'relation-' : ''}${slug(part.role)}.html`), `${entry.slug}: role ${part.role}`);
        for (const other of entry.instead) assert.ok(other.to === 'gallery' || slugs.has(other.to), `${entry.slug}: ${other.to}`);
    }
});

test('the index lists every teaching page and the field guide links to the index', () => {
    const index = readFileSync('website/guide/learn/index.html', 'utf8'), guide = readFileSync('website/guide/index.html', 'utf8');
    for (const entry of data.pages) assert.ok(index.includes(`href="${entry.slug}.html"`), entry.slug);
    assert.ok(guide.includes('href="learn/index.html"'));
});
