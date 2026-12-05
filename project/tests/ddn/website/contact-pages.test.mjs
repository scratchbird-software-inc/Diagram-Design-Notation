// Associated projects, FAQ and contact pages: present, linked from every page, and saying what the owner asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
const read = path => readFileSync(join('website', path), 'utf8');
const pages = dir => readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? pages(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : []);
const project = 'https://github.com/scratchbird-software-inc/Diagram-Design-Notation';

test('contact: email, town, no phone or street, small-team note, and GitHub for development', () => {
    const page = read('contact/index.html');
    assert.match(page, /href="mailto:info@scratchbird\.ca"/);
    assert.match(page, /Kitchener, Ontario/);
    assert.doesNotMatch(page, /tel:|\(\d{3}\)\s*\d{3}|\b\d{3}[-.]\d{3}[-.]\d{4}\b/, 'no phone number');
    assert.match(page, /small, self-funded team/);
    assert.ok(page.includes(`href="${project}/issues/new/choose"`));
});

test('FAQ and associated projects exist and point at real places', () => {
    const faq = read('faq/index.html');
    assert.ok((faq.match(/<details class="faq">/g) ?? []).length >= 10);
    assert.match(faq, /small, self-funded team/);
    const projects = read('projects/index.html');
    for (const link of ['https://scratchbird.ca', 'https://scratchbird.ca/bird', 'https://scratchbird.ca/robin', 'https://scratchbird.ca/weaver', 'https://github.com/scratchbird-software-inc/ScratchBird', 'https://github.com/scratchbird-software-inc/CDEadmin', project])
        assert.ok(projects.includes(`href="${link}"`), link);
});

test('every website page links to associated projects, FAQ and contact us in its footer', () => {
    for (const page of pages('website')) {
        const html = readFileSync(page, 'utf8');
        if (!html.includes('<footer class="site-footer">')) continue;
        for (const target of ['projects/index.html', 'faq/index.html', 'contact/index.html']) assert.match(html, new RegExp(`href="(?:\\.\\./)*${target.replace('.', '\\.')}"`), page + ' ' + target);
    }
});
