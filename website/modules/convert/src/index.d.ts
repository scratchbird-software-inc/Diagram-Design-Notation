import { type ConversionResult } from './common.js';
export type { ConversionNote, ConversionResult } from './common.js';
/** The Mermaid diagram types this converter reads, by their header word. */
export declare const MERMAID_TYPES: readonly ["flowchart", "graph", "sequenceDiagram", "classDiagram", "stateDiagram", "stateDiagram-v2", "erDiagram"];
/** Convert one Mermaid diagram to DDN. Unsupported diagram types return empty DDN with an explanation. */
export declare function fromMermaid(text: string): ConversionResult;
