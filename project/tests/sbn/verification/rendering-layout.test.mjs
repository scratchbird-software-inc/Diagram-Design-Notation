import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

// Recomputes the worked examples of standard/presentation/rendering-layout.md with the reference code.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const build = process.env.DDN_BUILD ?? path.join(root, '.work/builds/ddn');
const layout = await import(pathToFileURL(path.join(build, 'ddn/packages/presentation/src/graph-layouts.js')));
const node = (id, extra = {}) => ({id, bounds: {x: 0, y: 0, width: 100, height: 50}, ...extra});
const nodes = ['A', 'B', 'C', 'D'].map(id => node(id));
const links = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']].map(([from, to]) => ({from, to}));
const run = (ns, ls, settings) => Object.fromEntries([...layout.graphLayout(ns, ls, settings)].map(([id, b]) => [id, [Math.round(b.x * 100) / 100, Math.round(b.y * 100) / 100]]));
const expect = (name, ns, ls, settings, a, b, c, d) => test(name, () => assert.deepEqual(run(ns, ls, settings), {A: a, B: b, C: c, D: d}));

expect('grid, 3 columns', nodes, links, {algorithm: 'grid'}, [32, 64], [196, 64], [360, 64], [32, 178]);
expect('grid, 2 columns with gaps', nodes, links, {algorithm: 'grid', columns: 2, gap: 20, row_gap: 30}, [32, 64], [152, 64], [32, 144], [152, 144]);
expect('ladder', nodes, links, {algorithm: 'ladder'}, [32, 64], [32, 178], [32, 292], [32, 406]);
expect('circular', nodes, links, {algorithm: 'circular'}, [196, 64], [360, 228], [196, 392], [32, 228]);
expect('layered, right', nodes, links, {algorithm: 'layered'}, [32, 121], [196, 64], [196, 178], [360, 121]);
expect('layered, down', nodes, links, {algorithm: 'layered', direction: 'down'}, [114, 64], [32, 178], [196, 178], [114, 292]);
expect('layered, left', nodes, links, {algorithm: 'layered', direction: 'left'}, [360, 121], [196, 64], [196, 178], [32, 121]);
expect('layered, A pinned', [node('A', {pinned: true, bounds: {x: 10, y: 10, width: 100, height: 50}}), ...nodes.slice(1)], links, {algorithm: 'layered'}, [10, 10], [196, 64], [196, 178], [360, 121]);
expect('layered with a loop is one rank', nodes, [...links, {from: 'D', to: 'A'}], {algorithm: 'layered'}, [32, 64], [32, 178], [32, 292], [32, 406]);
expect('layered, compound', ['A', 'B', 'C', 'D'].map((id, i) => node(id, {group: i % 2 ? 'g2' : 'g1'})), links, {algorithm: 'layered', compound: true}, [32, 64], [196, 214], [196, 64], [360, 214]);
expect('tree, down', nodes, links, {algorithm: 'tree', direction: 'down'}, [114, 64], [32, 178], [196, 178], [32, 292]);
expect('spanning_tree, right', nodes, links, {algorithm: 'spanning_tree'}, [32, 121], [196, 64], [196, 178], [360, 64]);
expect('mindmap', nodes, links, {algorithm: 'mindmap'}, [196, 64], [360, 64], [32, 64], [524, 64]);
expect('grouped', ['A', 'B', 'C', 'D'].map((id, i) => node(id, {group: i < 3 ? 'g1' : 'g2'})), links, {algorithm: 'grouped', columns: 2}, [32, 64], [196, 64], [32, 178], [424, 64]);
expect('fit_grid', nodes, links, {algorithm: 'fit_grid'}, [196, 178], [196, 64], [196, 292], [32, 178]);
