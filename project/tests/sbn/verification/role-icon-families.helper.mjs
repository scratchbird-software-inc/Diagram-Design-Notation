// Child process of role-icon-families.test.mjs: project every example with the lean presentation and print a hash of each scene.
// Mode `all` loads every family of role icons; mode `gated` loads only the families of the roles a document names (as the viewer does).
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const mode = process.argv[2], output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const load = name => import(pathToFileURL(resolve(output, `sbn/packages/${name}.js`)));
const {createRuntime, createCompleteRuntimeOptions} = await load('runtime/src/index');
const {projectSnapshot, records} = await load('presentation/src/native');
const {loadRoleIcons} = await load('presentation/src/role-icon-draw');
for (const family of ['graphs', 'charts', 'geography', 'surfaces']) { const m = await load(`presentation/src/family-${family}`); m[`install${family[0].toUpperCase()}${family.slice(1)}Presentation`](); }
const walk = (dir, out = []) => { for (const f of readdirSync(dir).sort()) { const p = join(dir, f); statSync(p).isDirectory() ? walk(p, out) : p.endsWith('.sbnd') && out.push(p); } return out; };
const files = [...walk('standard/conformance/sbn'), ...walk('website/examples')];
const result = {};
for (const file of files) {
    const runtime = createRuntime(createCompleteRuntimeOptions());
    try {
        const opened = await runtime.open({entry: 'main.sbnd', files: [{id: 'main.sbnd', text: readFileSync(file, 'utf8'), revision: '1', encoding: 'utf-8', writable: true}]});
        if (!opened.snapshot) continue;
        const snapshot = runtime.snapshot();
        if (mode === 'none') {} else if (mode === 'all') await loadRoleIcons(); else await loadRoleIcons(records(snapshot).map(entry => typeof entry.record.role === 'string' ? entry.record.role : ''));
        const doc = snapshot.normalized.files[0].document;
        const scene = projectSnapshot(snapshot, {resolve: target => ({values: [...(doc.definitions ?? []), ...(doc.views ?? [])].find(r => r.id === target.id) ?? {}, properties: [], diagnostics: []})});
        result[file] = createHash('sha256').update(JSON.stringify(scene.items.map(i => [i.target, i.bounds, i.primitives]))).digest('hex');
    } catch (error) { result[file] = 'error: ' + String(error.message).slice(0, 80); } finally { runtime.destroy(); }
}
console.log(JSON.stringify(result));
