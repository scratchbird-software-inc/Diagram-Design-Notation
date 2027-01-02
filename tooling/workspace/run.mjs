import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, copyFileSync, readFileSync, rmSync, statSync, lstatSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { root, readJSON, environment, outputPath, files, packages, inside } from './context.mjs';

import { verifySbnGraph } from './sbn-boundary.mjs';
import { stageRuntimePackages } from './runtime-packages.mjs';

const env = environment();
env.SBN_NODE = process.execPath; // the website build asks the register's own program for the figures of the status page
const command = process.argv[2] || 'check';
// How many test files run at once. Two is safe on a small machine; the status report raises it to fit the machine it runs on.
const atOnce = `--test-concurrency=${/^[1-9]\d?$/.test(process.env.SBN_TEST_CONCURRENCY ?? '') ? process.env.SBN_TEST_CONCURRENCY : 2}`;
const target = join(env.SBN_BUILD_WORKAREA,'tools/toolchain');
const node = join(target,'node/bin/node');
const tsc = join(target,'typescript/bin/tsc');
const expectedNode=readJSON(join(root,'tooling/bootstrap/library-lock.json')).node;
if (!existsSync(node) || !existsSync(tsc)) {
  throw new Error('Toolchain missing. Run node tooling/bootstrap/bootstrap.mjs (or add --offline with a populated cache).');
}
if (process.execPath !== node) {
  const result=spawnSync(node,[...process.argv.slice(1)],{cwd:root,env,stdio:'inherit'});
  process.exit(result.status ?? 1);
}
if (process.versions.node !== expectedNode) throw new Error(`Expected Node ${expectedNode}, found ${process.versions.node}`);

function run(executable,args,overrides={}) {
  // Test and render browsers report the environment's language as the reader's. Pin it to English so a developer's or
  // CI's own language never changes the interface the English-name tests and the gallery are written against.
  const result=spawnSync(executable,args,{cwd:root,env:{...env,LANG:'en_US.UTF-8',LANGUAGE:'en_US',LC_ALL:'en_US.UTF-8',...overrides},stdio:'inherit'});
  if(result.error) throw result.error;
  if(result.status!==0) process.exit(result.status ?? 1);
}
function copy(source,destination) {
  outputPath(destination); mkdirSync(dirname(destination),{recursive:true}); copyFileSync(source,destination);
}
function compile(scope='all',emit=false) {
  run('python3',['project/sbn/packages/profiles/tools/generate.py','--check']);
  const selected=packages();
  const buildRoot=scope==='sbn' ? env.SBN_BUILD_ROOT : env.SBN_BUILD_ROOT;
  const sources=selected.flatMap(p=>files(join(p.path,'src'),p=>p.endsWith('.ts')));
  const typeTests=files(join(root,'project/tests/sbn'),p=>p.endsWith('.test.ts'));
  sources.push(...typeTests);
  if (!sources.length) throw new Error(`No TypeScript packages exist for ${scope}; no build is claimed.`);
  const aliases={};
  for(const item of scope==='sbn' ? selected : packages()) {
    for(const [subpath,entry] of Object.entries(item.manifest.exports || {})) {
      const declared=typeof entry==='string' ? entry : entry.types;
      if(typeof declared!=='string' || !subpath.startsWith('.')) continue;
      const candidates=[declared,declared.replace(/\.d\.ts$/,'.ts'),declared.replace(/\.js$/,'.ts')].map(p=>join(item.path,p));
      if(candidates.some(p=>!inside(item.path,p))) throw new Error(`Package export escapes source: ${item.manifest.name}`);
      const source=candidates.find(p=>existsSync(p));
      if(source) aliases[item.manifest.name+subpath.slice(1)]=[source];
    }
  }
  const config=outputPath(join(env.ARTIFACT_ROOT,`config/tsconfig-${scope}.json`));
  mkdirSync(dirname(config),{recursive:true});
  writeFileSync(config,JSON.stringify({extends:join(root,'tsconfig.base.json'),compilerOptions:{rootDir:join(root,'project'),outDir:buildRoot,noEmit:!emit,paths:aliases},files:sources},null,2)+'\n');
  if(scope==='sbn') {
    verifySbnGraph({node,tsc,config,sourceRoots:selected.map(p=>join(p.path,'src')),testRoot:join(root,'project/tests/sbn'),cwd:root,env});
    for(const file of files(buildRoot)) {
      const rel=relative(buildRoot,file).replaceAll('\\','/');
      if(!rel.startsWith('sbn/') && !rel.startsWith('tests/sbn/') && !rel.startsWith('node_modules/@sbn/')) throw new Error(`Non-SBN file in standalone build output: ${rel}`);
    }
  }
  if(emit) for(const item of selected) {
    const out=outputPath(join(buildRoot,relative(join(root,'project'),item.path)));
    rmSync(out,{recursive:true,force:true});
  }
  run(node,[tsc,'-p',config]);
  if(emit) for(const item of selected) {
    const out=outputPath(join(buildRoot,relative(join(root,'project'),item.path)));
    copy(join(item.path,'package.json'),join(out,'package.json'));
    for(const asset of item.manifest.files || ['src','schemas']) {
      const source=join(item.path,asset);
      if(!inside(item.path,source)) throw new Error(`Package asset escapes source: ${item.manifest.name}`);
      if(!existsSync(source)) throw new Error(`Declared package asset is missing: ${relative(root,source)}`);
      if(lstatSync(source).isSymbolicLink()) throw new Error(`Package asset cannot be a symlink: ${relative(root,source)}`);
      const assets=statSync(source).isDirectory() ? files(source,p=>!p.endsWith('.ts') || p.endsWith('.d.ts')) : [source];
      for(const path of assets) copy(path,join(out,relative(item.path,path)));
    }
  }
  if (emit) stageRuntimePackages({repository: root, buildRoot, selected});
  console.log(`${emit?'Built':'Typechecked'} ${selected.length} package(s).`);
}
// Every test run is recorded, one line for each test, for the status register (tooling/status/collect.mjs).
function recorded(suite) {
  const out=outputPath(join(env.SBN_BUILD_WORKAREA,`reports/status/${suite}.jsonl`));
  mkdirSync(dirname(out),{recursive:true}); rmSync(out,{force:true});
  return ['--test-reporter=spec','--test-reporter-destination=stdout',`--test-reporter=${join(root,'tooling/status/reporter.mjs')}`,`--test-reporter-destination=${out}`];
}
function tests(scope,buildRoot=env.SBN_BUILD_ROOT) {
  const suites=files(join(root,'project/tests'),p=>p.endsWith('.test.mjs')).filter(p=>!scope || p.includes(`/tests/${scope}/`));
  if(!suites.length) throw new Error('No tests found; refusing a vacuous pass.');
  run(node,['--test',atOnce,...recorded('unit'),...suites],{SBN_BUILD_ROOT:buildRoot});
}
function suite(name) {
  const own=name==='website' ? p=>p.endsWith('.test.mjs')||p.endsWith('.browser.mjs') : p=>p.endsWith('.browser.mjs');
  run(node,['--test',atOnce,...recorded(name),...files(join(root,`project/tests/sbn/${name}`),own)],{PLAYWRIGHT_BROWSERS_PATH:join(env.SBN_BUILD_WORKAREA,'browsers')});
}

