// The home page shows what the real verifier says about a small broken file. This runs the verifier again and checks the page quotes it
// exactly, so the quoted message cannot drift from the tool.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const recorded = JSON.parse(readFileSync(join(root, 'tooling/website/content/home-diagnostic.json'), 'utf8'));
const html = readFileSync(join(root, 'website/index.html'), 'utf8');
const unescape = text => text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
test('the verifier still says what the home page quotes', () => {
    let said = '';
    try { execFileSync(process.execPath, [join(root, 'tooling/website/verify-sbn.mjs'), join(root, 'tooling/website/content/home-broken.sbnd')], {encoding: 'utf8'}); }
    catch (error) { said = String(error.stdout).trimEnd(); }
    assert.equal(said, recorded.cli, 'run: node tooling/website/build-home-diagnostic.mjs');
});
test('the home page prints that message and the source lines it is about', () => {
    const output = /<pre class="verify-output"><code>([\s\S]*?)<\/code><\/pre>/.exec(html);
    assert.ok(output, 'the verifier output block is on the home page');
    assert.equal(unescape(output[1]), recorded.cli);
    const source = readFileSync(join(root, 'tooling/website/content/home-broken.sbnd'), 'utf8').split('\n');
    for (const entry of recorded.lines) assert.equal(source[entry.number - 1], entry.content);
    assert.ok(html.includes(unescape(recorded.lines[0].content).trim().replaceAll('"', '&quot;')) || html.includes(recorded.lines[0].content.trim()), 'the flagged source line is shown');
});
