// Converters into DDN. Each reads another notation and writes DDN text plus a report of what was approximated
// or left out. Meaning is carried; positions are not, because DDN does its own layout.
import { Notes, prepare, type ConversionResult } from './common.js';
import { flowchart } from './mermaid/flowchart.js';
import { sequence } from './mermaid/sequence.js';
import { classDiagram } from './mermaid/class.js';
import { stateDiagram } from './mermaid/state.js';
import { erDiagram } from './mermaid/er.js';
export type { ConversionNote, ConversionResult } from './common.js';

/** The Mermaid diagram types this converter reads, by their header word. */
export const MERMAID_TYPES = ['flowchart', 'graph', 'sequenceDiagram', 'classDiagram', 'stateDiagram', 'stateDiagram-v2', 'erDiagram'] as const;

/** Convert one Mermaid diagram to DDN. Unsupported diagram types return empty DDN with an explanation. */
export function fromMermaid(text: string): ConversionResult {
    const notes = new Notes();
    const { lines, title } = prepare(String(text ?? ''), notes);
    const header = lines[0];
    if (!header) return { ddn: '', diagram: '', report: [{ line: 0, kind: 'unsupported', message: 'No Mermaid diagram found' }] };
    const word = /^\s*([\w-]+)/.exec(header.text)?.[1] ?? '';
    switch (word) {
        case 'flowchart': case 'graph': return flowchart(lines, title, notes);
        case 'sequenceDiagram': return sequence(lines, title, notes);
        case 'classDiagram': case 'classDiagram-v2': return classDiagram(lines, title, notes);
        case 'stateDiagram': case 'stateDiagram-v2': return stateDiagram(lines, title, notes);
        case 'erDiagram': return erDiagram(lines, title, notes);
        default: return { ddn: '', diagram: word, report: [...notes.list, { line: header.n, kind: 'unsupported', message: `The Mermaid "${word}" diagram is not supported yet` }] };
    }
}
