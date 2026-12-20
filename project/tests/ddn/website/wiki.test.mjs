import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../../../',import.meta.url));

test('the wiki gallery page lists every diagram type by audience, with no search-box words and a link to the free icons page',()=>{
    const out=mkdtempSync(join(process.env.DDN_TEMP_ROOT||tmpdir(),'wiki-'));
    try{
        execFileSync('python3',['tooling/wiki/build-wiki.py','--out',out],{cwd:root,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}});
        const gallery=readFileSync(join(out,'DDN-gallery.md'),'utf8');
        assert.match(gallery,/## Business and strategy/);
        assert.equal((gallery.match(/\[!\[/g)||[]).length,199,'one picture for each diagram type');
        assert.doesNotMatch(gallery,/SearchFamily|Loading the local catalogue/);
        assert.ok(readFileSync(join(out,'DDN-guide-free-fonts-and-icons.md'),'utf8').includes('Check the licence'));
    }finally{rmSync(out,{recursive:true,force:true});}
});
