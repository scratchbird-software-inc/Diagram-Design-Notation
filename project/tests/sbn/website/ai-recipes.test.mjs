import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const {verifySource}=await import(pathToFileURL(join(root,'tooling/website/verify-sbn.mjs')).href);
const catalogue=JSON.parse(readFileSync(join(root,'website/gallery/catalogue.json'),'utf8'));
const recipeDir=join(root,'tooling/website/content/ai-recipes'),out=join(root,'website/guide/ai');
const names=readdirSync(recipeDir).filter(f=>f.endsWith('.txt'));
const slug=id=>id.replace('@','-');

test('the AI recipe files are current, small, and the quick card is short',()=>{
    execFileSync('python3',['tooling/website/build-ai-recipes.py','--check'],{cwd:root,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
    assert.ok(names.length>=32,'at least the 32 first recipes');
    const size=file=>readFileSync(join(out,file),'utf8').length;
    assert.ok(size('index.txt')<7000,'the quick card and audience list stay short: '+size('index.txt'));
    for(const group of catalogue.audiences)assert.ok(size(`audience-${group.id}.txt`)<10000,group.id+' list is short');
    for(const name of names)assert.ok(existsSync(join(out,name)),name+' is published');
});

test('the quick card gives the real size of the full reference',()=>{
    const said=Number(/about (\d+) KB/.exec(readFileSync(join(out,'index.txt'),'utf8'))?.[1]),real=readFileSync(join(root,'website/guide/sbn-ai-reference.txt')).length/1000;
    assert.ok(Math.abs(said-real)<=5,`the card says ${said} KB, the file is ${real} KB`);
});

test('every recipe example is valid SBN for the diagram type it names',async()=>{
    for(const name of names){
        const id=catalogue.profiles.find(p=>slug(p.id)===name.slice(0,-4)).id;
        const text=readFileSync(join(recipeDir,name),'utf8');
        const example=/EXAMPLE:\n([\s\S]*?)\nNOTES:\n/.exec(text)[1];
        assert.ok(example.startsWith('version sbnd_v1.00'),name+' starts with the version line');
        // The example uses the type either by name (view X as ID) or by its own short form (erd, mindmap, bar).
        const short={'erd.crowfoot@1':/^erd /m,'mindmap.basic@1':/^mindmap /m};
        assert.ok(example.includes(id)||short[id]?.test(example),name+' uses '+id);
        const result=await verifySource(example,'semantic');
        assert.ok(result.ok,name+': '+JSON.stringify(result.diagnostics?.filter(d=>d.severity==='error')).slice(0,300));
    }
});
