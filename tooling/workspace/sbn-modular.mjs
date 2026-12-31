import {optimizeEntries} from './sbn-optimize.mjs';
import { mkdirSync, writeFileSync, readdirSync, unlinkSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { collectModules, moduleClosure, moduleReport, runtimeScript, chunkManifest, chunkScript } from './sbn-bundle.mjs';
import {copySbnLicense, sbnLicenseMetadata, sbnScriptNotice, sbnHtmlNotice} from './sbn-license.mjs';

const families = ['graphs', 'charts', 'geography', 'surfaces'];
const hash = value => createHash('sha256').update(value).digest('hex');
const sizes = value => ({ rawBytes: Buffer.byteLength(value), gzipBytes: gzipSync(value, { level: 9 }).length });

/** The host controls which trusted entries are loaded. All filenames come from
 * the generated release manifest, never from document text or URL parameters. */
function installLoader(manifest, timeoutMs) {
    const script = document.currentScript;
    if (!script?.src) throw new Error('SBN loader must be loaded from a local script resource');
    const base = new URL('.', script.src), runtime = globalThis.SBN_MODULES;
    if (!runtime || runtime.version !== manifest.version || runtime.hash !== manifest.releaseHash) throw new Error('Incompatible SBN module runtime');
    const existing = globalThis.SBN_LOADER;
    if (existing) {
        if (existing.version !== manifest.version || existing.hash !== manifest.releaseHash) throw new Error('Incompatible SBN loader');
        return;
    }
    const chunks = new Map(manifest.chunks.map(chunk => [chunk.id, chunk]));
    // Derive redundant size/closure metadata locally instead of transferring it per entry.
    const closure=id=>{const seen=new Set();const visit=id=>{if(seen.has(id))return;chunks.get(id).dependencies.forEach(visit);seen.add(id);};visit(id);return [...seen];};
    for(const entry of Object.values(manifest.entries)){
        entry.chunks=closure(entry.chunkId);
        entry.moduleCount=entry.chunks.reduce((sum,id)=>sum+chunks.get(id).moduleIds.length,0);
        for(const key of ['rawBytes','gzipBytes'])entry[key]=entry.chunks.reduce((sum,id)=>sum+chunks.get(id)[key],0);
    }
    for(const chunk of manifest.chunks)chunk.entries=Object.entries(manifest.entries).filter(([,entry])=>entry.chunks.includes(chunk.id)).map(([alias])=>alias);
    manifest.totals={modules:manifest.chunks.reduce((sum,chunk)=>sum+chunk.moduleIds.length,0),chunks:manifest.chunks.length,rawBytes:manifest.chunks.reduce((sum,chunk)=>sum+chunk.rawBytes,0),gzipBytes:manifest.chunks.reduce((sum,chunk)=>sum+chunk.gzipBytes,0)};

    const pendingChunks = new Map(), pendingEntries = new Map(), loadedEntries = new Set();
    const freeze = value => { if (value && typeof value === 'object' && !Object.isFrozen(value)) { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
    freeze(manifest);
    const entry = alias => {
        if (typeof alias !== 'string' || !Object.hasOwn(manifest.entries, alias)) throw new Error('Unknown SBN entry ' + String(alias));
        return manifest.entries[alias];
    };
    function registered(chunk) {
        const found = runtime.describe().chunks.find(value => value.id === chunk.id);
        if (found && found.hash !== chunk.hash) throw new Error('Incompatible SBN chunk ' + chunk.id);
        return !!found;
    }
    function loadChunk(id) {
        const chunk = chunks.get(id);
        if (!chunk) return Promise.reject(new Error('Unknown SBN chunk ' + id));
        try { if (registered(chunk)) return Promise.resolve(); } catch (error) { return Promise.reject(error); }
        const existing = pendingChunks.get(id);
        if (existing) return existing;
        const task = Promise.all(chunk.dependencies.map(loadChunk)).then(() => {
            if (registered(chunk)) return;
            return new Promise((resolve, reject) => {
                const element = document.createElement('script');
                const done = error => {
                    clearTimeout(timer); element.onload = element.onerror = null;
                    if (error) { element.remove(); reject(error); } else resolve();
                };
                const timer = setTimeout(() => done(new Error('Timed out loading SBN chunk ' + chunk.id)), timeoutMs);
                if (script.nonce) element.nonce = script.nonce;
                element.async = true;
                element.onload = () => { try { if (!registered(chunk)) throw new Error('SBN chunk did not register ' + chunk.id); done(); } catch (error) { done(error); } };
                element.onerror = () => done(new Error('Unable to load SBN chunk ' + chunk.id));
                element.src = new URL(chunk.file, base).href;
                document.head.append(element);
            });
        }).then(value => { pendingChunks.delete(id); return value; }, error => { pendingChunks.delete(id); throw error; });
        pendingChunks.set(id, task);
        return task;
    }
    function prepareEntry(alias) {
        let selected;
        try { selected = entry(alias); } catch (error) { return Promise.reject(error); }
        return loadChunk(selected.chunkId);
    }
    function loadEntry(alias) {
        let selected;
        try { selected = entry(alias); if (selected.kind === 'worker') throw new Error('Use prepareEntry for the SBN worker'); } catch (error) { return Promise.reject(error); }
        const existing = pendingEntries.get(alias);
        if (existing) return existing;
        const task = prepareEntry(alias).then(() => {
            const exports = runtime.require(selected.moduleId);
            loadedEntries.add(alias);
            return exports;
        }).catch(error => { pendingEntries.delete(alias); throw error; });
        pendingEntries.set(alias, task);
        return task;
    }
    function worker(alias, initializerAliases = []) {
        const selected = entry(alias);
        if (selected.kind !== 'worker' || !Array.isArray(initializerAliases)) throw new Error('Invalid SBN worker selection');
        for (const id of selected.chunks) if (!registered(chunks.get(id))) throw new Error('SBN worker is not prepared');
        const initializers = initializerAliases.map(alias => {
            const initializer = entry(alias);
            if (initializer.kind !== 'verification' || !loadedEntries.has(alias)) throw new Error('SBN worker initializer is not loaded: ' + alias);
            return initializer.moduleId;
        });
        return runtime.worker(selected.moduleId, [...new Set(initializers)]);
    }
    function describe() {
        return { version: manifest.version, hash: manifest.releaseHash, loadedEntries: [...loadedEntries],
            pendingEntries: [...pendingEntries.keys()].filter(alias => !loadedEntries.has(alias)), pendingChunks: [...pendingChunks.keys()], registry: runtime.describe() };
    }
    const owners=new Map(manifest.chunks.flatMap(chunk=>chunk.moduleIds.map(id=>[id,chunk.id])));
    runtime.setImporter(id=>{const owner=owners.get(id);return owner?loadChunk(owner).then(()=>runtime.require(id)):Promise.reject(new Error('Unknown SBN lazy module '+id));});
    const auto = script.dataset.entry;
    const ready = auto ? loadEntry(auto) : Promise.resolve();
    const api = Object.freeze({ version: manifest.version, hash: manifest.releaseHash, manifest, prepareEntry, loadEntry, worker, describe, ready });
    Object.defineProperty(globalThis, 'SBN_LOADER', { value: api });
    ready.then(() => { if (auto) document.querySelector('[data-sbn-loader-status]')?.remove(); }).catch(error => {
        const message = document.querySelector('[data-sbn-loader-status]') ?? document.createElement('p');
        message.setAttribute('role', 'alert'); message.textContent = 'Unable to load SBN: ' + error.message;
        if (!message.isConnected) (document.body ?? document.documentElement).append(message);
        document.dispatchEvent(new CustomEvent('sbn:load-error', { detail: { entry: auto, message: error.message } }));
    });
}

/** Partition by entry-closure membership. For every dependency A -> B, B's
 * membership is a superset of A's; distinct groups therefore form a DAG even
 * when the original modules contain cycles. No module is emitted twice. */
export function buildModularDistribution({ built, ts, destination, timeoutMs = 15000 }) {
    if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60000) throw new Error('SBN loader timeout must be between 100 and 60000 milliseconds');
    const entries = Object.fromEntries(['viewer', 'designer', 'verifier'].map(mode => [mode, join(built, 'standalone/src/modular-' + mode + '-entry.js')]));
    entries.worker = join(built, 'standalone/src/modular-worker.js');
    if(existsSync(join(built,'standalone/src/schema-native.js')))entries['schema:native']=join(built,'standalone/src/schema-native.js');
    for (const mode of ['viewer', 'designer', 'verifier']) entries['api:' + mode] = join(built, 'standalone/src/modular-' + mode + '-api.js');
    for (const family of families) {
        entries['verify:' + family] = join(built, 'profiles/src/families/' + family + '.js');
        entries['render:' + family] = join(built, 'standalone/src/families/' + family + '.js');
    }
    const shardFile=join(built,'profiles/src/generated-shards.json');
    if(existsSync(shardFile)){
        const shards=JSON.parse(readFileSync(shardFile,'utf8'));
        for(const id of Object.keys(shards)){
            entries['verify:'+id]=join(built,'profiles/src/shards/'+id+'.js');
            entries['render:'+id]=join(built,'standalone/src/shards/'+id+'.js');
        }
        for(const family of families){
            entries['verify:'+family]=join(built,'profiles/src/shards/all-'+family+'.js');
            entries['render:'+family]=join(built,'standalone/src/shards/all-'+family+'.js');
        }
    }
    collectModules(entries,{built,ts}); // Validate source paths before the optimizer can read them.
    const optimized=optimizeEntries(entries,{built,label:'modular'});
    const graph=collectModules(optimized.entries,{built:optimized.built,ts});
    for(const module of graph.modules.values())for(const id of module.asyncDependencies??[])graph.entries['module:'+id]=id;
    const aliases=Object.keys(graph.entries).sort();
    const closures = new Map(aliases.map(alias => [alias, moduleClosure(graph, graph.entries[alias])]));
    const memberships = new Map([...graph.modules.keys()].sort().map(id => [id, aliases.filter(alias => closures.get(alias).includes(id))]));
    const releaseHash = hash(JSON.stringify({ entries: graph.entries, modules: moduleReport(graph, [...graph.modules.keys()].sort()), licensing: sbnLicenseMetadata, notice: sbnScriptNotice }));
    const groups = new Map();
    for(const [id,members] of memberships){
        const key=members.join('\0');
        if(!groups.has(key))groups.set(key,{members:[],modules:[]});
        const group=groups.get(key);group.members=[...new Set([...group.members,...members])].sort();group.modules.push(id);
    }
    const owners = new Map();
    for (const group of groups.values()) {
        const label = group.members.length === 1 ? group.members[0].replace(/[^a-z0-9-]/gi,'-').toLowerCase() : group.members.length === aliases.length ? 'core' : 'shared';
        group.id = label + '-' + hash(JSON.stringify([group.members, group.modules])).slice(0, 12);
        for (const id of group.modules) owners.set(id, group.id);
    }
    const byId = new Map([...groups.values()].map(group => [group.id, group]));
    for (const group of groups.values()) group.dependencies = [...new Set(group.modules.flatMap(id => graph.modules.get(id).dependencies.map(id => owners.get(id))).filter(id => id !== group.id))].sort();
    const ordered = [], seen = new Set(), active = new Set();
    function visit(id) {
        if (active.has(id)) throw new Error('Unexpected cycle between SBN chunks');
        if (seen.has(id)) return;
        active.add(id); byId.get(id).dependencies.forEach(visit); active.delete(id); seen.add(id); ordered.push(byId.get(id));
    }
    [...byId.keys()].sort().forEach(visit);
    // Chunk identity follows its own code and static dependencies, never a release stamp.
    const identities=new Map();
    for(const group of ordered){
        const previous=group.id;
        group.dependencies=group.dependencies.map(id=>identities.get(id)).sort();
        group.id='chunk-'+hash(JSON.stringify({version:'sbnd_v1.00',modules:moduleReport(graph,group.modules),dependencies:group.dependencies,notice:sbnScriptNotice})).slice(0,20);
        identities.set(previous,group.id);
    }
    for(const [module,owner] of owners)owners.set(module,identities.get(owner));
    mkdirSync(join(destination, 'chunks'), { recursive: true });
    copySbnLicense(destination);
    const chunks = ordered.map(group => {
        const options = { id: group.id, dependencies: group.dependencies };
        const declaration = chunkManifest(graph, group.modules, options), code = sbnScriptNotice + optimized.minify(chunkScript(graph, group.modules, options)), file = 'chunks/' + group.id + '.js';
        writeFileSync(join(destination, file), code + '\n');
        return { id: group.id, file, hash: declaration.hash, dependencies: group.dependencies, moduleIds: group.modules, entries: group.members, ...sizes(code + '\n') };
    });
    // This generated build directory contains only the current release. Hosts
    // deploying cached releases retain old chunks in their deployment store.
    const currentFiles = new Set(chunks.map(chunk => chunk.file.slice('chunks/'.length)));
    for (const file of readdirSync(join(destination, 'chunks')))
        if (/^(?:chunk-[a-f0-9]{20}|[a-z0-9-]+-[a-f0-9]{12})\.js$/.test(file) && !currentFiles.has(file))
            unlinkSync(join(destination, 'chunks', file));
    const chunkById = new Map(chunks.map(chunk => [chunk.id, chunk]));
    function requiredChunks(root) {
        const result = new Set();
        const walk = id => { if (result.has(id)) return; chunkById.get(id).dependencies.forEach(walk); result.add(id); };
        walk(root); return [...result];
    }
    const manifest = {
        format: 'sbn-modular-1', version: 'sbnd_v1.00', releaseHash, ...sbnLicenseMetadata,
        entries: Object.fromEntries(aliases.map(alias => {
            const moduleId = graph.entries[alias], chunkId = owners.get(moduleId), required = requiredChunks(chunkId);
            const records = required.map(id => chunkById.get(id));
            return [alias, { kind: alias === 'worker' ? 'worker' : alias.startsWith('verify:') ? 'verification' : alias.startsWith('render:') ? 'rendering' : alias.startsWith('api:') ? 'api' : 'utility', moduleId, chunkId, chunks: required,
                moduleCount: records.reduce((sum, chunk) => sum + chunk.moduleIds.length, 0), rawBytes: records.reduce((sum, chunk) => sum + chunk.rawBytes, 0), gzipBytes: records.reduce((sum, chunk) => sum + chunk.gzipBytes, 0) }];
        })), chunks,
        totals: { modules: graph.modules.size, chunks: chunks.length, rawBytes: chunks.reduce((sum, chunk) => sum + chunk.rawBytes, 0), gzipBytes: chunks.reduce((sum, chunk) => sum + chunk.gzipBytes, 0) },
    };
    const runtimeManifest={format:manifest.format,version:manifest.version,releaseHash:manifest.releaseHash,...sbnLicenseMetadata,
        entries:Object.fromEntries(Object.entries(manifest.entries).map(([alias,{kind,moduleId,chunkId}])=>[alias,{kind,moduleId,chunkId}])),
        chunks:manifest.chunks.map(({id,file,hash,dependencies,moduleIds,rawBytes,gzipBytes})=>({id,file,hash,dependencies,moduleIds,rawBytes,gzipBytes}))};
    const loader = sbnScriptNotice + optimized.minify('(()=>{const manifest='+JSON.stringify(runtimeManifest)+';'+runtimeScript({hash:releaseHash,chunkList:'manifest.chunks'})+'\n('+installLoader.toString()+')(manifest,'+timeoutMs+');})();');
    writeFileSync(join(destination, 'sbn-loader.js'), loader);
    const loaderSizes = sizes(loader);
    const startupFor = includeData=>Object.fromEntries(['viewer','designer','verifier'].map(alias=>{
        const required=[...new Set([...(includeData?manifest.entries.worker.chunks:[]),...(includeData?(manifest.entries['schema:native']?.chunks??[]):[]),...manifest.entries[alias].chunks])];
        return [alias,{chunks:required,rawBytes:loaderSizes.rawBytes+required.reduce((sum,id)=>sum+chunkById.get(id).rawBytes,0),gzipBytes:loaderSizes.gzipBytes+required.reduce((sum,id)=>sum+chunkById.get(id).gzipBytes,0)}];
    }));
    const startup=startupFor(true),bootstrap=startupFor(false);
    const report = { ...manifest, optimizer:{name:'esbuild',version:optimized.version,treeShaking:true,minified:true}, sourceModules:Object.fromEntries(optimized.provenance),bootstrap,loader: { file: 'sbn-loader.js', sha256: hash(loader), ...loaderSizes }, startup };
    if(existsSync(shardFile)) {
        // Regression ceilings for the new delivery layout, separate from the unchanged native gates.
        // Raised on 2026-12-09 (owner decision): designer bootstrap raw 1,200,000 to 1,210,000 (measured 1,206,367); the accidental local-only raised designer limits were removed.
        // Raised on 2026-12-05 (owner decision, interface languages: the English message catalogues): designer bootstrap 1,100,000/370,000 to 1,200,000/390,000, viewer startup gzip 365,199 to 380,000, verifier startup gzip 260,000 to 270,000.
        // Raised on 2026-12-20 (owner decision, once for the whole of the missing-diagram-types programme, option 1): verifier startup gzip 270,000 to 282,000. Each new profile adds about 260 bytes of generated profile data to the verifier startup chunk (measured 270,171 with nominal group technique); about 40 more types are planned, so this single raise covers them. Not a precedent for further raises; the lazy per-type chunk study (per-type modules direction) remains open.
        // Raised on 2026-12-11 (owner decision, grid settings, option 1): bootstrap viewer raw 980,000 to 1,010,000; bootstrap designer 1,210,000/390,000 to 1,240,000/395,000; startup viewer gzip 400,000 to 405,000; startup designer gzip 472,266 to 480,000.
        // Raised on 2026-12-27 (owner direction 2026-12-26: ceilings rise as needed while the missing diagram types are built, to be optimised afterwards): viewer startup gzip 405,000 to 410,000 (measured 404,487, wave 8 left 513 spare) and designer startup gzip 480,000 to 486,000 (measured 480,780); verifier startup unchanged at 282,000 (measured 278,291).
        const limits={bootstrap:{viewer:[1010000,320000],designer:[1240000,395000],verifier:[660000,210000]},startup:{viewer:[1560000,410000],designer:[1800000,486000],verifier:[1250000,282000]}};
        report.sizeBudgets=Object.fromEntries(Object.entries(limits).map(([phase,modes])=>[phase,Object.fromEntries(Object.entries(modes).map(([mode,[rawLimit,gzipLimit]])=>[mode,{rawLimit,gzipLimit,pass:report[phase][mode].rawBytes<=rawLimit&&report[phase][mode].gzipBytes<=gzipLimit}]))]));
    }
    writeFileSync(join(destination, 'manifest.json'), JSON.stringify(report, null, 2) + '\n');
    if(report.sizeBudgets&&Object.values(report.sizeBudgets).some(modes=>Object.values(modes).some(gate=>!gate.pass)))throw Error('Modular bundle size regression; see manifest.json sizeBudgets.');
    for (const mode of ['viewer', 'designer', 'verifier']) writeFileSync(join(destination, mode + '.html'), '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SBN ' + mode + ' (modular)</title><meta name="description" content="The modular SBN ' + mode + ': loads its parts from the files beside this page. Needs the whole modular folder.">'+sbnHtmlNotice()+'</head><body><h1>SBN ' + mode + ' (modular)</h1><p role="status" data-sbn-loader-status>Loading SBN ' + mode + '…</p><noscript>Enable JavaScript to use this local SBN utility.</noscript><script src="sbn-loader.js" data-entry="' + mode + '"></script></body></html>\n');
    return report;
}
