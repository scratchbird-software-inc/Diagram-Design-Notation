import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const output = process.env.SBN_BUILD_ROOT ?? resolve('.work/builds/sbn');
const { createRuntime, createNativeRuntimeOptions, createCompleteRuntimeOptions, createCommandService } = await import(pathToFileURL(resolve(output, 'sbn/packages/runtime/src/index.js')));
const { listRecords } = await import(pathToFileURL(resolve(output, 'sbn/packages/model/src/index.js')));
const allGrants = ['model.edit', 'lifecycle.review', 'lifecycle.accept', 'lifecycle.reopen'];
const source = text => ({ entry: 'main.sbnd', files: [{ id: 'main.sbnd', text, revision: 'initial', encoding: 'utf-8', writable: true }] });
async function setup(text) {
    const runtime = createRuntime(createNativeRuntimeOptions());
    const opened = await runtime.open(source(text));
    assert.ok(opened.snapshot, JSON.stringify(opened.diagnostics));
    const commands = createCommandService(runtime, { authorize: async action => ({ allowed: allGrants.includes(action), principal: 'tester', grants: allGrants }) });
    const records = () => listRecords(runtime.snapshot().normalized);
    const named = name => records().find(entry => entry.record.name === name);
    return { runtime, commands, records, named, text: () => runtime.sources().files[0].text };
}
async function apply(commands, intent) {
    const prepared = await commands.prepare(intent);
    assert.equal(prepared.ok, true, JSON.stringify(prepared));
    const committed = await commands.commit(prepared.command.id);
    assert.equal(committed.ok, true, JSON.stringify(committed));
}
const appearanceOf = (records, view, definition) => records.find(e => e.kind === 'appearance' && e.record.parent?.id === view.ref.id && e.record.target?.id === definition.ref.id);

test('remove from this view keeps an element declared inside the view, at file level with its identity', async () => {
    const { runtime, commands, records, named, text } = await setup('erd Sales\n    Customer\n    Order\n\nerd Billing\n    use Customer\n');
    const customer = named('Customer'), id = customer.ref.id, sales = named('Sales');
    await apply(commands, { kind: 'remove', target: appearanceOf(records(), sales, customer).ref, references: 'retain-diagnostic' });
    const after = records(), moved = after.find(e => e.kind === 'definition' && e.record.name === 'Customer');
    assert.equal(moved.ref.id, id);
    assert.ok(!appearanceOf(after, named('Sales'), moved), 'no longer in Sales');
    assert.ok(appearanceOf(after, named('Billing'), moved), 'still in Billing');
    assert.match(text(), /^element "?Customer"? as "?entity"?\n    with\n        id "/m);
    runtime.destroy();
});

test('remove from this view deletes only an explicit use; delete everywhere removes the definition', async () => {
    const { runtime, commands, records, named } = await setup('element Customer as entity\n\nerd Sales\n    use Customer\n\nerd Billing\n    use Customer\n');
    await apply(commands, { kind: 'remove', target: appearanceOf(records(), named('Sales'), named('Customer')).ref, references: 'retain-diagnostic' });
    assert.ok(named('Customer'));
    assert.ok(!appearanceOf(records(), named('Sales'), named('Customer')));
    assert.ok(appearanceOf(records(), named('Billing'), named('Customer')));
    await apply(commands, { kind: 'remove', target: named('Customer').ref, references: 'remove-dependents' });
    assert.equal(named('Customer'), undefined);
    runtime.destroy();
});

test('converting a draft again keeps each existing field\'s other cells, matched by name', async () => {
    const { runtime, commands, named } = await setup('erd Sales\n    Customer\n');
    const target = named('Customer').ref;
    await apply(commands, { kind: 'profile-command', command: 'sbn.set-draft', profile: 'sbn@1', target, arguments: { text: 'id\nname' } });
    await apply(commands, { kind: 'convert-body', target, interpretation: 'field-list' });
    await apply(commands, { kind: 'profile-command', command: 'sbn.set-cell', profile: 'sbn@1', target, arguments: { row: 0, column: 'domain', value: 'Identifier' } });
    await apply(commands, { kind: 'profile-command', command: 'sbn.set-draft', profile: 'sbn@1', target, arguments: { text: 'id\nemail\nname' } });
    await apply(commands, { kind: 'convert-body', target, interpretation: 'field-list' });
    const data = named('Customer').record.data, at = data.columns.findIndex(c => c.id === 'field'), domain = data.columns.findIndex(c => c.id === 'domain');
    assert.deepEqual(data.rows.map(r => r[at]), ['id', 'email', 'name']);
    assert.equal(data.rows[0][domain], 'Identifier');
    runtime.destroy();
});

test('renaming a domain rewrites the cells that name it; duplicate field names warn', async () => {
    const { runtime, commands, named, text } = await setup('erd Sales\n    Customer\n        data\n            field.domain\n            id.Identifier\n            id.Identifier\n\nelement Identifier as domain\n');
    await apply(commands, { kind: 'rename', target: named('Identifier').ref, name: 'Key' });
    assert.match(text(), /id\."?Key"?\n/);
    const complete = createRuntime(createCompleteRuntimeOptions());
    try {
        const report = await complete.verifier.verifySources(source(text()), { scope: { kind: 'workarea' }, purpose: 'design', level: 'review' });
        assert.ok(report.diagnostics.some(d => d.code === 'SBN-FIELD-DUPLICATE'), JSON.stringify(report.diagnostics));
        assert.ok(!report.diagnostics.some(d => d.code === 'field.domain'), JSON.stringify(report.diagnostics));
    } finally { complete.destroy(); }
    runtime.destroy();
});
