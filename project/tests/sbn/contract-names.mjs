import assert from 'node:assert/strict';
// Names the browser contract declares, by kind: functions (including those it
// re-exports from the core contract) and constants.
export function declaredBrowserNames(contract) {
  const functions = new Set([...contract.matchAll(/^export declare function (\w+)/gm)].map(match => match[1]));
  for (const [, names] of contract.matchAll(/^export \{([^}]+)\} from '\.\/core\.js';/gm))
    for (const name of names.split(',')) functions.add(name.trim());
  const constants = new Set([...contract.matchAll(/^export declare const (\w+)/gm)].map(match => match[1]));
  return { functions, constants };
}
export function assertDeclared(declared, where, name, value) {
  if (typeof value === 'function') assert.ok(declared.functions.has(name), `${where} exports undeclared function ${name}`);
  else assert.ok(declared.constants.has(name), `${where} exports undeclared constant ${name}`);
}
