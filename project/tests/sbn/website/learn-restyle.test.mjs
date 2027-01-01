// The re-style of a view for the teaching pages: theme, look and direction, in the text of the view only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
await import('../../../../website/assets/learn-restyle.js');
const {restyleView} = globalThis.SBN_LEARN_RESTYLE;
const {lookText} = await import('../../../../tooling/website/gallery-looks.mjs');
const org = readFileSync('website/examples/basics/26-org-chart.sbnd', 'utf8'), erd = readFileSync('website/examples/basics/37-crows-foot-erd.sbnd', 'utf8'), gantt = readFileSync('website/examples/basics/148-gantt-release.sbnd', 'utf8');
const block = (text, id) => { const lines = text.split('\n'), at = lines.findIndex(l => l.startsWith(`view "${id}"`)); let end = at + 1; while (end < lines.length && (lines[end] === '' || /^\s/.test(lines[end]))) end++; return lines.slice(at, end).join('\n'); };

test('theme, look and the dropped background are the same edit the gallery build makes', () => {
    for (const [look, spec] of [['night', {theme: 'night', dropBackground: true}], ['sketch', {theme: 'neutral', look: 'handdrawn', dropBackground: true}], ['forest', {theme: 'forest', dropBackground: true}]])
        for (const [text, view] of [[org, 'org'], [erd, 'erd'], [gantt, 'view']])
            assert.equal(restyleView(text, view, spec), lookText(text, view, look), `${look} ${view}`);
});

test('only the named view is edited', () => {
    const out = restyleView(erd, 'erd', {theme: 'forest', direction: 'right'});
    assert.equal(out.replace(block(out, 'erd'), ''), erd.replace(block(erd, 'erd'), ''));
    assert.notEqual(block(out, 'erd'), block(erd, 'erd'));
});

test('direction: a tree layout keeps its algorithm; an organic or missing layout becomes layered', () => {
    assert.match(block(restyleView(org, 'org', {direction: 'right'}), 'org'), /layout\n            direction "right"\n            algorithm "tree"/);
    assert.match(block(restyleView(org, 'org', {direction: 'down'}), 'org'), /direction "down"\n            algorithm "tree"/);
    const layered = block(restyleView(erd, 'erd', {direction: 'down'}), 'erd');
    assert.match(layered, /layout\n            algorithm "layered"\n            direction "down"\n            gap 80/);
    assert.ok(!/center "pins"/.test(layered), 'the pin centring is dropped');
});

test('a setting that is not asked for is left as written, and a missing view is an error', () => {
    assert.equal(restyleView(org, 'org', {}), org);
    assert.throws(() => restyleView(org, 'no-such-view', {theme: 'dark'}), /not found/);
    const looked = block(restyleView(org, 'org', {look: 'handdrawn'}), 'org');
    assert.match(looked, /style\n            look "handdrawn"/);
    assert.match(looked, /background\n            color/, 'the background is kept unless asked to go');
});

test('hideLines turns the banner and the footer of the view off and touches nothing else', () => {
    const out = block(restyleView(erd, 'erd', {hideLines: true}), 'erd');
    assert.match(out, /chrome\n            banner false\n            footer false/);
    assert.equal(restyleView(erd, 'erd', {hideLines: true}).replace(out, ''), erd.replace(block(erd, 'erd'), ''));
    // Asked twice, it is still one chrome block.
    const twice = restyleView(restyleView(erd, 'erd', {hideLines: true}), 'erd', {hideLines: true});
    assert.equal(twice.split('banner false').length - 1, 1);
});
