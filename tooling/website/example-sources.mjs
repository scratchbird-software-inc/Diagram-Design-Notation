import {readFileSync} from 'node:fs';
import {join, dirname, posix} from 'node:path';
/**
 * The source set of a website example: its entry file plus every file it
 * includes (`include "path"` at file scope), followed recursively and resolved
 * relative to the including file. Includes must stay inside the website tree.
 */
export function exampleFiles(site, entry) {
    const files = [], seen = new Set();
    const visit = id => {
        if (seen.has(id)) return;
        if (id.startsWith('../') || posix.isAbsolute(id)) throw Error('Example include escapes the website: ' + id);
        seen.add(id);
        const text = readFileSync(join(site, id), 'utf8');
        files.push({id, text, revision: '1', encoding: 'utf-8', writable: true});
        for (const match of text.matchAll(/^include (".*")\s*$/gm)) visit(posix.normalize(posix.join(dirname(id), JSON.parse(match[1]))));
    };
    visit(entry);
    return files;
}