switch(command) {
 case 'check':
 case 'test:contracts':
   run(node,['project/sbn/tooling/sync-contracts.mjs','--check']); run(node,['tooling/status/check.mjs']); run(node,['tooling/status/counts.mjs','--check']); compile('sbn',false); break;
 case 'typecheck': compile('sbn',false); break;
 case 'build:open': compile('sbn',true); break;
 case 'build':
 case 'build:sbn':
   compile('sbn',true); run(node,['tooling/workspace/sbn-distribution.mjs']); break;
 case 'build:sbn:website':
   compile('sbn',true);
   run(node,['tooling/workspace/sbn-distribution.mjs']);
   run(node,['tooling/status/gallery.mjs']);
   run(node,['tooling/website/build-symbols.mjs']);
   run(node,['tooling/website/build-home-diagnostic.mjs']);
   run('python3',['tooling/website/build-ai-reference.py']);
   run('python3',['tooling/website/build-ai-recipes.py']);
   run('python3',['tooling/website/build-content.py']);
   run(node,['tooling/website/build-sources.mjs']);
   run(node,['tooling/website/build-runtime.mjs']);
   run(node,['tooling/website/render-gallery.mjs'],{PLAYWRIGHT_BROWSERS_PATH:join(env.SBN_BUILD_WORKAREA,'browsers')});
   run('python3',['tooling/website/add-image-sizes.py']);
   break;
 case 'test:sbn:website': suite('website'); break;
 case 'test:sbn:browser':
   compile('sbn',true);
   run(node,['tooling/workspace/sbn-distribution.mjs']);
   suite('browser'); break;
 // One suite against what is already built, so the three can run side by side. Only the status report uses these, straight after a build.
 case 'test:built:unit': tests('sbn',env.SBN_BUILD_ROOT); break;
 case 'test:built:browser': suite('browser'); break;
 case 'status:report': run(node,['tooling/status/report.mjs']); break;

 case 'test':
 case 'test:unit':
 case 'test:sbn': compile('sbn',true); tests('sbn',env.SBN_BUILD_ROOT); break;
 default: throw new Error(`Unsupported SBN command: ${command}`);
}
