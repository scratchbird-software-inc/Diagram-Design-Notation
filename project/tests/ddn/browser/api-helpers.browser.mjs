// Item 1.10: the DDN global offers verifyText and createSourceSet in the website tools and the native viewer.
import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const {chromium} = await import(pathToFileURL(join(root, '.work/tools/browser/node_modules/playwright/index.mjs')));
let browser;
before(async () => {browser = await chromium.launch({headless: true});});
after(async () => {await browser?.close();});

for (const [label, file] of [['website tools', 'website/tools/index.html'], ['native viewer', 'website/download/ddn-viewer.html']]) {
    test(`${label}: DDN.verifyText checks text in one call and suggests corrections`, async () => {
        const context = await browser.newContext(), page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await context.route(/^https?:\/\//, route => route.abort());
        try {
            await page.goto(pathToFileURL(join(root, file)).href);
            await page.waitForFunction(() => typeof globalThis.DDN?.verifyText === 'function');
            const result = await page.evaluate(async () => {
                const good = await DDN.verifyText('erd Sales\n    Customer\n');
                const bad = await DDN.verifyText('veiw V as ddn@1\n');
                return {good: good.outcome, entry: DDN.createSourceSet('erd A\n').entry, bad: bad.diagnostics.filter(d => d.severity === 'error').map(d => [d.code, d.suggestions])};
            });
            assert.deepEqual(result, {good: 'valid', entry: 'main.ddn', bad: [['syntax.statement', ['view']]]});
            assert.deepEqual(errors, []);
        } finally {await context.close();}
    });
}
