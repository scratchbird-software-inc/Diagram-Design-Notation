import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const built=join(root,'.work/builds/sbn/sbn/packages');
const {decodeSources}=await import(pathToFileURL(join(built,'language/src/index.js')));
const {createVerifier}=await import(pathToFileURL(join(built,'verifier/src/index.js')));
const {createCompleteRuntimeOptions}=await import(pathToFileURL(join(built,'runtime/src/index.js')));
const page=readFileSync(join(root,'website/guide/free-fonts-and-icons.html'),'utf8');
const unescape=text=>text.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&amp;/g,'&');

test('the free icons and fonts page lists outside sites over https, with a licence warning and no network fetching',()=>{
    const main=page.split('<main')[1];
    const outside=[...main.matchAll(/<a href="(https?:[^"]+)"/g)].map(m=>m[1]);
    assert.ok(outside.length>=10,'icon and font sites are listed');
    for(const url of outside)assert.match(url,/^https:\/\//,url);
    assert.match(page,/Check the licence/);
    assert.match(page,/never goes online/);
    assert.match(page,/Load local font/);
    assert.ok(existsSync(join(root,'website/guide/index.html')));
});

test('the icon example on that page is valid SBN',async()=>{
    const sample=unescape(/<pre><code>(asset Truck[\s\S]*?)<\/code><\/pre>/.exec(page)[1]);
    const input={entry:'main.sbnd',files:[{id:'main.sbnd',text:sample+'\n',revision:'1',encoding:'utf-8',writable:true}]};
    assert.equal(decodeSources(input).syntaxValid,true);
    const verifier=createVerifier(createCompleteRuntimeOptions());
    try{
        const result=await verifier.verifySources(input,{scope:{kind:'workarea'},purpose:'design',level:'semantic'});
        const errors=result.diagnostics.filter(d=>d.severity==='error'&&!/resource|asset|file|unresolved/i.test(d.code+d.message));
        assert.deepEqual(errors,[],JSON.stringify(result.diagnostics));
    }finally{verifier.destroy();}
});
