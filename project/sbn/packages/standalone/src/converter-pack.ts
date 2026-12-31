// Converters live outside the viewer and designer: they are an optional pack (ddn-convert) beside the tool page, loaded the
// first time one is used. This is the designer's and the API's way to reach them. Without the pack nothing is converted
// and the result says why.
import type { ConversionResult, PlantUmlOptions } from '../../convert/src/index.js';
import type { StructurizrOptions } from '../../convert/src/structurizr/structurizr.js';
import type { BpmnOptions } from '../../convert/src/bpmn/bpmn.js';
import type { GraphMlOptions } from '../../convert/src/graphml/graphml.js';
import type { DrawioOptions } from '../../convert/src/drawio/drawio.js';

interface ConverterPack {
    fromMermaid(text: string): ConversionResult; fromDot(text: string): ConversionResult;
    fromPlantUml(text: string, options?: PlantUmlOptions): ConversionResult; fromStructurizr(text: string, options?: StructurizrOptions): ConversionResult;
    fromBpmn(text: string, options?: BpmnOptions): ConversionResult; fromGraphMl(text: string, options?: GraphMlOptions): ConversionResult;
    fromDrawio(text: string, options?: DrawioOptions): ConversionResult;
}
interface Host { DDN_LOAD_CONVERTER?: () => Promise<ConverterPack | undefined> }

// One thin forwarder per notation: the pack is fetched on the first call, and every converter answers in the same shape.
async function convert(name: keyof ConverterPack, text: string, options?: unknown): Promise<ConversionResult> {
    const pack = await (globalThis as Host).DDN_LOAD_CONVERTER?.().catch(() => undefined);
    if (!pack) return { ddn: '', diagram: '', report: [{ line: 0, kind: 'unsupported', message: 'The converter pack (ddn-convert.js) was not found beside this page, so nothing was converted.' }] };
    return (pack[name] as (text: string, options?: unknown) => ConversionResult)(text, options);
}

/** Convert Mermaid text to DDN with the converter pack. Resolves with an explanation, never an error, when the pack is missing. */
export const fromMermaid = (text: string): Promise<ConversionResult> => convert('fromMermaid', text);
/** Convert Graphviz DOT text to DDN. Same pack, same result shape, same explanation when the pack is missing. */
export const fromDot = (text: string): Promise<ConversionResult> => convert('fromDot', text);
/** Convert one PlantUML diagram to DDN; `options.diagram` picks which one, counting from 1. */
export const fromPlantUml = (text: string, options?: PlantUmlOptions): Promise<ConversionResult> => convert('fromPlantUml', text, options);
/** Convert one Structurizr DSL view to DDN; `options.view` is its number (from 1) or its key. */
export const fromStructurizr = (text: string, options?: StructurizrOptions): Promise<ConversionResult> => convert('fromStructurizr', text, options);
/** Convert one BPMN 2.0 XML process or collaboration to DDN; `options.diagram` is its number (from 1) or its id. */
export const fromBpmn = (text: string, options?: BpmnOptions): Promise<ConversionResult> => convert('fromBpmn', text, options);
/** Convert one GraphML graph to DDN; `options.graph` is its number (from 1) or its id. */
export const fromGraphMl = (text: string, options?: GraphMlOptions): Promise<ConversionResult> => convert('fromGraphMl', text, options);
/** Convert one draw.io page to DDN; `options.diagram` is its number (from 1), name or id. */
export const fromDrawio = (text: string, options?: DrawioOptions): Promise<ConversionResult> => convert('fromDrawio', text, options);
/** All seven converters, for the entries that put them on the `DDN` global. */
export const converters = { fromMermaid, fromDot, fromPlantUml, fromStructurizr, fromBpmn, fromGraphMl, fromDrawio };
