import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked example and the other cases of standard/presentation/rendering-role-based-access.md. The model is written from the chapter, not from the code: it reads the elements (sections 1 and 3), sizes the columns (section 4), the band (section 5), the roles list (section 6), the matrix and its chips (section 7), the lists under the matrix and the caption (section 8), then looks for every rectangle and every text of the model in the committed scene of the case. The inputs are the conformance cases themselves (tooling/website/conformance-cases.mjs).
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const dir = path.join(root, 'standard/conformance/scenes');
const load = slug => JSON.parse(readFileSync(path.join(dir, readdirSync(dir).find(f => f.endsWith(`-${slug}.scene.json`))), 'utf8'));
const cases = (await import(pathToFileURL(path.join(root, 'tooling/website/conformance-cases.mjs')))).default;
const estimate = (text, size) => [...text].reduce((sum, ch) => sum + (/[^\u0000-ɏ]/u.test(ch) ? 1 : /[MW@#%]/.test(ch) ? .9 : /[il.,' :;]/.test(ch) ? .4 : .65) * size, 0) + 8;
const words = text => text.split(/\s+/).filter(Boolean);
function wrap(text, limit, size) {
    const lines = []; let current = '';
    for (const word of words(text)) { if (current && estimate(current + ' ' + word, size) > limit) { lines.push(current); current = word; } else current = current ? current + ' ' + word : word; }
    if (current) lines.push(current);
    return lines;
}
const widest = (text, size) => Math.max(0, ...words(text).map(w => Math.ceil(estimate(w, size))));
const whole = (text, size) => Math.ceil(estimate(text, size));
const same = s => s.trim().toLowerCase();
const items = v => typeof v === 'string' ? v.split(';').map(s => s.trim()).filter(Boolean) : [];
const clean = v => typeof v === 'string' ? v.trim() : '';
const RHEADS = ['No.', 'Role', 'Holders', 'Inherits'], RBASE = [44, 200, 200, 220];
const TONE = {read: '#3b82f6', write: '#d97706', delete: '#ef4444', admin: '#8b5cf6', approve: '#16a34a', none: '#64748b'};

export function model(slug) {
    const c = cases.find(x => x.slug === slug), options = c.view?.projection?.options ?? {};
    const objs = c.elements.filter(e => e.role === 'object'), x_ = e => e.def?.metadata?.x_rbac ?? {}, kindOf = e => clean(x_(e).kind);
    const roles = objs.filter(e => kindOf(e) === 'role').map((e, i) => ({n: i + 1, title: clean(e.title), id: clean(x_(e).id), holders: items(x_(e).holders), inh: items(x_(e).inherits), note: clean(x_(e).note)}));
    const ress = objs.filter(e => kindOf(e) === 'resource').map((e, i) => ({n: i + 1, title: clean(e.title), id: clean(x_(e).id), note: clean(x_(e).note)}));
    const others = objs.filter(e => !['role', 'resource', 'grant'].includes(kindOf(e))).map(e => ({title: clean(e.title), kind: kindOf(e)}));
    const at = (list, t) => t ? list.findIndex(r => same(r.title) === same(t)) : -1;
    for (const r of roles) r.inh = r.inh.map(t => { const j = at(roles, t); return j < 0 ? t : roles[j].title; });
    const grants = objs.filter(e => kindOf(e) === 'grant').map(e => { const x = x_(e); return {title: clean(e.title), role: clean(x.role), resource: clean(x.resource), actions: items(x.actions), effect: clean(x.effect) || 'allow', note: clean(x.note), ri: at(roles, clean(x.role)), ci: at(ress, clean(x.resource))}; });
    const placed = grants.filter(g => g.ri >= 0 && g.ci >= 0), unplaced = grants.filter(g => g.ri < 0 || g.ci < 0);
    const nn = (k, a, b) => `${k} ${k === 1 ? a : b}`, holders = roles.reduce((s, r) => s + r.holders.length, 0);
    const caption = `${nn(roles.length, 'role', 'roles')}, ${nn(ress.length, 'resource', 'resources')}, ${nn(grants.length, 'grant', 'grants')}: ${grants.filter(g => g.effect === 'allow').length} allow, ${grants.filter(g => g.effect === 'deny').length} deny; ${nn(holders, 'holder', 'holders')} written`;
    const record = clean(options.rbac_record), scope = clean(options.rbac_scope), note = clean(options.rbac_note), left = 32, top = 64;
    const rects = [], texts = [], text = (t, x, y, size) => texts.push({t, x, y, size}), ovals = [];
    const need = w => w + 12, chipW = word => whole(word, 11) + 26;
    const chipsOf = g => g.actions.map(a => ({t: g.effect === 'allow' ? a : `${g.effect} ${a}`, colour: g.effect === 'allow' || g.effect === 'deny' ? TONE[a] ?? '#94a3b8' : '#94a3b8', square: g.effect === 'deny'}));
    const cellOf = (ri, ci) => placed.filter(g => g.ri === ri && g.ci === ci);
    // Section 4: the columns of the roles list, the first column of the matrix and the resource columns.
    const inhText = r => r.inh.length ? 'inherits: ' + r.inh.join('; ') : '';
    const rcol = (k, ...ws) => Math.max(RBASE[k], need(widest(RHEADS[k], 11)), ...ws.map(need));
    const rW = [rcol(0, whole('R' + roles.length, 13)), rcol(1, ...roles.flatMap(r => [widest(r.title, 12), widest(r.id, 11), widest(r.note, 11)])), rcol(2, ...roles.flatMap(r => r.holders.map(h => widest(h, 12)))), rcol(3, ...roles.map(r => widest(inhText(r), 12)))];
    const rolesW = roles.length ? rW.reduce((a, b) => a + b, 0) : 0, rX = rW.map((_, k) => left + rW.slice(0, k).reduce((a, b) => a + b, 0));
    const grid = roles.length > 0 || ress.length > 0;
    const c0 = Math.max(150, need(widest('Role', 11)), ...roles.map(r => need(Math.max(widest(r.title, 12), whole('R' + r.n, 11)))));
    const cW = ress.map((s, ci) => Math.max(130, need(Math.max(widest(s.title, 12), widest(s.id, 11), widest(s.note, 11), whole('S' + s.n, 11))), ...roles.flatMap((_, ri) => cellOf(ri, ci).flatMap(g => [...chipsOf(g).map(a => need(chipW(a.t))), need(widest(g.title, 11)), need(widest(g.note, 11))]))));
    const gridW = grid ? c0 + cW.reduce((a, b) => a + b, 0) : 0, gX = cW.map((_, k) => left + c0 + cW.slice(0, k).reduce((a, b) => a + b, 0));
    // Section 5: the band.
    const bandW = Math.max(rolesW, gridW, 360, widest(record, 16) + 24, widest(scope, 13) + 24, widest(note, 11) + 24), inner = bandW - 24;
    const recL = record ? wrap(record, inner, 16) : [], scL = scope ? wrap(scope, inner, 13) : [], noL = note ? wrap(note, inner, 11) : [];
    let y = top, end = top, band;
    const blocks = [20 * recL.length, scL.length ? 14 + 17 * scL.length : 0, 14 * noL.length].filter(h => h > 0);
    if (blocks.length) {
        const h = 8 + blocks.reduce((a, b) => a + b, 0) + 4 * (blocks.length - 1) + 8; band = {x: left, y: top, width: bandW, height: h};
        let by = top + 8; recL.forEach((l, j) => text(l, left + 12, by + 16 + 20 * j, 16)); by += recL.length ? 20 * recL.length + 4 : 0;
        if (scL.length) { text('Scope', left + 12, by + 11, 11); by += 14; scL.forEach((l, j) => text(l, left + 12, by + 13 + 17 * j, 13)); by += 17 * scL.length + 4; }
        noL.forEach((l, j) => text(l, left + 12, by + 11 + 14 * j, 11));
        end = top + h; y = end + 16;
    }
    const heading = t => { text(t, left, y + 11, 11); y += 14 + 4; };
    // Section 6: the roles list.
    if (roles.length) {
        heading('Roles');
        const hl = RHEADS.map((h, k) => wrap(h, rW[k] - 12, 11)), hh = Math.max(28, 12 + 14 * Math.max(...hl.map(l => l.length)));
        RHEADS.forEach((_, k) => { rects.push({x: rX[k], y, width: rW[k], height: hh}); hl[k].forEach((l, j) => text(l, rX[k] + 6, y + 6 + 11 + 14 * j, 11)); });
        let ry = y + hh;
        for (const r of roles) {
            const w = k => rW[k] - 12, tiL = wrap(r.title, w(1), 12), idL = wrap(r.id, w(1), 11), noL2 = wrap(r.note, w(1), 11), hoL = r.holders.map(h => wrap(h, w(2), 12)), hoN = hoL.reduce((s, l) => s + l.length, 0), inL = wrap(inhText(r), w(3), 12);
            const h = Math.max(28, 12 + 15 * tiL.length + 14 * (idL.length + noL2.length), 12 + 15 * hoN, 12 + 15 * inL.length);
            RHEADS.forEach((_, k) => rects.push({x: rX[k], y: ry, width: rW[k], height: h}));
            text('R' + r.n, rX[0] + 6, ry + 6 + 13, 13);
            let ty = ry + 6; tiL.forEach((l, j) => text(l, rX[1] + 6, ty + 12 + 15 * j, 12)); ty += 15 * tiL.length;
            idL.forEach((l, j) => text(l, rX[1] + 6, ty + 11 + 14 * j, 11)); ty += 14 * idL.length;
            noL2.forEach((l, j) => text(l, rX[1] + 6, ty + 11 + 14 * j, 11));
            let hi = 0; hoL.forEach(lines => lines.forEach(l => { text(l, rX[2] + 6, ry + 6 + 12 + 15 * hi, 12); hi++; }));
            inL.forEach((l, j) => text(l, rX[3] + 6, ry + 6 + 12 + 15 * j, 12));
            ry += h;
        }
        end = ry; y = end + 16;
    }
    // Section 7: the matrix.
    const squares = [];
    if (grid) {
        heading('Recorded grants');
        const rs = ress.map((s, ci) => ({s, t: wrap(s.title, cW[ci] - 12, 12), i: wrap(s.id, cW[ci] - 12, 11), n: wrap(s.note, cW[ci] - 12, 11)}));
        const hh = Math.max(28, 12 + 14, ...rs.map(r => 12 + 14 + 15 * r.t.length + 14 * (r.i.length + r.n.length)));
        rects.push({x: left, y, width: c0, height: hh}); text('Role', left + 6, y + 6 + 11, 11);
        rs.forEach((r, ci) => {
            rects.push({x: gX[ci], y, width: cW[ci], height: hh}); text('S' + r.s.n, gX[ci] + 6, y + 6 + 11, 11);
            let ty = y + 6 + 14; r.t.forEach((l, j) => text(l, gX[ci] + 6, ty + 12 + 15 * j, 12)); ty += 15 * r.t.length;
            r.i.forEach((l, j) => text(l, gX[ci] + 6, ty + 11 + 14 * j, 11)); ty += 14 * r.i.length;
            r.n.forEach((l, j) => text(l, gX[ci] + 6, ty + 11 + 14 * j, 11));
        });
        let gy = y + hh;
        roles.forEach((r, ri) => {
            const tiL = wrap(r.title, c0 - 12, 12);
            const cells = ress.map((_, ci) => cellOf(ri, ci).map(g => { const w = cW[ci] - 12, chips = chipsOf(g), tx = [...wrap(g.title, w, 11), ...wrap(g.note, w, 11)]; return {chips, tx, h: (chips.length ? chips.length * 18 + (chips.length - 1) * 4 : 0) + (chips.length && tx.length ? 2 : 0) + 14 * tx.length}; }));
            const inside = bs => bs.length ? bs.reduce((s, b) => s + b.h, 0) + 6 * (bs.length - 1) : 0;
            const h = Math.max(28, 12 + 14 + 15 * tiL.length, ...cells.map(c => 12 + inside(c)));
            rects.push({x: left, y: gy, width: c0, height: h}); text('R' + r.n, left + 6, gy + 6 + 11, 11); tiL.forEach((l, j) => text(l, left + 6, gy + 6 + 14 + 12 + 15 * j, 12));
            ress.forEach((_, ci) => {
                rects.push({x: gX[ci], y: gy, width: cW[ci], height: h});
                let cy = gy + 6;
                for (const b of cells[ci]) {
                    b.chips.forEach((a, k) => {
                        const x = gX[ci] + 6; rects.push({x, y: cy, width: chipW(a.t), height: 18});
                        (a.square ? squares : ovals).push({x: x + 6, y: cy + 5, width: 8, height: 8, colour: a.colour}); text(a.t, x + 18, cy + 13, 11);
                        cy += 18 + (k < b.chips.length - 1 ? 4 : 0);
                    });
                    if (b.chips.length && b.tx.length) cy += 2;
                    b.tx.forEach((l, j) => text(l, gX[ci] + 6, cy + 11 + 14 * j, 11));
                    cy += 14 * b.tx.length + 6;
                }
            });
            gy += h;
        });
        end = gy; y = end + 16;
    }
    // Section 8: the lists under the matrix and the caption.
    const list = (title, entries) => {
        if (!entries.length) return; heading(title);
        for (const t of entries) { const lines = wrap(t, bandW - 24, 12); lines.forEach((l, j) => text(l, left + 12, y + 2 + 12 + 15 * j, 12)); y += 4 + 15 * lines.length; }
        end = y; y += 16;
    };
    list('Grants not placed', unplaced.map(g => `${g.title || 'Grant'} (${[g.role ? `role: ${g.role}` : 'no role written', g.resource ? `resource: ${g.resource}` : 'no resource written', g.actions.length ? `actions: ${g.actions.join(', ')}` : '', `effect: ${g.effect}`, g.note ? `note: ${g.note}` : ''].filter(Boolean).join('; ')})`));
    list('Kind missing or unknown', others.map(o => o.title + (o.kind ? ` (kind written: ${o.kind})` : ' (no kind written)')));
    const strip = {x: left, y: end + 24, width: estimate(caption, 13) + 16, height: 28}; text(caption, strip.x + 8, strip.y + 19, 13);
    return {roles, ress, grants, placed, unplaced, rW, cW, c0, rolesW, gridW, bandW, band, rects, texts, squares, ovals, strip, caption, end};
}
function flat(slug) {
    const scene = load(slug), rects = [], texts = [], ovals = [], paths = [];
    for (const it of scene.items) for (const p of it.primitives ?? []) {
        if (p.kind === 'rect') rects.push(p.bounds); else if (p.kind === 'ellipse') { rects.push(p.bounds); ovals.push({...p.bounds, fill: p.paint?.fill}); }
        else if (p.kind === 'path') { const q = [...p.d.matchAll(/Q(-?[\d.]+),(-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]); if (q.length === 4) { const xs = q.map(a => a[0]), ys = q.map(a => a[1]); rects.push({x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), fill: p.paint?.fill, stroke: p.paint?.stroke}); } else paths.push(p.d); }
        else if (p.kind === 'text') for (const r of p.runs) texts.push({t: r.text, x: r.x, y: r.y, size: r.style?.['font-size']});
    }
    return {rects, texts, ovals, paths};
}
const near = (a, b) => Math.abs(a - b) < 0.011;
const hasRect = (s, r) => s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, r.width) && near(q.height, r.height));
function check(slug) {
    const m = model(slug), s = flat(slug), all = [...m.rects, m.strip, ...(m.band ? [m.band] : []), ...m.ovals, ...m.squares];
    for (const r of all) assert.ok(hasRect(s, r), `${slug}: rectangle ${JSON.stringify(r)}`);
    for (const r of m.squares) assert.ok(s.rects.some(q => near(q.x, r.x) && near(q.y, r.y) && near(q.width, 8) && q.fill === r.colour && q.stroke === r.colour), `${slug}: square ${JSON.stringify(r)}`);
    for (const r of m.ovals) assert.ok(s.ovals.some(q => near(q.x, r.x) && near(q.y, r.y) && q.fill === r.colour), `${slug}: dot ${JSON.stringify(r)}`);
    for (const t of m.texts) assert.ok(s.texts.some(q => q.t === t.t && near(q.x, t.x) && near(q.y, t.y)), `${slug}: text ${JSON.stringify(t)}`);
    return m;
}
const slugs = cases.filter(c => c.profile === 'rbac.record@1').map(c => c.slug);

test('the worked example (rbac-worked): columns, band, roles list, matrix head, cells, chips, square, texts and caption follow the chapter', () => {
    const m = check('rbac-worked');
    assert.equal(m.caption, '2 roles, 2 resources, 3 grants: 2 allow, 1 deny; 3 holders written');
    assert.deepEqual(m.rW, [44, 200, 200, 220]);
    assert.equal(m.rolesW, 664);
    assert.equal(m.c0, 150);
    assert.deepEqual(m.cW, [130, 130]);
    assert.equal(m.gridW, 410);
    assert.deepEqual(m.band, {x: 32, y: 64, width: 664, height: 71});
    assert.deepEqual({...m.strip, width: Math.round(m.strip.width * 100) / 100}, {x: 32, y: 494, width: 510.2, height: 28});
    const s = flat('rbac-worked');
    for (const r of [{x: 76, y: 197, width: 200, height: 42}, {x: 32, y: 301, width: 150, height: 55}, {x: 182, y: 356, width: 130, height: 68}, {x: 188, y: 362, width: 63, height: 18}, {x: 188, y: 384, width: 67, height: 18}, {x: 318, y: 362, width: 100, height: 18}, {x: 324, y: 367, width: 8, height: 8}, {x: 188, y: 430, width: 85, height: 18}])
        assert.ok(hasRect(s, r), JSON.stringify(r));
    for (const [t, x, y] of [['Scope', 44, 107], ['Roles', 32, 162], ['R1', 38, 216], ['inherits: Staff', 482, 257], ['Recorded grants', 32, 294], ['S1', 188, 318], ['p', 318, 347], ['read', 206, 375], ['write', 206, 397], ['Take orders', 188, 415], ['deny write', 336, 375], ['No price changes', 318, 393], ['approve', 206, 443]])
        assert.ok(s.texts.some(q => q.t === t && near(q.x, x) && near(q.y, y)), t);
});
test('a deny chip has a filled square in the colour of its action and an allow chip has a dot; a chip is white with the colour as outline', () => {
    const s = flat('rbac-worked');
    assert.equal(s.ovals.length, 3);
    const squares = s.rects.filter(r => near(r.width, 8) && near(r.height, 8) && r.fill === r.stroke && r.fill !== undefined && !s.ovals.some(o => near(o.x, r.x) && near(o.y, r.y)));
    assert.equal(squares.length, 1);
    assert.equal(squares[0].fill, '#d97706');
    const chips = s.rects.filter(r => near(r.height, 18) && r.width > 40);
    assert.equal(chips.length, 4);
    for (const c of chips) assert.equal(c.fill, '#ffffff');
});
test('under the night theme no mark is drawn with a line alone: every dot and square is filled and the chips are white with a mid-tone outline', () => {
    const lightness = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const s = flat('rbac-dark'), m = model('rbac-dark');
    assert.ok(m.squares.length >= 2 && m.ovals.length >= 8);
    for (const d of s.ovals) assert.ok(d.fill && d.fill !== 'none' && lightness(d.fill) < .6, d.fill);
    const squares = s.rects.filter(r => near(r.width, 8) && near(r.height, 8) && r.fill !== undefined && r.fill === r.stroke);
    assert.ok(squares.length >= m.squares.length);
    for (const q of squares) assert.ok(lightness(q.fill) < .6, q.fill);
    // The white of a chip is mapped to the surface colour of the theme (as are the cells); the outline is a mid-tone that the mapping keeps.
    const chips = s.rects.filter(r => near(r.height, 18) && r.width > 40);
    assert.ok(chips.length >= 10);
    for (const r of chips) { assert.notEqual(r.fill, 'none'); assert.ok(lightness(r.stroke) < .6, r.stroke); }
});
test('grants that name no role or no resource are listed under Grants not placed and in no cell', () => {
    const m = check('rbac-unmatched-role'), s = flat('rbac-unmatched-role');
    assert.equal(m.unplaced.length, 1);
    assert.ok(s.texts.some(q => q.t === 'Grants not placed'));
    assert.ok(!s.texts.some(q => q.t === 'admin'));
    assert.ok(!flat('rbac-full').texts.some(q => q.t === 'Grants not placed'));
});
test('every conformance case of the profile is recomputed from the chapter and found in its scene', () => {
    assert.equal(slugs.length, 27);
    for (const slug of slugs) check(slug);
});
